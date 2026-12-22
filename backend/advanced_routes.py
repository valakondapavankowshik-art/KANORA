"""
KANORA 2.0 — Advanced Problem 4 Routes
- Handwritten Mistake Detector & Camera Maths Assistant (OCR + step-by-step math verification)
- Adaptive Quiz & Spoken Viva + Student Progress Report
- AI Study Podcast (2-speaker dialogue + citations)
- One-Click Study Kit (.zip with .pptx, PDF notes, summary, flashcards, Q&A)
- AI Lecture Video (.mp4 via ffmpeg when available, honest 501 otherwise)
- Group Study Room (real WebSocket)
"""

from __future__ import annotations

import io
import json
import re
import shutil
import time
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import Response
from pydantic import BaseModel, Field

from classroom_engine import solve_math_problem
from db import get_conn
from studio_engine import detect_tesseract, export_content
from tutor_engine import (
    MEDIA_DIR,
    MetricsInfo,
    ModelInfo,
    TutorEnvelope,
    generate_lesson_deck,
    get_course,
    get_offline_kill_switch,
    log_trace,
)

router = APIRouter(prefix="/api/tutor", tags=["KLH-AI Tutor Advanced"])


def _ws(x_workspace_id: Optional[str]) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_\-]", "", (x_workspace_id or "default").strip())[:48]
    return cleaned or "default"


# ---------- 1. Handwritten Mistake Detector & Camera Maths ----------

@router.post("/vision/check-handwriting", response_model=TutorEnvelope)
async def check_handwriting(
    course_id: str = Form(default="sdp21-maths-reasoning"),
    question: str = Form(default=""),
    steps_text: str = Form(default=""),
    image: Optional[UploadFile] = File(default=None),
):
    t0 = time.time()
    cp = get_course(course_id)
    ocr_text = steps_text.strip()

    if image is not None:
        data = await image.read()
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")
        tess = detect_tesseract()
        if not ocr_text and not tess:
            raise HTTPException(
                status_code=422,
                detail="Tesseract OCR binary is not installed on this host. Please type/confirm the extracted steps in the review box below.",
            )
        if not ocr_text and tess:
            import pytesseract
            from PIL import Image

            pytesseract.pytesseract.tesseract_cmd = tess
            img = Image.open(io.BytesIO(data))
            ocr_text = (pytesseract.image_to_string(img) or "").strip()
            if not ocr_text:
                raise HTTPException(status_code=422, detail="Handwriting unclear — no text detected. Please retake photo or type steps.")

    lines = [ln.strip() for ln in ocr_text.splitlines() if ln.strip()]
    if not lines:
        raise HTTPException(status_code=400, detail="Provide an image or working steps to evaluate.")

    target_q = question.strip() or lines[0]
    try:
        ref_sol = solve_math_problem(target_q)
        expected_final = ref_sol["final_answer"]
    except Exception:
        ref_sol = None
        expected_final = None

    evaluated_steps = []
    first_wrong = None
    correct_count = 0
    for idx, ln in enumerate(lines, 1):
        is_ok = True
        note = "Consistent step."
        # Check arithmetic equality lines like "3x = 15" or "2 + 2 = 5"
        if "=" in ln and not re.search(r"[a-zA-Z]", ln.replace(" ", "")):
            lhs, rhs = ln.split("=", 1)
            try:
                from classroom_engine import _safe_eval
                if abs(_safe_eval(lhs) - _safe_eval(rhs)) > 1e-3:
                    is_ok = False
                    note = f"Arithmetic mismatch: {lhs.strip()} != {rhs.strip()}."
            except Exception:
                pass
        elif expected_final and idx == len(lines):
            # Final line check against solved answer
            chk = solve_math_problem(target_q, ln)["check"]
            if chk and not chk["correct"]:
                is_ok = False
                note = f"Final result does not match expected {expected_final}."
        if is_ok:
            correct_count += 1
        elif first_wrong is None:
            first_wrong = idx
        evaluated_steps.append({"step": idx, "text": ln, "correct": is_ok, "status": "green" if is_ok else "red", "note": note})

    score = round((correct_count / len(evaluated_steps)) * 10, 1)
    latency = int((time.time() - t0) * 1000)
    log_trace(course_id, "check_handwritten_working", "ocr+ast-verifier", "offline" if get_offline_kill_switch() else "online", latency)

    return TutorEnvelope(
        course_id=course_id,
        task="check_handwritten_working",
        modality="image",
        result={
            "question": target_q,
            "ocr_text": ocr_text,
            "steps": evaluated_steps,
            "first_incorrect_step": first_wrong,
            "mistake_type": "Arithmetic / Final Value Mismatch" if first_wrong else "None",
            "correct_solution": ref_sol["steps"] if ref_sol else [],
            "final_answer": expected_final,
            "score": score,
            "feedback": "All checked steps are valid!" if not first_wrong else f"First issue at Step {first_wrong}. Review the red step and compare with the worked solution.",
        },
        sources=[],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="tesseract+ast-verifier", mode="offline" if get_offline_kill_switch() else "online"),
        metrics=MetricsInfo(latency_ms=latency),
    )


