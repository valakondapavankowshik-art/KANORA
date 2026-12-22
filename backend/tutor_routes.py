"""
KANORA 2.0 — KLH-AI Tutor API Routes (Problem 4 — Team 21)
"""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, Header, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from db import get_conn
from tutor_engine import (
    MEDIA_DIR,
    REQUEST_TRACES,
    TutorEnvelope,
    ModelInfo,
    MetricsInfo,
    authenticate_user,
    get_course,
    get_offline_kill_switch,
    ingest_surprise_course_zip,
    reload_courses,
    set_offline_kill_switch,
    verify_jwt_token,
)

router = APIRouter(prefix="/api/tutor", tags=["KLH-AI Tutor (Problem 4)"])


def _require_auth(authorization: Optional[str], allowed_roles: Optional[List[str]] = None) -> Dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header (401).")
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = verify_jwt_token(token)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    if allowed_roles and payload.get("role") not in allowed_roles:
        raise HTTPException(status_code=403, detail=f"Role '{payload.get('role')}' is forbidden for this endpoint (403).")
    return payload


class LoginRequest(BaseModel):
    email: str
    password: str


class TeachRequest(BaseModel):
    course_id: str
    topic: str = Field(..., min_length=2, max_length=150)
    level: str = Field(default="beginner", pattern="^(beginner|intermediate|exam)$")
    duration_min: int = Field(default=5, ge=5, le=10)


class CourseQARequest(BaseModel):
    course_id: str
    question: str = Field(..., min_length=2, max_length=1000)


class KillSwitchRequest(BaseModel):
    enabled: bool


class PublishLessonRequest(BaseModel):
    lesson_id: str
    course_id: str
    deck: Dict[str, Any]


# ---------- Auth ----------

@router.post("/auth/login")
def tutor_login(req: LoginRequest):
    res = authenticate_user(req.email, req.password)
    if not res:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return res


@router.get("/auth/me")
def tutor_me(authorization: Optional[str] = Header(default=None)):
    return _require_auth(authorization)


# ---------- Courses & Eval ----------

@router.get("/courses")
def list_courses():
    return {"courses": reload_courses(), "offline_mode": get_offline_kill_switch()}


@router.get("/courses/{course_id}/eval")
def evaluate_course(course_id: str):
    try:
        cp = get_course(course_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return cp.evaluate_rag()


@router.post("/courses/upload-pack")
async def upload_course_pack(
    file: UploadFile = File(...),
    authorization: Optional[str] = Header(default=None),
):
    _require_auth(authorization, allowed_roles=["admin"])
    if not file.filename or not file.filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Upload a .zip containing course.yaml and sources/.")
    data = await file.read()
    try:
        res = ingest_surprise_course_zip(data)
        return {"status": "loaded", **res}
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc))


# ---------- Module 1: Teach Mode + PPTX + Publish ----------

@router.post("/teach", response_model=TutorEnvelope)
def teach_lesson(req: TeachRequest):
    from tutor_engine import generate_lesson_deck

    try:
        cp = get_course(req.course_id)
        deck = generate_lesson_deck(req.course_id, req.topic, req.level, req.duration_min)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    mode = "offline" if get_offline_kill_switch() else "online"
    return TutorEnvelope(
        course_id=req.course_id,
        task="teach_lesson",
        modality="slides+audio",
        result=deck,
        sources=[
            {"file": b["source"]["file"], "page": b["source"]["page"]}
            for sl in deck["slides"]
            for b in sl["bullets"][:1]
        ],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="grounded-deck-v1", mode=mode),
        metrics=MetricsInfo(latency_ms=deck["generation_time_ms"]),
    )


@router.post("/faculty/publish")
def faculty_publish(req: PublishLessonRequest, authorization: Optional[str] = Header(default=None)):
    _require_auth(authorization, allowed_roles=["faculty", "admin"])
    deck = {**req.deck, "status": "published"}
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO official_sessions (id, workspace_id, title, messages_json, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET messages_json=excluded.messages_json, updated_at=excluded.updated_at",
            (f"pub_{req.lesson_id}", "published_lessons", f"{req.course_id}: {deck.get('topic', 'Lesson')}", json.dumps(deck), time.time()),
        )
    return {"published": True, "lesson_id": req.lesson_id}


@router.get("/faculty/published")
def faculty_list_published():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, title, messages_json, updated_at FROM official_sessions WHERE workspace_id = 'published_lessons' ORDER BY updated_at DESC"
        ).fetchall()
    return [
        {"id": r["id"], "title": r["title"], "deck": json.loads(r["messages_json"]), "updated_at": r["updated_at"]}
        for r in rows
    ]


@router.get("/faculty/analytics")
def faculty_analytics(authorization: Optional[str] = Header(default=None)):
    _require_auth(authorization, allowed_roles=["faculty", "admin"])
    with get_conn() as conn:
        rows = conn.execute("SELECT pack, title, score, passed FROM classroom_progress").fetchall()
    total = len(rows)
    avg = round(sum(r["score"] for r in rows) / total, 1) if total else 0.0
    weak = sorted([{"pack": r["pack"], "title": r["title"], "score": r["score"]} for r in rows if not r["passed"]], key=lambda x: x["score"])[:3]
    return {"total_attempts": total, "average_score": avg, "weakest_topics": weak}


@router.get("/media/{filename}")
def serve_media(filename: str):
    path = (MEDIA_DIR / Path(filename).name).resolve()
    if not path.exists() or not str(path).startswith(str(MEDIA_DIR.resolve())):
        raise HTTPException(status_code=404, detail="Media file not found.")
    return FileResponse(
        str(path),
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        filename=path.name,
    )


# ---------- Module 2: Course Q&A (Grounded + Raise Hand) ----------

@router.post("/qa", response_model=TutorEnvelope)
def course_qa(req: CourseQARequest):
    try:
        cp = get_course(req.course_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    ans = cp.answer_question(req.question)
    mode = "offline" if get_offline_kill_switch() else "online"
    return TutorEnvelope(
        course_id=req.course_id,
        task="course_qa",
        modality="text",
        result={
            "answer": ans["answer"],
            "in_scope": ans["in_scope"],
            "nearest_topic": ans["nearest_topic"],
            "chunks": ans["chunks"],
        },
        sources=ans["sources"],
        notice=cp.config.get("notice"),
        model=ModelInfo(provider="kanora-local", name="bm25-tfidf-rag", mode=mode),
        metrics=MetricsInfo(latency_ms=ans["latency_ms"]),
    )


# ---------- Admin: Kill Switch & Tracing ----------

@router.post("/admin/kill-switch")
def toggle_kill_switch(req: KillSwitchRequest, authorization: Optional[str] = Header(default=None)):
    _require_auth(authorization, allowed_roles=["admin"])
    state = set_offline_kill_switch(req.enabled)
    return {"offline_mode": state}


@router.get("/admin/traces")
def get_traces(authorization: Optional[str] = Header(default=None)):
    _require_auth(authorization, allowed_roles=["admin"])
    return {"offline_mode": get_offline_kill_switch(), "traces": list(REQUEST_TRACES)}
