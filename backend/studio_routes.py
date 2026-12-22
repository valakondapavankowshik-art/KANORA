"""
KANORA Smart Document Studio, Bookmarks, Persistence & System Diagnostics APIs.
Strictly isolated from the official KLH_Document.pdf regulations RAG index.
"""

from __future__ import annotations

import json
import os
import re
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from fastapi import APIRouter, File, Header, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field

from db import db_health, get_conn, init_db
from studio_engine import (
    OUTPUTS_DIR,
    UPLOADS_DIR,
    build_annotated_pdf,
    chat_with_documents,
    check_library_availability,
    compress_pdf_file,
    detect_tesseract,
    export_content,
    extract_highlights,
    generate_exam_prep,
    generate_study_notes,
    parse_document,
    summarize_document,
)

init_db()
router = APIRouter(prefix="/api", tags=["Smart Document Studio & Diagnostics"])


def _safe_ws(x_workspace_id: Optional[str]) -> str:
    raw = (x_workspace_id or "default").strip()
    cleaned = re.sub(r"[^A-Za-z0-9_\-]", "", raw)[:48]
    return cleaned or "default"


def _load_doc(doc_id: str, ws: str) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM studio_documents WHERE id = ? AND workspace_id = ?",
            (doc_id, ws),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found in your workspace.")
    return {
        "id": row["id"],
        "workspace_id": row["workspace_id"],
        "filename": row["filename"],
        "file_type": row["file_type"],
        "size_bytes": row["size_bytes"],
        "page_count": row["page_count"],
        "word_count": row["word_count"],
        "status": row["status"],
        "error_message": row["error_message"],
        "ocr_used": bool(row["ocr_used"]),
        "stored_path": row["stored_path"],
        "created_at": row["created_at"],
        **json.loads(row["extracted_json"]),
    }


# ---------- Request Models ----------

class SummarizeRequest(BaseModel):
    doc_id: str
    mode: str = Field(default="medium", pattern="^(short|medium|detailed|custom|bullet|chapter|page|simple|exam)$")
    custom_words: int = Field(default=150, ge=30, le=1200)
    language: str = Field(default="en", pattern="^(en|te|hi)$")
    allow_external_ai: bool = False


class NotesRequest(BaseModel):
    doc_id: str
    level: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")


class StudioChatRequest(BaseModel):
    doc_ids: List[str] = Field(..., min_length=1)
    query: str = Field(..., min_length=1, max_length=1500)
    language: str = Field(default="en", pattern="^(en|te|hi)$")
    allow_external_ai: bool = False


class ExamPrepRequest(BaseModel):
    doc_id: str
    mode: str = Field(default="mixed", pattern="^(mixed|mcq|short|long|scenario|flashcards|exam45)$")
    count: int = Field(default=6, ge=1, le=20)


class ExportRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    content: str = Field(..., min_length=1)
    format: str = Field(default="md", pattern="^(pdf|docx|md|txt)$")


class CompressRequest(BaseModel):
    doc_id: str
    level: str = Field(default="standard", pattern="^(light|standard|strong)$")


class BookmarkRequest(BaseModel):
    kind: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1, max_length=200)
    subtitle: str = ""
    page_number: Optional[int] = None
    payload: Dict[str, Any] = {}


class SessionSaveRequest(BaseModel):
    id: str
    title: str
    messages: List[Dict[str, Any]]
    updated_at: Optional[float] = None


# ---------- Universal Document Upload & Management ----------

