"""
KANORA SQLite Persistence Layer
Stores workspace-isolated Smart Document Studio files, studio chat history,
official regulations chat history, and bookmarks.
"""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

DATA_DIR = Path(__file__).parent / "data"
DB_PATH = DATA_DIR / "kanora.db"


def get_conn() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS studio_documents (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                page_count INTEGER DEFAULT 0,
                word_count INTEGER DEFAULT 0,
                status TEXT NOT NULL,
                error_message TEXT DEFAULT '',
                ocr_used INTEGER DEFAULT 0,
                stored_path TEXT NOT NULL,
                extracted_json TEXT NOT NULL,
                created_at REAL NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_studio_docs_ws ON studio_documents(workspace_id);

            CREATE TABLE IF NOT EXISTS studio_chats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL,
                doc_ids_json TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                citations_json TEXT DEFAULT '[]',
                created_at REAL NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_studio_chats_ws ON studio_chats(workspace_id);

            CREATE TABLE IF NOT EXISTS official_sessions (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                title TEXT NOT NULL,
                messages_json TEXT NOT NULL,
                updated_at REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS bookmarks (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                kind TEXT NOT NULL,
                title TEXT NOT NULL,
                subtitle TEXT DEFAULT '',
                page_number INTEGER,
                payload_json TEXT DEFAULT '{}',
                created_at REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS compression_history (
                id TEXT PRIMARY KEY,
                workspace_id TEXT NOT NULL,
                source_doc_id TEXT,
                filename TEXT NOT NULL,
                level TEXT NOT NULL,
                original_bytes INTEGER NOT NULL,
                compressed_bytes INTEGER NOT NULL,
                reduction_pct REAL NOT NULL,
                pages_before INTEGER NOT NULL,
                pages_after INTEGER NOT NULL,
                effective INTEGER NOT NULL,
                output_path TEXT NOT NULL,
                created_at REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS classroom_progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace_id TEXT NOT NULL,
                pack TEXT NOT NULL,
                item_id TEXT NOT NULL,
                title TEXT NOT NULL,
                score REAL NOT NULL,
                passed INTEGER NOT NULL,
                summary_json TEXT DEFAULT '{}',
                created_at REAL NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_classroom_ws ON classroom_progress(workspace_id, pack);
            """
        )


def db_health() -> Dict[str, Any]:
    try:
        init_db()
        with get_conn() as conn:
            docs = conn.execute("SELECT COUNT(*) FROM studio_documents").fetchone()[0]
            chats = conn.execute("SELECT COUNT(*) FROM studio_chats").fetchone()[0]
            sessions = conn.execute("SELECT COUNT(*) FROM official_sessions").fetchone()[0]
            bookmarks = conn.execute("SELECT COUNT(*) FROM bookmarks").fetchone()[0]
            compressions = conn.execute("SELECT COUNT(*) FROM compression_history").fetchone()[0]
        return {
            "status": "Working",
            "path": str(DB_PATH.name),
            "size_bytes": DB_PATH.stat().st_size if DB_PATH.exists() else 0,
            "counts": {
                "studio_documents": docs,
                "studio_chats": chats,
                "official_sessions": sessions,
                "bookmarks": bookmarks,
                "compressions": compressions,
            },
        }
    except Exception as exc:
        return {"status": "Failed", "error": str(exc)}
