from pathlib import Path
from fastapi.testclient import TestClient
from main import app

c = TestClient(app)
ws = {"X-Workspace-Id": "audit_ws"}

r = c.get("/api/health")
assert r.status_code == 200
print("health:", r.status_code)

r = c.get("/api/diagnostics")
assert r.status_code == 200
for k, v in r.json().items():
    print(f"  diag.{k}: {v['status']} | {v['detail'][:80]}")

r = c.post("/api/settings/test-ai")
assert r.status_code == 200
print("test-ai:", r.json()["status"], "-", r.json()["provider"])

pdf_bytes = Path("data/KLH_Document.pdf").read_bytes()
r = c.post("/api/studio/upload", headers=ws, files=[("files", ("sample.pdf", pdf_bytes, "application/pdf"))])
assert r.status_code == 200 and r.json()["uploaded"][0]["status"] == "ready"
doc_id = r.json()["uploaded"][0]["id"]
print("studio/upload: OK", doc_id)

r = c.post("/api/studio/summarize", headers=ws, json={"doc_id": doc_id, "mode": "bullet", "language": "en"})
assert r.status_code == 200
print("studio/summarize:", r.json()["original_words"], "->", r.json()["summary_words"], "words")

r = c.post("/api/studio/notes", headers=ws, json={"doc_id": doc_id, "level": "advanced"})
assert r.status_code == 200
print("studio/notes:", len(r.json()["practice_answers"]), "practice answers")

r = c.post(f"/api/studio/highlights/{doc_id}", headers=ws)
assert r.status_code == 200
print("studio/highlights:", len(r.json()["highlights"]), "items")

r = c.post(f"/api/studio/highlights/{doc_id}/annotated-pdf", headers=ws)
assert r.status_code == 200 and r.content[:5] == b"%PDF-"
print("studio/annotated-pdf:", len(r.content) // 1024, "KB")

r = c.post("/api/studio/chat", headers=ws, json={"doc_ids": [doc_id], "query": "What is the minimum attendance?"})
assert r.status_code == 200 and r.json()["citations"]
print("studio/chat:", len(r.json()["citations"]), "citations")

r = c.post("/api/studio/compress", headers=ws, json={"doc_id": doc_id, "level": "standard"})
assert r.status_code == 200
cr = r.json()
print(f"studio/compress: {cr['original_bytes']} -> {cr['compressed_bytes']} ({cr['reduction_pct']}%) effective={cr['effective']}")

r = c.post("/api/studio/exam-prep", headers=ws, json={"doc_id": doc_id, "mode": "exam45", "count": 6})
assert r.status_code == 200 and len(r.json()["exam_45_marks"]) == 3
print("studio/exam-prep (45m): OK")

r = c.post("/api/studio/export", headers=ws, json={"title": "Audit Export", "content": "Hello KANORA", "format": "docx"})
assert r.status_code == 200 and len(r.content) > 1000
print("studio/export (docx):", len(r.content), "B")

r = c.post("/api/bookmarks", headers=ws, json={"kind": "regulation_page", "title": "Grading", "page_number": 16})
bid = r.json()["id"]
assert any(b["id"] == bid for b in c.get("/api/bookmarks", headers=ws).json())
c.delete(f"/api/bookmarks/{bid}", headers=ws)
print("bookmarks CRUD: OK")

# Clean up test workspace files
c.delete("/api/studio/documents", headers=ws)
print("studio cleanup: OK")

r = c.post("/api/test-queries/run")
assert r.status_code == 200
tq = r.json()
print(f"official 10-query API: {tq['passed']}/{tq['total']} | OOS: {tq['oos_passed']}/{tq['oos_total']}")
assert tq["passed"] == 10 and tq["oos_passed"] == 2
print("ALL FASTAPI INTEGRATION TESTS PASSED!")
