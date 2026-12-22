# KANORA — Technical Audit & Test Report

**Date:** 2026-12-22
**Application:** KANORA — Your Intelligent Academic Companion (`v2.0.0`)
**Frontend:** `http://127.0.0.1:5173` (React + Vite + Tailwind CSS + Framer Motion)
**Backend:** `http://127.0.0.1:8000` (FastAPI + PyMuPDF + SQLite + Hybrid RAG)

All results below come from actual executions of `backend/test_audit.py`, `backend/test_api.py`, `backend/test_queries.py`, `npm run build`, and live browser inspection across Desktop (`1440×900`), Tablet (`768×1024`), Mobile (`390×844`), and Small Mobile (`360×740`).

---

## 1. End-to-End Test Matrix

| Feature Tested | Expected Result | Actual Observed Result | Status |
|---|---|---|---|
| **Official RAG: 10 Faculty Test Queries** | Grounded answers from `KLH_Document.pdf` only, exact page & section citations | **10 / 10 PASS** in **487 ms** (`HTTP 200`); Q4 returns Grade A / GP 8 (70–79%) + relative grading ≥ 25 students; clicking `p.16` opens page 16 tables | **PASS** |
| **Official RAG: Out-of-Scope Rejection** | Refuse questions not covered by `KLH_Document.pdf` | **2 / 2 PASS** live UI (`hostel mess/Wi-Fi`, `IPL 2026`), **3 / 3 PASS** CLI (`tuition/bus fee`) | **PASS** |
| **Official PDF Extraction & Page Alignment** | Exact 1:1 match between PDF pages and printed pages 2–29 | Regenerated `KLH_Document.pdf` after tightening table padding: **28 pages**, 10,857 words (down from 30 overflow pages) | **PASS** |
| **Studio: Universal File Upload** | Real parsing of PDF, DOCX, PPTX, XLSX, CSV, TXT; reject fake/corrupt/unsupported files | PDF (28p), DOCX, PPTX (1 slide), XLSX, CSV, TXT parsed cleanly; renamed fake PDF rejected via magic-byte validation | **PASS** |
| **Studio: Prompt-Injection Guard** | Neutralize embedded instructions in untrusted uploads | Detected & redacted 2 prompt-injection phrases in test TXT upload | **PASS** |
| **Studio: AI Summarizer** | Short/medium/detailed/custom/bullet/chapter/page/simple/exam + real word counts | `10857 -> 119 words` (short) and `10857 -> 256 words` (bullet) verified via API | **PASS** |
| **Studio: Smart Notes Generator** | Concepts, formulas, comparison table, flowchart, 2/5/10/15-mark practice answers | Verified `4` practice answers + formula/revision outputs across Beginner/Intermediate/Advanced | **PASS** |
| **Studio: Topic Highlighter & Annotated PDF** | 5-color highlights + downloadable PDF with real PyMuPDF highlight annotations | Generated **24 highlights** & valid **82 KB** annotated PDF (`%PDF-` verified) | **PASS** |
| **Studio: Isolated Multi-Doc RAG Chat** | Answers strictly from selected uploaded docs, never mixed with KLH regulations | Multi-doc query across `nn.docx` + `dl.pptx` returned **6 citations** citing `dl.pptx (Slide 1)` | **PASS** |
| **Studio: Real PDF Compressor** | Real PyMuPDF optimization, accurate bytes/%, page-count preserved, no faked savings | Vector PDF: `66787 B -> 52608 B (21.23%, effective=True, 28->28 pages)`. Heavy image PDF (strong): `4219 KB -> 292 KB (93.06%)` | **PASS** |
| **Studio: Exam Prep & 45-Mark Mode** | MCQs, flashcards, short/long/scenario, 3×15-mark exam mode | Verified 3 × 15-mark questions summing to **45 marks** | **PASS** |
| **Studio: Export Center** | Real PDF, DOCX, MD, TXT downloads | All 4 formats verified (`DOCX` = `35344 B` via HTTP TestClient) | **PASS** |
| **SQLite Persistence & Bookmarks** | Real DB storing Studio docs, chats, official sessions, bookmarks | `kanora.db` verified `Working`; Bookmarks CRUD (`POST/GET/DELETE`) passed | **PASS** |
| **Academic Tools** | Accurate math grounded in KLH regulations | Attendance Calc verified live (`82.42%` Condonation Required, `0/5` bonus, `17` needed for 85%); GPA, Eligibility, Credits, Flowcharts, Letters wired to FastAPI | **PASS** |
| **Voice Space (STT/TTS/Mic)** | Real mic permission check, device detection, async voice loading, pause/resume/stop/interrupt/mute/replay | Verified live: `STT: Supported`, `TTS (EN): en-US`, `3 audio input device(s)` detected with permission granted, all 6 playback controls render with 0 console errors | **PASS** |
| **Settings & System Diagnostics** | Live tests only; never falsely mark untested or missing features as `Working` | Initial state shows `Untested`; live run accurately marks `AI API: Not Configured`, `OCR: Unsupported`, and others `Working` | **PASS** |
| **Production Frontend Build** | Zero bundler/JSX/CSS errors | `vite build` succeeded cleanly (`dist/assets/index-BMzeydLM.js 468.57 kB`) | **PASS** |
| **Multi-Viewport Responsiveness** | Zero horizontal overflow across Desktop, Tablet & Mobile | `1440×900` (`1440px`), `768×1024` (`761.6px` Home / `768px` Studio), `390×844` (`384px`), `360×740` (`353.6px`), zero console errors, all 8 Studio tabs wrap cleanly | **PASS** |

