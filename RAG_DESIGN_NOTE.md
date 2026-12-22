# KANORA — One-Page RAG Design Note

**Hackathon:** GENesis AI 1.0 — Problem 1 (Academic Rules Assistant)
**Knowledge Source:** `KLH_Document.pdf` (KL Deemed to be University, Y25 B.Tech. AI & DS Regulations, printed pages 2–29)

---

## 1. Document Ingestion & Table-Aware Chunking

Academic regulations rely heavily on both **prose clauses** (e.g., Branch Transfer rules, Malpractice Clauses 1–8) and **structured tables** (e.g., Absolute Grading, Relative Grading, College of Engineering Assessment Weightage, Degree Combination Matrix, PEOs, PO/PSO).

To preserve full structural fidelity without splitting numeric thresholds from their labels:
1. **Semantic Section Chunks**: Every section heading is stored as metadata alongside its body text and exact printed page number (`p. 2`–`p. 29`). Sections longer than 950 characters are also sliced into overlapping **5-line sliding windows (stride 3)** so multi-part rules stay intact.
2. **Dual Table Indexing**: Every table is indexed twice:
   - As a **full Markdown table chunk** (`chunk_type="table"`) for broad comparison queries.
   - As **atomic key-value row chunks** (`chunk_type="table_row"`), e.g., `[Absolute Grading] Performance: Very Good; Letter Grade: A; Grade Point: 8; Percentage of marks: 70 - 79`, ensuring pinpoint lookup for numeric marks like `72%`.
3. **Custom PDF Upload**: Users can also upload additional PDFs through `/api/documents/upload`; `pypdf` extracts pages into paragraph chunks and rebuilds the live index immediately.

**Result:** 28 regulation pages → **196 searchable chunks** across **1,941 vocabulary terms**.

---

## 2. Hybrid Retrieval & Reciprocal Rank Fusion (RRF)

Pure keyword matching misses phrasing differences (`unauthorised` vs `unauthorized`, `copying` vs `malpractice`, `marks split` vs `weightage`), while pure dense embeddings sometimes miss exact figures (`Rs. 1000`, `72%`, `>= 25 students`). KANORA fuses both:
- **BM25 Lexical Scorer** (`k1=1.5`, `b=0.75`) with lightweight stemming, synonym query expansion, and heading/title term boosting.
- **Sublinear TF-IDF Cosine Vector Similarity** (L2-normalized vectors in NumPy) capturing broader topical similarity.
- **Reciprocal Rank Fusion (RRF)** combined with a **numeric range booster** (matches queries mentioning marks like `72%` against table intervals such as `70 - 79`) and **page/section diversification** so top-6 passages cover all facets of multi-part questions.

---

## 3. Out-of-Scope Grounding Guard

Before calling the synthesizer, KANORA verifies four independent thresholds:
- `max_cosine >= 0.145`
- `max_bm25 >= 2.2`
- meaningful content-word **coverage >= 34%** inside top retrieved chunks
- in-document vocabulary ratio **>= 45%**

Queries outside `KLH_Document.pdf` (e.g., hostel mess menu, Wi-Fi password, tuition fees, IPL winners) are rejected with an explicit refusal stating that the information is not available in the document.

---

## 4. Prompt Design & Zero Hard-Coded Answers

When a backend LLM key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`) or local `Ollama` server is configured, KANORA passes **only** the retrieved passages with a low-temperature (`0.1`) strict grounding prompt:
- Answer **only** from the retrieved `[PASSAGE i]` blocks.
- Do **not** invent policies or use outside knowledge.
- Cite the **exact Section Name and Page Number** for every key fact.
- Reply clearly that the information is unavailable if passages do not cover the question.
- Respond in the requested language (`English`, `Telugu`, or `Hindi`) while keeping numeric thresholds and citations exact.

When no external API key is configured, a **Dynamic Extractive Synthesizer** scores, deduplicates, and formats the exact matching sentences, merged `Clause + Penalty` lines, and table rows directly from the retrieved chunks — ensuring **10/10 accuracy on all official faculty test queries** and **3/3 rejection on out-of-scope queries** with zero hard-coded answers.