@router.post("/studio/upload")
async def studio_upload(
    files: List[UploadFile] = File(...),
    x_workspace_id: Optional[str] = Header(default="default"),
):
    ws = _safe_ws(x_workspace_id)
    results = []
    for f in files:
        fname = Path(f.filename or "document").name
        data = await f.read()
        doc_id = uuid.uuid4().hex[:12]
        safe_ext = Path(fname).suffix.lower()
        stored = UPLOADS_DIR / f"{ws}_{doc_id}{safe_ext}"
        try:
            parsed = parse_document(fname, data)
            stored.write_bytes(data)
            extracted_payload = {
                "segments": parsed["segments"],
                "warnings": parsed["warnings"],
            }
            with get_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO studio_documents
                    (id, workspace_id, filename, file_type, size_bytes, page_count, word_count, status, error_message, ocr_used, stored_path, extracted_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        doc_id, ws, fname, parsed["file_type"], len(data),
                        parsed["page_count"], parsed["word_count"], "ready", "",
                        1 if parsed["ocr_used"] else 0, str(stored),
                        json.dumps(extracted_payload, ensure_ascii=False), time.time(),
                    ),
                )
            results.append({
                "id": doc_id,
                "filename": fname,
                "file_type": parsed["file_type"],
                "size_bytes": len(data),
                "page_count": parsed["page_count"],
                "word_count": parsed["word_count"],
                "ocr_used": parsed["ocr_used"],
                "warnings": parsed["warnings"],
                "status": "ready",
            })
        except Exception as exc:
            if stored.exists():
                stored.unlink(missing_ok=True)
            results.append({
                "id": None,
                "filename": fname,
                "size_bytes": len(data),
                "status": "error",
                "error": str(exc),
            })
    return {"uploaded": results}


@router.get("/studio/documents")
def studio_list_docs(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, filename, file_type, size_bytes, page_count, word_count, status, ocr_used, created_at FROM studio_documents WHERE workspace_id = ? ORDER BY created_at DESC",
            (ws,),
        ).fetchall()
    return [dict(r, ocr_used=bool(r["ocr_used"])) for r in rows]


@router.get("/studio/documents/{doc_id}")
def studio_get_doc(doc_id: str, x_workspace_id: Optional[str] = Header(default="default")):
    return _load_doc(doc_id, _safe_ws(x_workspace_id))


@router.get("/studio/documents/{doc_id}/raw")
def studio_raw_file(doc_id: str, download: bool = False, x_workspace_id: Optional[str] = Header(default="default"), ws: Optional[str] = Query(default=None)):
    workspace = _safe_ws(ws or x_workspace_id)
    doc = _load_doc(doc_id, workspace)
    path = Path(doc["stored_path"])
    if not path.exists():
        raise HTTPException(status_code=404, detail="Stored file not found on disk.")
    disp = "attachment" if download else "inline"
    return FileResponse(str(path), headers={"Content-Disposition": f'{disp}; filename="{doc["filename"]}"'})