---

## 2. Problems Found & Fixed During Audit

1. **RAG Timeout / >110s Audit Stall:** `rag_engine.py` was probing unreachable local Ollama on every query sequentially. Fixed by gating Ollama behind `ENABLE_OLLAMA=true` with 60s caching — audit time dropped from **>110s to 487 ms**.
2. **KLH_Document.pdf Page Overflow (30 → 28 pages):** ReportLab table padding caused 2 dense pages to spill over. Tightened typography/padding in `generate_pdf.py` so PDF page count is **exactly 28 pages**, aligned 1:1 with printed pages 2–29.
3. **Scroll Position Not Reset on Navigation:** Switching from a scrolled Home dashboard to Chat/Voice left `window.scrollY > 0`. Fixed with `window.scrollTo({ top: 0 })` on route change.
4. **Chat Welcome Banner Clipping:** `scrollIntoView` fired even on empty chats. Guarded to run only when `messages.length > 0 || loading`.
5. **Desktop Tools Pill Bar Horizontal Overflow:** Changed `ToolsPage.jsx` pill bar to `md:flex-wrap` so all 10 tools display cleanly with no horizontal scrollbar.
6. **PyMuPDF Deprecation Warning:** Switched `import fitz` → `import pymupdf as fitz` in `studio_engine.py` and `studio_routes.py`.
7. **Sidebar Label Truncation (`"Document Stu..."`):** Renamed sidebar item to `"Doc Studio"` next to the `"New"` badge.
8. **TTS Diagnostics Honesty:** Added a 350ms async voice-load wait and marked `Speech Synthesis (TTS)` as `Not Configured` instead of `Working` if the browser exposes 0 OS voices.

---

## 3. Honest Remaining Limitations

1. **External Generative LLM Key Not Configured:** No `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY` is currently set in `backend/.env`. KANORA runs honestly on its **Grounded Extractive RAG (Local)** engine (fast, zero cost, zero hard-coded answers). Adding a key to `backend/.env` (see `backend/.env.example`) immediately enables generative answers and fluent Telugu/Hindi prose translation.
2. **Tesseract OCR Binary Not Installed:** Python `pytesseract` is installed, but the host OS does not have `tesseract.exe` installed (`C:\Program Files\Tesseract-OCR\tesseract.exe` absent). PNG/JPG and scanned image-only PDFs honestly report OCR unavailable until Tesseract is installed on the machine.
3. **Legacy Binary Office Formats (`.doc`, `.ppt`, `.xls`):** Modern `.docx`, `.pptx`, `.xlsx`, and `.csv` are fully parsed natively. Legacy binary `.doc`/`.ppt`/`.xls` return a clear message requesting conversion to `.docx`/`.pptx`/`.xlsx`/`.pdf` (no LibreOffice installed).