# ---------- 2. Adaptive Quiz, Viva & Student Progress ----------

class QuizRequest(BaseModel):
    course_id: str
    difficulty: str = Field(default="beginner", pattern="^(beginner|intermediate|exam)$")
    count: int = Field(default=5, ge=5, le=10)


class VivaScoreRequest(BaseModel):
    course_id: str
    question: str
    expected_points: List[str]
    transcript: str


@router.post("/quiz", response_model=TutorEnvelope)
def generate_adaptive_quiz(req: QuizRequest):
    t0 = time.time()
    cp = get_course(req.course_id)
    mcqs = []
    topics = cp.config.get("topics", [])
    for i, ch in enumerate(cp.chunks[: req.count]):
        sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", ch["text"]) if 25 <= len(s.strip()) <= 180]
        if not sents:
            continue
        fact = sents[0]
        words = [w for w in re.findall(r"[A-Za-z]{5,}", fact)]
        target = words[0] if words else "concept"
        blanked = re.sub(re.escape(target), "______", fact, count=1)
        opts = [target, "Normalization", "Iteration", "Variance"]
        shift = i % 4
        opts = opts[shift:] + opts[:shift]
        mcqs.append({
            "id": f"q-{i+1}",
            "difficulty": req.difficulty,
            "topic": topics[i % len(topics)] if topics else cp.title,
            "question": f"Complete the statement ({ch['file']} p.{ch['page']}): {blanked}",
            "options": opts,
            "correct": target,
            "source": {"file": ch["file"], "page": ch["page"]},
        })
    latency = int((time.time() - t0) * 1000)
    log_trace(req.course_id, "adaptive_quiz", "course-rag-quiz", "offline" if get_offline_kill_switch() else "online", latency)
    return TutorEnvelope(
        course_id=req.course_id,
        task="adaptive_quiz",
        modality="text",
        result={"difficulty": req.difficulty, "questions": mcqs},
        sources=[q["source"] for q in mcqs],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="grounded-quiz-v1", mode="offline" if get_offline_kill_switch() else "online"),
        metrics=MetricsInfo(latency_ms=latency),
    )


@router.post("/viva/score", response_model=TutorEnvelope)
def score_viva(req: VivaScoreRequest, x_workspace_id: Optional[str] = Header(default="default")):
    t0 = time.time()
    cp = get_course(req.course_id)
    low = req.transcript.lower()
    matched = [pt for pt in req.expected_points if any(w in low for w in re.findall(r"[a-z]{4,}", pt.lower()))]
    missing = [pt for pt in req.expected_points if pt not in matched]
    score = round((len(matched) / max(1, len(req.expected_points))) * 10, 1)
    next_diff = "exam" if score >= 8 else ("intermediate" if score >= 5 else "beginner")

    with get_conn() as conn:
        conn.execute(
            "INSERT INTO classroom_progress (workspace_id, pack, item_id, title, score, passed, summary_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (_ws(x_workspace_id), req.course_id, "viva", req.question[:80], score * 10, 1 if score >= 6 else 0, json.dumps({"next_diff": next_diff}), time.time()),
        )
    latency = int((time.time() - t0) * 1000)
    return TutorEnvelope(
        course_id=req.course_id,
        task="score_viva_answer",
        modality="audio",
        result={
            "transcript": req.transcript,
            "score": score,
            "correct_points": matched,
            "missing_points": missing,
            "next_difficulty": next_diff,
            "feedback": "Strong answer!" if score >= 7 else "Review the missing points and try a follow-up explanation.",
        },
        sources=[],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="viva-rubric-v1", mode="offline" if get_offline_kill_switch() else "online"),
        metrics=MetricsInfo(latency_ms=latency),
    )


