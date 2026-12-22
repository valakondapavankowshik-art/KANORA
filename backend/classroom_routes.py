"""
KANORA AI Classroom API Routes — Team 21
Mounts SDP 21 (Maths Reasoning Tutor), SDP 41 (SQL Query Coach),
and SDP 49 (Public Speaking Coach) with SQLite progress persistence.
"""

from __future__ import annotations

import json
import re
import time
from typing import Any, Dict, Optional

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from classroom_engine import (
    MATH_PRESETS,
    SPEAKING_PROMPTS,
    SQL_CHALLENGES,
    analyze_speech,
    evaluate_sql_query,
    get_sql_schema,
    solve_math_problem,
)
from db import get_conn, init_db

init_db()
router = APIRouter(prefix="/api/classroom", tags=["AI Classroom (Problem 4 — Team 21)"])


def _ws(x_workspace_id: Optional[str]) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_\-]", "", (x_workspace_id or "default").strip())[:48]
    return cleaned or "default"


def _record(ws: str, pack: str, item_id: str, title: str, score: float, passed: bool, summary: Dict[str, Any]):
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO classroom_progress (workspace_id, pack, item_id, title, score, passed, summary_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (ws, pack, item_id, title[:120], float(score), 1 if passed else 0, json.dumps(summary), time.time()),
        )


class MathRequest(BaseModel):
    problem: str = Field(..., min_length=1, max_length=300)
    student_answer: str = Field(default="", max_length=200)


class SqlRunRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    challenge_id: Optional[str] = None


class SpeechRequest(BaseModel):
    transcript: str = Field(..., min_length=3, max_length=6000)
    duration_sec: float = Field(default=30.0, ge=3, le=1800)
    prompt_title: str = Field(default="Freestyle Practice", max_length=120)


@router.get("/overview")
def classroom_overview(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT pack, COUNT(*) AS attempts, SUM(passed) AS passed, AVG(score) AS avg_score FROM classroom_progress WHERE workspace_id = ? GROUP BY pack",
            (ws,),
        ).fetchall()
    stats = {
        r["pack"]: {
            "attempts": r["attempts"],
            "passed": r["passed"] or 0,
            "avg_score": round(r["avg_score"] or 0.0, 1),
        }
        for r in rows
    }
    return {
        "team_number": 21,
        "module": "AI Classroom",
        "packs": [
            {"code": "SDP 21", "title": "Step-by-Step Maths Reasoning Tutor", "items": len(MATH_PRESETS), "stats": stats.get("SDP 21", {"attempts": 0, "passed": 0, "avg_score": 0})},
            {"code": "SDP 41", "title": "SQL Query Coach", "items": len(SQL_CHALLENGES), "stats": stats.get("SDP 41", {"attempts": 0, "passed": 0, "avg_score": 0})},
            {"code": "SDP 49", "title": "Public Speaking Coach", "items": len(SPEAKING_PROMPTS), "stats": stats.get("SDP 49", {"attempts": 0, "passed": 0, "avg_score": 0})},
        ],
    }


@router.get("/math/presets")
def math_presets():
    return MATH_PRESETS


@router.post("/math/solve")
def math_solve(req: MathRequest, x_workspace_id: Optional[str] = Header(default="default")):
    try:
        res = solve_math_problem(req.problem, req.student_answer)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if res.get("check"):
        ok = res["check"]["correct"]
        _record(_ws(x_workspace_id), "SDP 21", res["topic"], res["problem"], 100.0 if ok else 40.0, ok, {"final_answer": res["final_answer"]})
    return res


@router.get("/sql/setup")
def sql_setup():
    return {
        "schema": get_sql_schema(),
        "challenges": [
            {k: v for k, v in ch.items() if k != "solution"} for ch in SQL_CHALLENGES
        ],
    }


@router.post("/sql/run")
def sql_run(req: SqlRunRequest, x_workspace_id: Optional[str] = Header(default="default")):
    res = evaluate_sql_query(req.query, req.challenge_id)
    if req.challenge_id and res["ok"]:
        ch = next((c for c in SQL_CHALLENGES if c["id"] == req.challenge_id), None)
        if ch:
            _record(_ws(x_workspace_id), "SDP 41", ch["id"], ch["title"], 100.0 if res["passed"] else 30.0, bool(res["passed"]), {"row_count": res["row_count"]})
    return res


@router.get("/speech/prompts")
def speech_prompts():
    return SPEAKING_PROMPTS


@router.post("/speech/analyze")
def speech_analyze(req: SpeechRequest, x_workspace_id: Optional[str] = Header(default="default")):
    try:
        res = analyze_speech(req.transcript, req.duration_sec, req.prompt_title)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    overall = res["scores"]["overall"]
    _record(_ws(x_workspace_id), "SDP 49", req.prompt_title, req.prompt_title, overall, overall >= 70, {"wpm": res["wpm"], "fillers": res["total_fillers"]})
    return res


@router.get("/history")
def classroom_history(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, pack, item_id, title, score, passed, summary_json, created_at FROM classroom_progress WHERE workspace_id = ? ORDER BY id DESC LIMIT 25",
            (ws,),
        ).fetchall()
    return [
        {
            "id": r["id"],
            "pack": r["pack"],
            "title": r["title"],
            "score": r["score"],
            "passed": bool(r["passed"]),
            "summary": json.loads(r["summary_json"]),
            "created_at": r["created_at"],
        }
        for r in rows
    ]