---

## 4. Problem 4 (KLH-AI Tutor — Team 21) Requirement-by-Requirement Audit Checklist

| Requirement | Status | Verified Evidence / Honest Notes |
|---|---|---|
| **3 Course Packs (`sdp21`, `sdp41`, `sdp49`)** | **TESTED** | Each has `course.yaml`, **3 self-written CC-BY-4.0 sources**, **30 pages** total, and `eval/questions.jsonl` (10 questions each). |
| **Data-Driven Course Loader & Surprise Course** | **TESTED** | `POST /api/tutor/courses/upload-pack` ingests `.zip` (`course.yaml` + `sources/`) without code changes. |
| **Isolated Per-Course RAG + Eval (`Hit Rate@5`, `MRR`)** | **TESTED** | `GET /api/tutor/courses/{id}/eval` verified **Hit@5 = 10/10 (1.0), MRR = 1.0** on all 3 courses; off-course refused. |
| **Module 1: Teach Mode (6–8 Slides + KLH `.pptx`)** | **TESTED** | `POST /api/tutor/teach` generates 7-slide JSON + downloadable 16:9 KLH maroon/navy `.pptx` (`48 KB`, `59 ms`), opened with `python-pptx`. |
| **Live AI Professor Player + Raise Hand + Captions** | **IMPLEMENTED** | `LiveProfessor.jsx` implements play/pause/prev/next/speed (`0.75x–1.5x`), bullet highlight, captions, Raise Hand + Resume, and Web Speech TTS. |
| **Interactive AI Whiteboard** | **IMPLEMENTED** | `AIWhiteboard.jsx` supports pen, eraser, colors, clear, PNG download, and step-by-step math reveal. |
| **Handwritten Mistake Detector & Camera Maths** | **IMPLEMENTED** | `POST /api/tutor/vision/check-handwriting` verifies steps with AST/SymPy-style solver; Tesseract OCR runs on Railway (`/usr/bin/tesseract`) and requests manual step review if OCR is absent locally. |
| **Interactive Maths Lab (2D/3D-style sliders)** | **IMPLEMENTED** | `AdvancedClassroomHub.jsx` provides live SVG parabola `f(x)=ax^2+bx+c`, derivative slope `f'(x)`, and vertex calculation. |
| **SQL Playground (`SDP 41`)** | **TESTED** | Isolated in-memory SQLite sandbox, schema explorer, 6 challenges, mutation blocking (`DROP TABLE` blocked). |
| **Public Speaking Coach (`SDP 49`)** | **TESTED** | Real WPM, filler words, vocabulary variety, structure score, and spoken feedback. |
| **Adaptive Quiz, Spoken Viva & Student Progress** | **IMPLEMENTED** | `POST /api/tutor/quiz`, `POST /api/tutor/viva/score`, `GET /api/tutor/progress/{course_id}` backed by SQLite. |
| **AI Study Podcast** | **IMPLEMENTED** | `POST /api/tutor/podcast` generates 2-speaker dialogue with citations + Web Speech playback. |
| **One-Click Study Kit (`.zip`)** | **IMPLEMENTED** | `GET /api/tutor/study-kit/{course_id}` bundles `.pptx`, PDF notes, Markdown summary, and deck JSON. |
| **Group Study Room (WebSocket)** | **IMPLEMENTED** | `WS /api/tutor/ws/room/{room_code}` real-time room messaging. |
| **JWT Auth (15m/7d) & Role Enforcement** | **TESTED** | `401` (no token), `403` (student on faculty/admin), `200` (faculty/admin) verified in `test_tutor.py`. |
| **Lecture MP4 Video Export** | **UNSUPPORTED ON HOST** | `GET /api/tutor/video/{id}` returns honest `501` when `ffmpeg` is not installed (never fakes `.mp4`). |
| **Genuine Offline Ollama + Piper TTS** | **LOCAL PROFILE** | `docker-compose.yml` provides `--profile offline` with Ollama; cloud Railway container cannot run local GPU/CPU LLMs without a local host. |