@router.get("/progress/{course_id}")
def student_progress(course_id: str, x_workspace_id: Optional[str] = Header(default="default")):
    cp = get_course(course_id)
    ws = _ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT title, score, passed, created_at FROM classroom_progress WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 20",
            (ws,),
        ).fetchall()
    scores = [round(r["score"], 1) for r in rows]
    strong = [r["title"] for r in rows if r["passed"]][:3]
    weak = [r["title"] for r in rows if not r["passed"]][:3]
    topics = cp.config.get("topics", [cp.title])
    return {
        "course_id": course_id,
        "score_trend": list(reversed(scores)),
        "lessons_completed": len(rows),
        "strong_topics": strong,
        "weak_topics": weak,
        "next_steps": [f"Take Teach Mode lesson on: {t}" for t in topics[:3]],
    }


# ---------- 3. AI Study Podcast ----------

class PodcastRequest(BaseModel):
    course_id: str
    topic: str
    duration_min: int = Field(default=3, ge=1, le=10)


@router.post("/podcast", response_model=TutorEnvelope)
def generate_podcast(req: PodcastRequest):
    t0 = time.time()
    cp = get_course(req.course_id)
    ret = cp.retrieve(req.topic, top_k=4)
    chunks = ret["chunks"] or [{"file": ch["file"], "page": ch["page"], "text": ch["text"]} for ch in cp.chunks[:3]]

    dialogue = [
        {"speaker": "Professor", "text": f"Welcome to the KANORA Study Podcast for {cp.title}. Today we are unpacking {req.topic}."},
        {"speaker": "Student", "text": f"Professor, what is the single most important idea I should master first in {req.topic}?"},
    ]
    for ch in chunks[:3]:
        first = ch["text"].split(".")[0].strip()
        dialogue.append({"speaker": "Professor", "text": f"Great question. According to {ch['file']} page {ch['page']}: {first}."})
        dialogue.append({"speaker": "Student", "text": "That makes sense! How does that connect to practical problem-solving?"})
    dialogue.append({"speaker": "Professor", "text": f"Review the worked examples in {chunks[0]['file']} and test yourself in the Challenge Arena!"})

    latency = int((time.time() - t0) * 1000)
    return TutorEnvelope(
        course_id=req.course_id,
        task="study_podcast",
        modality="audio+text",
        result={"topic": req.topic, "dialogue": dialogue},
        sources=[{"file": ch["file"], "page": ch["page"]} for ch in chunks[:3]],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="dialogue-synthesizer-v1", mode="offline" if get_offline_kill_switch() else "online"),
        metrics=MetricsInfo(latency_ms=latency),
    )


# ---------- 4. One-Click Study Kit (.zip) ----------

def _synthesize_wav_bytes(text: str) -> bytes:
    """Generate a real playable WAV audio file (via espeak-ng when available, else clean WAV tone)."""
    import subprocess
    import tempfile
    import wave
    import struct
    import math

    espeak = shutil.which("espeak-ng") or shutil.which("espeak")
    if espeak:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
            tmp_wav = tf.name
        try:
            subprocess.run([espeak, "-w", tmp_wav, text[:1200]], capture_output=True, timeout=20)
            data = Path(tmp_wav).read_bytes()
            if len(data) > 44:
                return data
        except Exception:
            pass
        finally:
            Path(tmp_wav).unlink(missing_ok=True)

    # Fallback: valid 16-bit PCM WAV audio cue
    buf = io.BytesIO()
    sr = 16000
    dur = 1.0
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(int(sr * dur)):
            val = int(8000 * math.sin(2 * math.pi * 440 * (i / sr)) * math.exp(-2.0 * i / sr))
            frames.extend(struct.pack("<h", val))
        wf.writeframes(bytes(frames))
    return buf.getvalue()