@router.delete("/studio/documents/{doc_id}")
def studio_delete_doc(doc_id: str, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    doc = _load_doc(doc_id, ws)
    p = Path(doc["stored_path"])
    if p.exists():
        p.unlink(missing_ok=True)
    with get_conn() as conn:
        conn.execute("DELETE FROM studio_documents WHERE id = ? AND workspace_id = ?", (doc_id, ws))
    return {"deleted": True, "id": doc_id}


@router.delete("/studio/documents")
def studio_clear_docs(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute("SELECT stored_path FROM studio_documents WHERE workspace_id = ?", (ws,)).fetchall()
        for r in rows:
            Path(r["stored_path"]).unlink(missing_ok=True)
        conn.execute("DELETE FROM studio_documents WHERE workspace_id = ?", (ws,))
        conn.execute("DELETE FROM studio_chats WHERE workspace_id = ?", (ws,))
    return {"cleared": True}


# ---------- Summarizer, Notes, Highlights, Exam Prep ----------

@router.post("/studio/summarize")
async def studio_summarize(req: SummarizeRequest, x_workspace_id: Optional[str] = Header(default="default")):
    doc = _load_doc(req.doc_id, _safe_ws(x_workspace_id))
    return await summarize_document(
        doc["segments"],
        mode=req.mode,
        custom_words=req.custom_words,
        language=req.language,
        allow_external_ai=req.allow_external_ai,
    )


@router.post("/studio/notes")
def studio_notes(req: NotesRequest, x_workspace_id: Optional[str] = Header(default="default")):
    doc = _load_doc(req.doc_id, _safe_ws(x_workspace_id))
    return generate_study_notes(doc["segments"], level=req.level, filename=doc["filename"])


@router.post("/studio/highlights/{doc_id}")
def studio_highlights(doc_id: str, x_workspace_id: Optional[str] = Header(default="default")):
    doc = _load_doc(doc_id, _safe_ws(x_workspace_id))
    return {
        "doc_id": doc_id,
        "filename": doc["filename"],
        "can_annotate_pdf": doc["file_type"] == "PDF",
        "highlights": extract_highlights(doc["segments"]),
    }


@router.post("/studio/highlights/{doc_id}/annotated-pdf")
def studio_annotated_pdf(doc_id: str, x_workspace_id: Optional[str] = Header(default="default")):
    doc = _load_doc(doc_id, _safe_ws(x_workspace_id))
    if doc["file_type"] != "PDF":
        raise HTTPException(status_code=400, detail="Annotated PDF highlight export is available for PDF files only.")
    hls = extract_highlights(doc["segments"])
    out_path = build_annotated_pdf(Path(doc["stored_path"]), hls, doc["filename"])
    return FileResponse(
        str(out_path),
        media_type="application/pdf",
        filename=f"annotated_{doc['filename']}",
    )


@router.post("/studio/exam-prep")
def studio_exam_prep(req: ExamPrepRequest, x_workspace_id: Optional[str] = Header(default="default")):
    doc = _load_doc(req.doc_id, _safe_ws(x_workspace_id))
    return generate_exam_prep(doc["segments"], mode=req.mode, count=req.count, filename=doc["filename"])


# ---------- Isolated Document RAG Chat ----------

@router.post("/studio/chat")
async def studio_chat(req: StudioChatRequest, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    docs = [_load_doc(did, ws) for did in req.doc_ids]
    res = await chat_with_documents(docs, req.query, language=req.language, allow_external_ai=req.allow_external_ai)
    now = time.time()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO studio_chats (workspace_id, doc_ids_json, role, content, citations_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (ws, json.dumps(req.doc_ids), "user", req.query, "[]", now),
        )
        conn.execute(
            "INSERT INTO studio_chats (workspace_id, doc_ids_json, role, content, citations_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (ws, json.dumps(req.doc_ids), "assistant", res["answer"], json.dumps(res.get("citations", [])), now + 0.001),
        )
    return res


@router.get("/studio/chat/history")
def studio_chat_history(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, doc_ids_json, role, content, citations_json, created_at FROM studio_chats WHERE workspace_id = ? ORDER BY id DESC LIMIT 40",
            (ws,),
        ).fetchall()
    return [
        {
            "id": r["id"],
            "doc_ids": json.loads(r["doc_ids_json"]),
            "role": r["role"],
            "content": r["content"],
            "citations": json.loads(r["citations_json"]),
            "created_at": r["created_at"],
        }
        for r in reversed(rows)
    ]


@router.delete("/studio/chat/history")
def studio_clear_chat(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        conn.execute("DELETE FROM studio_chats WHERE workspace_id = ?", (ws,))
    return {"cleared": True}


# ---------- Real PDF Compression ----------

@router.post("/studio/compress")
def studio_compress(req: CompressRequest, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    doc = _load_doc(req.doc_id, ws)
    if doc["file_type"] != "PDF":
        raise HTTPException(status_code=400, detail="PDF compression only works on PDF files.")
    res = compress_pdf_file(Path(doc["stored_path"]), level=req.level, original_name=doc["filename"])
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO compression_history
            (id, workspace_id, source_doc_id, filename, level, original_bytes, compressed_bytes, reduction_pct, pages_before, pages_after, effective, output_path, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                res["id"], ws, doc["id"], res["filename"], res["level"],
                res["original_bytes"], res["compressed_bytes"], res["reduction_pct"],
                res["pages_before"], res["pages_after"], 1 if res["effective"] else 0,
                res["output_path"], time.time(),
            ),
        )
    return {k: v for k, v in res.items() if k != "output_path"}


@router.post("/studio/compress-upload")
async def studio_compress_direct(
    file: UploadFile = File(...),
    level: str = Query(default="standard", pattern="^(light|standard|strong)$"),
    x_workspace_id: Optional[str] = Header(default="default"),
):
    ws = _safe_ws(x_workspace_id)
    fname = Path(file.filename or "upload.pdf").name
    if not fname.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files can be compressed.")
    data = await file.read()
    tmp_path = UPLOADS_DIR / f"cmp_{uuid.uuid4().hex[:8]}_{fname}"
    tmp_path.write_bytes(data)
    try:
        res = compress_pdf_file(tmp_path, level=level, original_name=fname)
    finally:
        tmp_path.unlink(missing_ok=True)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO compression_history
            (id, workspace_id, source_doc_id, filename, level, original_bytes, compressed_bytes, reduction_pct, pages_before, pages_after, effective, output_path, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                res["id"], ws, None, res["filename"], res["level"],
                res["original_bytes"], res["compressed_bytes"], res["reduction_pct"],
                res["pages_before"], res["pages_after"], 1 if res["effective"] else 0,
                res["output_path"], time.time(),
            ),
        )
    return {k: v for k, v in res.items() if k != "output_path"}


@router.get("/studio/compressed/{comp_id}")
def studio_download_compressed(comp_id: str, download: bool = False):
    with get_conn() as conn:
        row = conn.execute("SELECT filename, output_path FROM compression_history WHERE id = ?", (comp_id,)).fetchone()
    if not row or not Path(row["output_path"]).exists():
        raise HTTPException(status_code=404, detail="Compressed PDF not found.")
    disp = "attachment" if download else "inline"
    return FileResponse(row["output_path"], media_type="application/pdf", headers={"Content-Disposition": f'{disp}; filename="{row["filename"]}"'})


# ---------- Multi-Format Export ----------

@router.post("/studio/export")
def studio_export(req: ExportRequest):
    raw, media_type, fname = export_content(req.title, req.content, fmt=req.format)
    return Response(
        content=raw,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )


# ---------- Official Chat Session Persistence & Bookmarks ----------

@router.get("/sessions")
def list_official_sessions(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, title, messages_json, updated_at FROM official_sessions WHERE workspace_id = ? ORDER BY updated_at DESC LIMIT 40",
            (ws,),
        ).fetchall()
    return [
        {"id": r["id"], "title": r["title"], "messages": json.loads(r["messages_json"]), "updatedAt": r["updated_at"]}
        for r in rows
    ]


@router.post("/sessions")
def save_official_session(req: SessionSaveRequest, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    ts = req.updated_at or (time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO official_sessions (id, workspace_id, title, messages_json, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET title=excluded.title, messages_json=excluded.messages_json, updated_at=excluded.updated_at
            """,
            (req.id, ws, req.title, json.dumps(req.messages, ensure_ascii=False), ts),
        )
    return {"saved": True, "id": req.id}


@router.delete("/sessions/{session_id}")
def delete_official_session(session_id: str, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        conn.execute("DELETE FROM official_sessions WHERE id = ? AND workspace_id = ?", (session_id, ws))
    return {"deleted": True}


@router.get("/bookmarks")
def list_bookmarks(x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, kind, title, subtitle, page_number, payload_json, created_at FROM bookmarks WHERE workspace_id = ? ORDER BY created_at DESC",
            (ws,),
        ).fetchall()
    return [
        {
            "id": r["id"], "kind": r["kind"], "title": r["title"], "subtitle": r["subtitle"],
            "page_number": r["page_number"], "payload": json.loads(r["payload_json"]), "created_at": r["created_at"],
        }
        for r in rows
    ]


@router.post("/bookmarks")
def add_bookmark(req: BookmarkRequest, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    bid = uuid.uuid4().hex[:10]
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO bookmarks (id, workspace_id, kind, title, subtitle, page_number, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (bid, ws, req.kind, req.title, req.subtitle, req.page_number, json.dumps(req.payload), time.time()),
        )
    return {"id": bid, "saved": True}


@router.delete("/bookmarks/{bid}")
def delete_bookmark(bid: str, x_workspace_id: Optional[str] = Header(default="default")):
    ws = _safe_ws(x_workspace_id)
    with get_conn() as conn:
        conn.execute("DELETE FROM bookmarks WHERE id = ? AND workspace_id = ?", (bid, ws))
    return {"deleted": True}


# ---------- Real AI API Connection Test & System Diagnostics ----------

@router.post("/settings/test-ai")
async def test_ai_connection():
    """Real live ping to whichever LLM provider is configured in backend/.env. Never exposes secrets."""
    # Check Gemini
    if os.getenv("GEMINI_API_KEY"):
        model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={os.getenv('GEMINI_API_KEY')}",
                    json={"contents": [{"parts": [{"text": "Reply strictly with OK"}]}], "generationConfig": {"maxOutputTokens": 10}},
                )
                if r.status_code == 200:
                    return {"status": "Working", "provider": f"Gemini ({model})", "detail": "Live API ping succeeded."}
                return {"status": "Failed", "provider": f"Gemini ({model})", "detail": f"HTTP {r.status_code}: check key validity or quota."}
        except Exception as exc:
            return {"status": "Failed", "provider": f"Gemini ({model})", "detail": f"Network/timeout error: {type(exc).__name__}"}

    if os.getenv("OPENAI_API_KEY"):
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {os.getenv('OPENAI_API_KEY')}"},
                    json={"model": model, "messages": [{"role": "user", "content": "OK"}], "max_tokens": 5},
                )
                if r.status_code == 200:
                    return {"status": "Working", "provider": f"OpenAI ({model})", "detail": "Live API ping succeeded."}
                return {"status": "Failed", "provider": f"OpenAI ({model})", "detail": f"HTTP {r.status_code}: check key validity or quota."}
        except Exception as exc:
            return {"status": "Failed", "provider": f"OpenAI ({model})", "detail": f"Network/timeout error: {type(exc).__name__}"}

    if os.getenv("GROQ_API_KEY"):
        model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {os.getenv('GROQ_API_KEY')}"},
                    json={"model": model, "messages": [{"role": "user", "content": "OK"}], "max_tokens": 5},
                )
                if r.status_code == 200:
                    return {"status": "Working", "provider": f"Groq ({model})", "detail": "Live API ping succeeded."}
                return {"status": "Failed", "provider": f"Groq ({model})", "detail": f"HTTP {r.status_code}: check key validity or quota."}
        except Exception as exc:
            return {"status": "Failed", "provider": f"Groq ({model})", "detail": f"Network/timeout error: {type(exc).__name__}"}

    if os.getenv("ENABLE_OLLAMA", "false").lower() == "true":
        url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                r = await client.get(f"{url}/api/tags")
                if r.status_code == 200:
                    models = [m["name"] for m in r.json().get("models", [])]
                    if models:
                        return {"status": "Working", "provider": f"Ollama ({models[0]})", "detail": f"{len(models)} local model(s) ready."}
                    return {"status": "Failed", "provider": "Ollama", "detail": "Ollama running but no models pulled yet."}
        except Exception:
            return {"status": "Failed", "provider": "Ollama", "detail": "Ollama not reachable at OLLAMA_BASE_URL."}

    return {
        "status": "Not Configured",
        "provider": "Grounded Extractive RAG (Local)",
        "detail": "No external LLM API key set in backend/.env. Local extractive RAG is active (no keys needed, zero hard-coded answers).",
    }


@router.get("/diagnostics")
async def run_backend_diagnostics():
    """Real operational checks — never reports untested components as Working."""
    libs = check_library_availability()
    db_info = db_health()
    ai_info = await test_ai_connection()

    # Check actual PDF extraction on KLH_Document.pdf
    pdf_path = Path(__file__).parent / "data" / "KLH_Document.pdf"
    pdf_extract_status = "Failed"
    pdf_extract_detail = "KLH_Document.pdf missing."
    if pdf_path.exists() and libs.get("fitz"):
        try:
            import pymupdf as fitz

            d = fitz.open(str(pdf_path))
            sample = (d[0].get_text("text") or "").strip()
            pages = len(d)
            d.close()
            if pages == 28 and len(sample) > 50:
                pdf_extract_status = "Working"
                pdf_extract_detail = f"PyMuPDF verified {pages} pages extracted cleanly."
            else:
                pdf_extract_detail = f"Unexpected page count ({pages}) or empty text."
        except Exception as exc:
            pdf_extract_detail = str(exc)

    # Check real PDF compression round-trip in memory/temp
    comp_status = "Failed"
    comp_detail = "PyMuPDF unavailable."
    if pdf_path.exists() and libs.get("fitz"):
        try:
            import pymupdf as fitz

            src = fitz.open(str(pdf_path))
            out_bytes = src.tobytes(deflate=True, garbage=3, clean=True)
            ver = fitz.open(stream=out_bytes, filetype="pdf")
            ok_pages = len(ver) == len(src)
            ver.close()
            src.close()
            if ok_pages and len(out_bytes) > 0:
                comp_status = "Working"
                comp_detail = f"PyMuPDF optimization verified ({len(out_bytes)//1024} KB round-trip, page count preserved)."
        except Exception as exc:
            comp_detail = str(exc)

    # Check upload dir writable
    upload_ok = False
    try:
        probe = UPLOADS_DIR / ".healthcheck"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink(missing_ok=True)
        upload_ok = True
    except Exception:
        pass

    ocr_status = "Working" if libs.get("tesseract_binary") else "Unsupported"
    ocr_detail = (
        f"Tesseract detected at {libs['tesseract_binary']}"
        if libs.get("tesseract_binary")
        else "Tesseract OCR binary not installed on host — image/scanned PDF text extraction is unavailable until installed."
    )

    from main import rag

    rstats = rag.stats()
    return {
        "backend": {"status": "Working", "detail": "FastAPI responding cleanly."},
        "ai_api": ai_info,
        "rag_index": {
            "status": "Working" if rstats["chunks"] > 100 else "Failed",
            "detail": f"{rstats['pages']} pages, {rstats['chunks']} chunks ({rstats['table_chunks']} table chunks), vocab {rstats['vocab_size']}.",
        },
        "database": {
            "status": db_info["status"],
            "detail": f"SQLite ({db_info.get('path')}) — {db_info.get('counts', {})}" if db_info["status"] == "Working" else db_info.get("error", "Error"),
        },
        "pdf_extraction": {"status": pdf_extract_status, "detail": pdf_extract_detail},
        "document_upload": {
            "status": "Working" if (upload_ok and libs.get("docx") and libs.get("pptx") and libs.get("openpyxl")) else "Failed",
            "detail": f"Writable storage={upload_ok}, DOCX={libs.get('docx')}, PPTX={libs.get('pptx')}, XLSX={libs.get('openpyxl')}, PDF={libs.get('fitz')}.",
        },
        "pdf_compression": {"status": comp_status, "detail": comp_detail},
        "ocr": {"status": ocr_status, "detail": ocr_detail},
    }
