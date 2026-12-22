# KANORA — Your Intelligent Academic Companion

A creative, responsive, source-grounded Academic AI portal built for **GENesis AI 1.0 Hackathon (Problem 1: Academic Rules Assistant)** using **KLH_Document.pdf** (*KL Deemed to be University, Y25 B.Tech. Artificial Intelligence and Data Science Academic Regulations*, pages 2–29).

## Highlights

- **Warm Editorial Design**: Cream (`#F7F1E3`), vibrant orange (`#FF6330`), lavender (`#9875C9`), yellow (`#FFD34D`), soft green (`#67B98B`), charcoal borders (`#202020`), original SVG character/module illustrations, React + Tailwind CSS + Framer Motion.
- **Desktop & Mobile Responsive**: Full-width desktop workspace with collapsible left navigation sidebar + right-side Source Evidence & PDF Preview panel (optimized for 1366px, 1440px, 1920px), plus a single-column mobile experience with bottom navigation (`Home`, `Chat`, `Voice`, `Tools`, `History`) and mobile PDF viewer sheet.
- **Zero-Hallucination Hybrid RAG**: Table-aware chunking + BM25 + TF-IDF Cosine Vector Retrieval with Reciprocal Rank Fusion (RRF), clickable exact PDF citations, and strict out-of-scope rejection.
- **All 12 Functional Modules**:
  1. AI Academic Assistant (RAG Chat)
  2. Live Voice Space (Web Speech STT/TTS, animated `KanoraOrb`, EN/TE/HI, Interrupt/Stop/Mute/Replay, text fallback)
  3. Attendance Calculator (LTPS credit-weighted)
  4. Exam Eligibility Checker
  5. SGPA & CGPA Calculator (KLEF 10-point scale + Award of Class + Medal check)
  6. Interactive PDF Knowledge Explorer (browse, search, table view, upload additional PDFs)
  7. Virtual Campus Companion (Mentor-Mentee, DACB/CACB/ACB, SIL, authorities)
  8. Multilingual Conversations (English, Telugu తెలుగు, Hindi हिन्दी)
  9. AI Decision Flowcharts
  10. Academic Letter Generator
  11. Academic Credit Planner
  12. Evidence Verification & Command Center (live runner for all 10 official faculty test queries + chunk inspector)

## Quick Start

### 1. Backend (FastAPI + Hybrid RAG)

```bash
cd backend
pip install -r requirements.txt
python generate_pdf.py      # Builds data/KLH_Document.pdf & merged corpus
python test_queries.py      # Verifies 10/10 faculty queries + 3/3 out-of-scope checks
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### Optional: Connect a Generative LLM (Zero Hard-Coded Answers)

Copy `backend/.env.example` to `backend/.env` and set **one** of:
- `GEMINI_API_KEY=...` (recommended)
- `OPENAI_API_KEY=...`
- `GROQ_API_KEY=...`
- Or run **Ollama** locally (`OLLAMA_BASE_URL=http://localhost:11434`)

When no external API key is configured, KANORA automatically uses its **Grounded Extractive RAG Synthesizer**, which composes answers strictly from retrieved PDF passages and table rows (never hard-coded answers).

### 2. Frontend (React + Vite + Tailwind + Framer Motion)

```bash
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:5173** in your browser. Vite proxies `/api/*` directly to FastAPI on port `8000`.

## Deliverables Included
- Live working web portal (`frontend/` + `backend/`)
- Complete source code & setup instructions (`README.md`)
- One-page architecture note (`RAG_DESIGN_NOTE.md`)
- Generated official corpus PDF (`backend/data/KLH_Document.pdf`)