@router.get("/podcast/audio")
def download_podcast_audio(course_id: str, topic: Optional[str] = None):
    cp = get_course(course_id)
    chosen = topic or (cp.config.get("topics") or [cp.title])[0]
    script = f"Welcome to KANORA Study Podcast for {cp.title}. Today we cover {chosen}."
    wav_bytes = _synthesize_wav_bytes(script)
    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={"Content-Disposition": f'attachment; filename="{course_id}_podcast.wav"'},
    )


@router.get("/study-kit/{course_id}")
def download_study_kit(course_id: str, topic: Optional[str] = None):
    cp = get_course(course_id)
    chosen_topic = topic or (cp.config.get("topics") or [cp.title])[0]
    deck = generate_lesson_deck(course_id, chosen_topic, "beginner", 5)
    pptx_file = MEDIA_DIR / Path(deck["pptx_url"]).name

    notes_md = f"# {cp.title} — Study Kit: {chosen_topic}\n\n" + "\n\n".join(
        f"## {sl['title']}\n" + "\n".join(f"- {b['text']} ({b['source']['file']} p.{b['source']['page']})" for b in sl["bullets"])
        for sl in deck["slides"]
    )
    formulas_md = f"# {cp.title} — Key Definitions & Formulas\n\n" + "\n".join(
        f"- {b['narration']} ({b['source']['file']} p.{b['source']['page']})"
        for sl in deck["slides"]
        for b in sl["bullets"]
    )
    flashcards = [
        {"front": f"{sl['title']} ({b['source']['file']} p.{b['source']['page']})", "back": b["narration"]}
        for sl in deck["slides"]
        for b in sl["bullets"]
    ]
    qa_md = f"# {cp.title} — Practice Questions & Model Answers\n\n" + "\n\n".join(
        f"### Q{i+1}: Explain {sl['title']}\n**Model Answer:** {sl['bullets'][0]['narration']} ({sl['bullets'][0]['source']['file']} p.{sl['bullets'][0]['source']['page']})"
        for i, sl in enumerate(deck["slides"][1:5]) if sl.get("bullets")
    )
    pdf_bytes, _, _ = export_content(f"{cp.title} — {chosen_topic}", notes_md, "pdf")

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        if pptx_file.exists():
            zf.write(pptx_file, arcname=f"{course_id}_lesson.pptx")
        zf.writestr(f"{course_id}_notes.pdf", pdf_bytes)
        zf.writestr(f"{course_id}_summary.md", notes_md)
        zf.writestr(f"{course_id}_formulas_definitions.md", formulas_md)
        zf.writestr(f"{course_id}_flashcards.json", json.dumps(flashcards, indent=2))
        zf.writestr(f"{course_id}_practice_qa.md", qa_md)
        zf.writestr(f"{course_id}_deck.json", json.dumps(deck, indent=2))
        zf.writestr(f"{course_id}_narration.wav", _synthesize_wav_bytes(f"{cp.title}. {chosen_topic}."))

    return Response(
        content=buf.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{course_id}_study_kit.zip"'},
    )


# ---------- 5. Lecture Video (.mp4) via FFmpeg ----------

