"""
KANORA 2.0 — KLH-AI Tutor Engine (Problem 4 — Team 21)
- Data-driven Course Pack loader (courses/<id>/course.yaml + sources/ + eval/questions.jsonl)
- Isolated per-course RAG (BM25 + TF-IDF Cosine, top-5 chunks, Hit Rate@5 & MRR)
- Module 1: Teach Mode (6-8 slide Pydantic-validated deck + real KLH 16:9 .pptx)
- Common Response Envelope + Request Tracing (last 50) + Offline Kill Switch
- JWT Role-Based Auth (student, faculty, admin)
"""

from __future__ import annotations

import hashlib
import io
import json
import math
import os
import re
import time
import uuid
import zipfile
from collections import Counter, deque
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional

import jwt
import numpy as np
import pymupdf as fitz
import yaml
from pydantic import BaseModel, Field

from rag_engine import STOPWORDS, tokenize

ROOT_DIR = Path(__file__).resolve().parent.parent
COURSES_DIR = ROOT_DIR / "courses"
MEDIA_DIR = Path(__file__).resolve().parent / "data" / "tutor_media"
COURSES_DIR.mkdir(parents=True, exist_ok=True)
MEDIA_DIR.mkdir(parents=True, exist_ok=True)

JWT_SECRET = os.getenv("KANORA_JWT_SECRET", "kanora-team21-klh-ai-tutor-dev-secret")
JWT_ALG = "HS256"

# Global offline kill switch & request trace ring buffer (last 50)
OFFLINE_KILL_SWITCH = False
REQUEST_TRACES: Deque[Dict[str, Any]] = deque(maxlen=50)

DEMO_USERS = {
    "student@klh.edu.in": {"password_hash": hashlib.sha256(b"student123").hexdigest(), "role": "student", "name": "Harini (Student)", "courses": ["*"]},
    "faculty@klh.edu.in": {"password_hash": hashlib.sha256(b"faculty123").hexdigest(), "role": "faculty", "name": "Dr. Rao (Faculty)", "courses": ["*"]},
    "admin@klh.edu.in": {"password_hash": hashlib.sha256(b"admin123").hexdigest(), "role": "admin", "name": "KANORA Admin", "courses": ["*"]},
}


def set_offline_kill_switch(enabled: bool) -> bool:
    global OFFLINE_KILL_SWITCH
    OFFLINE_KILL_SWITCH = bool(enabled)
    return OFFLINE_KILL_SWITCH


def get_offline_kill_switch() -> bool:
    return OFFLINE_KILL_SWITCH


def log_trace(course_id: str, task: str, model_name: str, mode: str, latency_ms: int, audio_sec: float = 0.0):
    REQUEST_TRACES.appendleft(
        {
            "id": uuid.uuid4().hex[:8],
            "timestamp": time.time(),
            "course_id": course_id,
            "task": task,
            "model": model_name,
            "mode": mode,
            "latency_ms": latency_ms,
            "audio_sec": round(audio_sec, 1),
            "cost_usd": 0.0,
        }
    )


# ---------- Common Pydantic Response Envelope ----------

class ModelInfo(BaseModel):
    provider: str
    name: str
    mode: str  # "online" | "offline"


class MetricsInfo(BaseModel):
    latency_ms: int = 0
    tokens_in: Optional[int] = None
    tokens_out: Optional[int] = None


class TutorEnvelope(BaseModel):
    course_id: str
    task: str
    modality: str
    result: Dict[str, Any]
    sources: List[Dict[str, Any]] = Field(default_factory=list)
    notice: Optional[str] = None
    model: ModelInfo
    metrics: MetricsInfo
    error: Optional[str] = None


# ---------- JWT Auth Helpers ----------