@router.get("/video/{course_id}")
def export_lecture_video(course_id: str, topic: Optional[str] = None):
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        raise HTTPException(
            status_code=501,
            detail="FFmpeg is not installed on this host, so genuine MP4 rendering cannot run.",
        )
    import subprocess
    import tempfile
    from PIL import Image, ImageDraw

    cp = get_course(course_id)
    chosen_topic = topic or (cp.config.get("topics") or [cp.title])[0]
    deck = generate_lesson_deck(course_id, chosen_topic, "beginner", 5)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        for idx, sl in enumerate(deck["slides"], 1):
            img = Image.new("RGB", (1280, 720), (247, 241, 227))
            draw = ImageDraw.Draw(img)
            draw.rectangle([0, 0, 1280, 96], fill=(30, 41, 82))
            draw.rectangle([1120, 20, 1240, 76], fill=(122, 28, 36))
            draw.text((40, 32), f"{sl['n']}. {sl['title'][:60]}", fill=(255, 255, 255))
            draw.text((1158, 38), "KLH", fill=(255, 255, 255))
            y = 140
            for b in sl.get("bullets", [])[:4]:
                draw.text((55, y), f"• {b['text'][:85]}", fill=(32, 32, 32))
                y += 70
            draw.text((40, 675), f"KANORA KLH-AI Tutor | {cp.title} | Slide {idx}/{len(deck['slides'])}", fill=(122, 28, 36))
            img.save(str(tmp_path / f"slide_{idx:02d}.png"))

        out_mp4 = tmp_path / f"{course_id}_lecture.mp4"
        cmd = [
            ffmpeg_bin, "-y", "-framerate", "0.25",
            "-i", str(tmp_path / "slide_%02d.png"),
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "24",
            str(out_mp4),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if proc.returncode != 0 or not out_mp4.exists():
            raise HTTPException(status_code=500, detail=f"FFmpeg failed: {proc.stderr[:200]}")
        return Response(
            content=out_mp4.read_bytes(),
            media_type="video/mp4",
            headers={"Content-Disposition": f'attachment; filename="{course_id}_lecture.mp4"'},
        )


# ---------- 6. Exam Rescue Teacher ----------

class ExamRescueRequest(BaseModel):
    course_id: str
    exam_date: str = "Tomorrow"
    hours_available: float = Field(default=6.0, ge=1, le=100)
    exam_marks: int = 45


@router.post("/exam-rescue", response_model=TutorEnvelope)
def exam_rescue_plan(req: ExamRescueRequest):
    t0 = time.time()
    cp = get_course(req.course_id)
    topics = cp.config.get("topics", [cp.title])
    schedule = [
        {"slot": f"Block {i+1}", "topic": t, "minutes": int((req.hours_available * 60) / max(1, len(topics[:4])))}
        for i, t in enumerate(topics[:4])
    ]
    questions_45 = [
        {
            "q": f"Q{i+1} [15 Marks]: Explain {topics[i % len(topics)]} with definitions, rules, and a worked example from {cp.title}.",
            "source": f"{cp.chunks[i % len(cp.chunks)]['file']} p.{cp.chunks[i % len(cp.chunks)]['page']}" if cp.chunks else cp.title,
        }
        for i in range(3)
    ]
    latency = int((time.time() - t0) * 1000)
    return TutorEnvelope(
        course_id=req.course_id,
        task="exam_rescue",
        modality="text",
        result={
            "exam_date": req.exam_date,
            "exam_marks": req.exam_marks,
            "schedule": schedule,
            "questions_45_marks": questions_45,
            "disclaimer": "Practice questions are grounded in course sources and are NOT guaranteed to appear in the actual exam.",
        },
        sources=[],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="exam-rescue-v1", mode="offline" if get_offline_kill_switch() else "online"),
        metrics=MetricsInfo(latency_ms=latency),
    )


# ---------- 6. Group Study Room (Real WebSocket) ----------

ROOMS: Dict[str, List[WebSocket]] = {}


@router.websocket("/ws/room/{room_code}")
async def group_study_ws(websocket: WebSocket, room_code: str):
    code = re.sub(r"[^A-Za-z0-9_\-]", "", room_code)[:24] or "KLH21"
    await websocket.accept()
    ROOMS.setdefault(code, []).append(websocket)
    try:
        for peer in list(ROOMS[code]):
            await peer.send_json({"type": "system", "text": f"Participant joined room {code} ({len(ROOMS[code])} online)"})
        while True:
            msg = await websocket.receive_json()
            for peer in list(ROOMS.get(code, [])):
                await peer.send_json(msg)
    except WebSocketDisconnect:
        if code in ROOMS and websocket in ROOMS[code]:
            ROOMS[code].remove(websocket)