def authenticate_user(email: str, password: str) -> Optional[Dict[str, Any]]:
    u = DEMO_USERS.get(email.strip().lower())
    if not u:
        return None
    if hashlib.sha256(password.encode("utf-8")).hexdigest() != u["password_hash"]:
        return None
    now = int(time.time())
    access_token = jwt.encode(
        {"sub": email.strip().lower(), "role": u["role"], "name": u["name"], "courses": u["courses"], "type": "access", "exp": now + 900},
        JWT_SECRET,
        algorithm=JWT_ALG,
    )
    refresh_token = jwt.encode(
        {"sub": email.strip().lower(), "role": u["role"], "type": "refresh", "exp": now + 7 * 86400},
        JWT_SECRET,
        algorithm=JWT_ALG,
    )
    return {"access_token": access_token, "refresh_token": refresh_token, "role": u["role"], "name": u["name"], "email": email.strip().lower()}


def verify_jwt_token(token: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        return payload
    except jwt.ExpiredSignatureError:
        raise ValueError("Token expired.")
    except jwt.InvalidTokenError:
        raise ValueError("Invalid authentication token.")


# ---------- Course Pack Loader & Isolated Per-Course RAG ----------

class CoursePack:
    def __init__(self, folder: Path):
        self.folder = folder
        self.config: Dict[str, Any] = yaml.safe_load((folder / "course.yaml").read_text(encoding="utf-8"))
        self.id: str = self.config["id"]
        self.title: str = self.config["title"]
        self.chunks: List[Dict[str, Any]] = []
        self.vocab: Dict[str, int] = {}
        self.df: Counter = Counter()
        self.avg_dl: float = 1.0
        self.tfidf: Optional[np.ndarray] = None
        self._ingest_sources()

    def _ingest_sources(self):
        sources_dir = self.folder / "sources"
        self.chunks = []
        if not sources_dir.exists():
            return
        cid = 0
        for fpath in sorted(sources_dir.iterdir()):
            if not fpath.is_file():
                continue
            ext = fpath.suffix.lower()
            if ext in {".md", ".txt"}:
                text = fpath.read_text(encoding="utf-8", errors="ignore")
                # Split by "## Page N:" if present, else by ~800 char blocks
                page_blocks = re.split(r"(?m)^##\s+Page\s+(\d+)[^\n]*\n", text)
                if len(page_blocks) > 2:
                    # page_blocks: [preamble, p1_num, p1_body, p2_num, p2_body, ...]
                    for i in range(1, len(page_blocks), 2):
                        pnum = int(page_blocks[i])
                        body = page_blocks[i + 1].strip()
                        if body:
                            cid += 1
                            self.chunks.append(
                                {
                                    "chunk_id": f"{self.id}-c{cid}",
                                    "course_id": self.id,
                                    "file": fpath.name,
                                    "page": pnum,
                                    "text": body,
                                    "tokens": tokenize(body),
                                }
                            )
                else:
                    paras = [p.strip() for p in re.split(r"\n{2,}", text) if len(p.strip()) > 25]
                    for idx, para in enumerate(paras, 1):
                        cid += 1
                        self.chunks.append(
                            {
                                "chunk_id": f"{self.id}-c{cid}",
                                "course_id": self.id,
                                "file": fpath.name,
                                "page": idx,
                                "text": para[:1200],
                                "tokens": tokenize(para),
                            }
                        )
            elif ext == ".pdf":
                doc = fitz.open(str(fpath))
                for p_i, page in enumerate(doc, 1):
                    txt = (page.get_text("text") or "").strip()
                    if txt:
                        cid += 1
                        self.chunks.append(
                            {
                                "chunk_id": f"{self.id}-c{cid}",
                                "course_id": self.id,
                                "file": fpath.name,
                                "page": p_i,
                                "text": txt[:1400],
                                "tokens": tokenize(txt),
                            }
                        )
                doc.close()

        if not self.chunks:
            return

        self.df = Counter()
        for ch in self.chunks:
            for t in set(ch["tokens"]):
                self.df[t] += 1
        n = len(self.chunks)
        self.avg_dl = sum(len(ch["tokens"]) for ch in self.chunks) / n
        self.vocab = {t: i for i, t in enumerate(sorted(self.df.keys()))}
        mat = np.zeros((n, len(self.vocab)), dtype=np.float32)
        for ri, ch in enumerate(self.chunks):
            tf = Counter(ch["tokens"])
            for t, cnt in tf.items():
                mat[ri, self.vocab[t]] = (1 + math.log(cnt)) * (math.log((1 + n) / (1 + self.df[t])) + 1)
            norm = np.linalg.norm(mat[ri])
            if norm > 0:
                mat[ri] /= norm
        self.tfidf = mat

    def retrieve(self, query: str, top_k: int = 5) -> Dict[str, Any]:
        if not self.chunks or self.tfidf is None:
            return {"chunks": [], "in_scope": False}
        q_toks = tokenize(query)
        if not q_toks:
            return {"chunks": [], "in_scope": False}
        n = len(self.chunks)
        qv = np.zeros(len(self.vocab), dtype=np.float32)
        for t, cnt in Counter(q_toks).items():
            if t in self.vocab:
                qv[self.vocab[t]] = (1 + math.log(cnt)) * (math.log((1 + n) / (1 + self.df[t])) + 1)
        qnorm = np.linalg.norm(qv)
        cos = (self.tfidf @ (qv / qnorm)) if qnorm > 0 else np.zeros(n)

        q_set = set(q_toks)
        scored = []
        for i, ch in enumerate(self.chunks):
            tf = Counter(ch["tokens"])
            bm25 = 0.0
            for t in q_set:
                if tf[t]:
                    idf = math.log((n - self.df[t] + 0.5) / (self.df[t] + 0.5) + 1)
                    bm25 += idf * (tf[t] * 2.4) / (tf[t] + 1.5 * (0.25 + 0.75 * len(ch["tokens"]) / self.avg_dl))
            score = bm25 * 0.55 + float(cos[i]) * 8.5
            scored.append((score, float(cos[i]), ch))
        scored.sort(key=lambda x: x[0], reverse=True)

        top = [
            {
                "chunk_id": ch["chunk_id"],
                "file": ch["file"],
                "page": ch["page"],
                "text": ch["text"],
                "score": round(sc, 3),
                "cosine": round(cs, 3),
            }
            for sc, cs, ch in scored[:top_k]
            if sc > 0.25
        ]
        in_scope = bool(top and top[0]["cosine"] >= 0.12)
        return {"chunks": top, "in_scope": in_scope}

    def answer_question(self, query: str) -> Dict[str, Any]:
        t0 = time.time()
        ret = self.retrieve(query, top_k=5)
        topics = self.config.get("topics", [])
        if not ret["in_scope"]:
            nearest = topics[0] if topics else self.title
            ans = f"Not found in this course's sources. Nearest supported topic in {self.title}: {nearest}."
            latency = int((time.time() - t0) * 1000)
            log_trace(self.id, "course_qa", "local-extractive-rag", "offline" if OFFLINE_KILL_SWITCH else "online", latency)
            return {
                "answer": ans,
                "in_scope": False,
                "chunks": [],
                "sources": [],
                "nearest_topic": nearest,
                "latency_ms": latency,
            }

        q_set = set(tokenize(query))
        bullets = []
        seen = set()
        for ch in ret["chunks"]:
            for sent in re.split(r"(?<=[.!?])\s+|\n+", ch["text"]):
                st = sent.strip()
                if len(st) < 18:
                    continue
                norm = re.sub(r"\W+", "", st.lower())[:60]
                if norm in seen:
                    continue
                seen.add(norm)
                ov = len(set(tokenize(st)) & q_set)
                if ov > 0 or len(bullets) < 2:
                    bullets.append((ov, st, ch["file"], ch["page"]))
        bullets.sort(key=lambda x: x[0], reverse=True)
        picked = bullets[:4]
        ans = "\n".join(f"- {b[1]} ({b[2]}, p. {b[3]})" for b in picked)
        sources = [{"file": ch["file"], "page": ch["page"], "chunk_id": ch["chunk_id"], "snippet": ch["text"][:200]} for ch in ret["chunks"]]
        latency = int((time.time() - t0) * 1000)
        log_trace(self.id, "course_qa", "local-extractive-rag", "offline" if OFFLINE_KILL_SWITCH else "online", latency)
        return {
            "answer": ans,
            "in_scope": True,
            "chunks": ret["chunks"],
            "sources": sources,
            "nearest_topic": None,
            "latency_ms": latency,
        }

    def evaluate_rag(self) -> Dict[str, Any]:
        eval_file = self.folder / "eval" / "questions.jsonl"
        if not eval_file.exists():
            return {"course_id": self.id, "total": 0, "hit_rate_at_5": 0.0, "mrr": 0.0, "details": []}
        lines = [ln.strip() for ln in eval_file.read_text(encoding="utf-8").splitlines() if ln.strip()]
        hits = 0
        rr_sum = 0.0
        details = []
        for ln in lines:
            item = json.loads(ln)
            ret = self.retrieve(item["question"], top_k=5)
            rank_found = None
            for idx, ch in enumerate(ret["chunks"], 1):
                if ch["file"] == item["expected_file"] and int(ch["page"]) == int(item["expected_page"]):
                    rank_found = idx
                    break
            if rank_found is not None:
                hits += 1
                rr_sum += 1.0 / rank_found
            details.append(
                {
                    "question": item["question"],
                    "expected": f"{item['expected_file']} p.{item['expected_page']}",
                    "rank": rank_found,
                    "hit": rank_found is not None,
                }
            )
        total = len(lines)
        return {
            "course_id": self.id,
            "title": self.title,
            "total": total,
            "hits_at_5": hits,
            "hit_rate_at_5": round(hits / total, 3) if total else 0.0,
            "mrr": round(rr_sum / total, 3) if total else 0.0,
            "details": details,
        }


COURSE_CACHE: Dict[str, CoursePack] = {}


def reload_courses() -> List[Dict[str, Any]]:
    COURSE_CACHE.clear()
    out = []
    if COURSES_DIR.exists():
        for d in sorted(COURSES_DIR.iterdir()):
            if d.is_dir() and (d / "course.yaml").exists():
                cp = CoursePack(d)
                COURSE_CACHE[cp.id] = cp
                out.append({**cp.config, "chunk_count": len(cp.chunks)})
    return out


def get_course(course_id: str) -> CoursePack:
    if not COURSE_CACHE:
        reload_courses()
    if course_id not in COURSE_CACHE:
        raise ValueError(f"Course '{course_id}' not found.")
    return COURSE_CACHE[course_id]


def ingest_surprise_course_zip(zip_bytes: bytes) -> Dict[str, Any]:
    """Load a surprise course pack ZIP (containing course.yaml + sources/) without code changes."""
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        names = zf.namelist()
        yaml_entry = next((n for n in names if n.endswith("course.yaml")), None)
        if not yaml_entry:
            raise ValueError("ZIP must contain a course.yaml file.")
        cfg = yaml.safe_load(zf.read(yaml_entry).decode("utf-8"))
        cid = re.sub(r"[^a-z0-9\-]", "-", str(cfg.get("id", "surprise-course")).lower()).strip("-")
        target_dir = COURSES_DIR / cid
        (target_dir / "sources").mkdir(parents=True, exist_ok=True)
        (target_dir / "eval").mkdir(parents=True, exist_ok=True)
        prefix = yaml_entry[: -len("course.yaml")]
        for member in names:
            if member.endswith("/"):
                continue
            rel = member[len(prefix) :] if member.startswith(prefix) else member
            dest = (target_dir / rel).resolve()
            if not str(dest).startswith(str(target_dir.resolve())):
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(zf.read(member))
    reload_courses()
    cp = get_course(cid)
    return {"course_id": cp.id, "title": cp.title, "chunks": len(cp.chunks)}


# ---------- Module 1: Teach Mode (6-8 Slide Deck JSON + Real KLH .pptx) ----------

def _estimate_duration_s(text: str, wpm: int = 140) -> float:
    words = max(4, len(text.split()))
    return round((words / wpm) * 60.0, 1)


def generate_lesson_deck(course_id: str, topic: str, level: str = "beginner", duration_min: int = 5) -> Dict[str, Any]:
    t0 = time.time()
    cp = get_course(course_id)
    ret = cp.retrieve(topic, top_k=6)
    chunks = ret["chunks"] if ret["chunks"] else [
        {"file": ch["file"], "page": ch["page"], "text": ch["text"]} for ch in cp.chunks[:4]
    ]
    if not chunks:
        raise ValueError(f"No source chunks available in {course_id} to build a lesson.")

    # Extract grounded sentences with file/page provenance
    grounded: List[Dict[str, Any]] = []
    for ch in chunks:
        for sent in re.split(r"(?<=[.!?])\s+|\n+", ch["text"]):
            st = sent.strip()
            if 22 <= len(st) <= 220:
                grounded.append({"text": st, "file": ch["file"], "page": ch["page"]})

    def make_bullet(g: Dict[str, Any], prefix: str = "") -> Dict[str, Any]:
        short_txt = g["text"] if len(g["text"]) <= 92 else g["text"][:89] + "..."
        narration = f"{prefix}{g['text']}".strip()
        return {
            "text": short_txt,
            "narration": narration,
            "source": {"file": g["file"], "page": g["page"]},
            "audio": {"url": None, "duration_s": _estimate_duration_s(narration)},
        }

    s1_b = [
        {
            "text": f"{cp.title} — {topic}",
            "narration": f"Welcome to {cp.title}. Today we are exploring {topic} at the {level} level.",
            "source": {"file": chunks[0]["file"], "page": chunks[0]["page"]},
            "audio": {"url": None, "duration_s": 5.2},
        }
    ]
    s2_b = [
        make_bullet(g, "Learning objective: ") for g in grounded[:2]
    ] or s1_b

    content_slides = []
    idx = 0
    for s_num in range(3, 6):
        slice_g = grounded[idx : idx + 3] or grounded[:2]
        idx += 3
        layout = "compare" if s_num == 4 else "bullets"
        content_slides.append(
            {
                "n": s_num,
                "layout": layout,
                "title": f"{topic}: Core Concepts ({s_num - 2})" if layout == "bullets" else f"{topic}: Key Comparison",
                "bullets": [make_bullet(g) for g in slice_g],
                "check_question": None,
            }
        )

    worked_g = grounded[min(len(grounded) - 1, 6)] if grounded else {"text": "Review the worked steps in the source.", "file": chunks[0]["file"], "page": chunks[0]["page"]}
    summary_g = grounded[0] if grounded else worked_g

    slides = [
        {"n": 1, "layout": "title", "title": topic, "bullets": s1_b, "check_question": None},
        {"n": 2, "layout": "objectives", "title": "Learning Objectives", "bullets": s2_b, "check_question": None},
        *content_slides,
        {
            "n": 6,
            "layout": "worked_example",
            "title": f"Worked Example: {topic}",
            "bullets": [make_bullet(worked_g, "Let us walk through an example: ")],
            "check_question": None,
        },
        {
            "n": 7,
            "layout": "summary",
            "title": "Summary & Quick Knowledge Check",
            "bullets": [make_bullet(summary_g, "To wrap up: ")],
            "check_question": f"In your own words, what is the core rule behind {topic}?",
        },
    ]

    lesson_id = f"{course_id}-{uuid.uuid4().hex[:6]}"
    pptx_path = build_klh_pptx(cp, lesson_id, topic, slides)
    total_dur = round(sum(b["audio"]["duration_s"] for sl in slides for b in sl["bullets"]), 1)
    latency = int((time.time() - t0) * 1000)
    log_trace(course_id, "teach_build_deck", "local-grounded-deck", "offline" if OFFLINE_KILL_SWITCH else "online", latency, total_dur)

    return {
        "lesson_id": lesson_id,
        "course_id": course_id,
        "course_title": cp.title,
        "topic": topic,
        "level": level,
        "notice": cp.config.get("notice"),
        "objectives": [b["text"] for b in s2_b],
        "slides": slides,
        "pptx_url": f"/api/tutor/media/{pptx_path.name}",
        "total_duration_s": total_dur,
        "generation_time_ms": latency,
        "status": "draft",
    }


def build_klh_pptx(cp: CoursePack, lesson_id: str, topic: str, slides_data: List[Dict[str, Any]]) -> Path:
    """Generate a real KLH-branded 16:9 .pptx file with maroon & navy theme, logo, footer citations, and speaker notes."""
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.enum.text import PP_ALIGN
    from pptx.util import Inches, Pt

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    MAROON = RGBColor(122, 28, 36)   # #7A1C24
    NAVY = RGBColor(30, 41, 82)      # #1E2952
    CREAM = RGBColor(247, 241, 227)  # #F7F1E3
    DARK = RGBColor(32, 32, 32)
    WHITE = RGBColor(255, 255, 255)

    for s in slides_data:
        slide = prs.slides.add_slide(blank)
        # Cream background
        bg = slide.background
        fill = bg.fill
        fill.solid()
        fill.fore_color.rgb = CREAM

        # Top header bar (KLH Navy)
        hdr = slide.shapes.add_shape(1, Inches(0), Inches(0), Inches(13.333), Inches(1.05))
        hdr.fill.solid()
        hdr.fill.fore_color.rgb = NAVY
        hdr.line.fill.background()

        # Title text
        tb = slide.shapes.add_textbox(Inches(0.6), Inches(0.18), Inches(10.2), Inches(0.7))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = f"{s['n']}. {s['title']}"
        p.font.size = Pt(28)
        p.font.bold = True
        p.font.color.rgb = WHITE

        # KLH Maroon Badge top-right
        badge = slide.shapes.add_shape(1, Inches(11.4), Inches(0.22), Inches(1.45), Inches(0.58))
        badge.fill.solid()
        badge.fill.fore_color.rgb = MAROON
        badge.line.fill.background()
        btf = badge.text_frame
        bp = btf.paragraphs[0]
        bp.text = "KLH"
        bp.alignment = PP_ALIGN.CENTER
        bp.font.size = Pt(18)
        bp.font.bold = True
        bp.font.color.rgb = WHITE

        # Body content (supports compare 2-column vs single-column bullets)
        bullets = s.get("bullets", [])
        if s.get("layout") == "compare" and len(bullets) >= 2:
            mid = len(bullets) // 2
            for col_idx, grp in enumerate([bullets[:mid], bullets[mid:]]):
                left = Inches(0.6 + col_idx * 6.2)
                box = slide.shapes.add_textbox(left, Inches(1.45), Inches(5.9), Inches(5.0))
                ctf = box.text_frame
                ctf.word_wrap = True
                for bi, b in enumerate(grp):
                    para = ctf.paragraphs[0] if bi == 0 else ctf.add_paragraph()
                    para.text = f"• {b['text']}"
                    para.font.size = Pt(20)
                    para.font.color.rgb = DARK
                    para.space_after = Pt(14)
        else:
            box = slide.shapes.add_textbox(Inches(0.75), Inches(1.45), Inches(11.8), Inches(5.0))
            ctf = box.text_frame
            ctf.word_wrap = True
            for bi, b in enumerate(bullets):
                para = ctf.paragraphs[0] if bi == 0 else ctf.add_paragraph()
                para.text = f"• {b['text']}"
                para.font.size = Pt(22)
                para.font.color.rgb = DARK
                para.space_after = Pt(16)

        # Footer with Course Name & Source Citations
        cites = ", ".join(sorted({f"{b['source']['file']} p.{b['source']['page']}" for b in bullets if b.get("source")}))
        ftr = slide.shapes.add_textbox(Inches(0.6), Inches(6.85), Inches(12.1), Inches(0.45))
        ftf = ftr.text_frame
        fp = ftf.paragraphs[0]
        fp.text = f"KLH-AI Tutor | {cp.title} | Sources: {cites} | Slide {s['n']}"
        fp.font.size = Pt(12)
        fp.font.color.rgb = MAROON

        # Full narration in speaker notes
        notes_slide = slide.notes_slide
        notes_slide.notes_text_frame.text = "\n".join(b.get("narration", "") for b in bullets)

    out_path = MEDIA_DIR / f"{lesson_id}.pptx"
    prs.save(str(out_path))
    return out_path
