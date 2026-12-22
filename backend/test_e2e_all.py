import io
import zipfile
from fastapi.testclient import TestClient
from main import app

c = TestClient(app)

# 1. All 3 courses + eval
for cid in ["sdp21-maths-reasoning", "sdp41-sql-coach", "sdp49-public-speaking"]:
    ev = c.get(f"/api/tutor/courses/{cid}/eval").json()
    assert ev["hit_rate_at_5"] >= 0.8
print("[1. All 3 Course Packs + Eval] PASSED")

# 2. Handwritten mistake detector (steps)
hw = c.post(
    "/api/tutor/vision/check-handwriting",
    data={"course_id": "sdp21-maths-reasoning", "question": "3x + 7 = 22", "steps_text": "3x + 7 = 22\n3x = 15\nx = 6"},
).json()
assert hw["result"]["first_incorrect_step"] == 3 and hw["result"]["score"] < 10
print("[2. Handwritten Mistake Detector] PASSED")

# 3. Study Kit ZIP with narration WAV
sk = c.get("/api/tutor/study-kit/sdp21-maths-reasoning")
assert sk.status_code == 200
with zipfile.ZipFile(io.BytesIO(sk.content)) as zf:
    names = zf.namelist()
    assert any(n.endswith(".pptx") for n in names)
    assert any(n.endswith("_narration.wav") for n in names)
print("[3. Study Kit ZIP + WAV Narration] PASSED")

# 4. Podcast audio WAV
pa = c.get("/api/tutor/podcast/audio?course_id=sdp49-public-speaking")
assert pa.status_code == 200 and pa.content[:4] == b"RIFF"
print("[4. Downloadable Podcast WAV] PASSED")

# 5. Faculty publish for all 3 courses
fac = c.post("/api/tutor/auth/login", json={"email": "faculty@klh.edu.in", "password": "faculty123"}).json()
for cid in ["sdp21-maths-reasoning", "sdp41-sql-coach", "sdp49-public-speaking"]:
    deck = c.post("/api/tutor/teach", json={"course_id": cid, "topic": "Introduction"}).json()["result"]
    pub = c.post("/api/tutor/faculty/publish", headers={"Authorization": f"Bearer {fac['access_token']}"}, json={"lesson_id": deck["lesson_id"], "course_id": cid, "deck": deck})
    assert pub.status_code == 200
pubs = c.get("/api/tutor/faculty/published").json()
assert len(pubs) >= 3
print(f"[5. Faculty Publish 3 Sample Lessons] PASSED ({len(pubs)} published)")

# 6. Surprise course ingestion without code changes
adm = c.post("/api/tutor/auth/login", json={"email": "admin@klh.edu.in", "password": "admin123"}).json()
zbuf = io.BytesIO()
with zipfile.ZipFile(zbuf, "w") as zf:
    zf.writestr("course.yaml", "id: sdp99-surprise-demo\ntitle: Surprise Ethics Course\nsdp_no: 99\ntopics: [AI Ethics]\n")
    zf.writestr("sources/ethics.md", "## Page 1: AI Ethics\nAI systems must be fair, transparent, and accountable to users.\n")
up = c.post("/api/tutor/courses/upload-pack", headers={"Authorization": f"Bearer {adm['access_token']}"}, files={"file": ("surprise.zip", zbuf.getvalue(), "application/zip")})
assert up.status_code == 200 and up.json()["course_id"] == "sdp99-surprise-demo"
sqa = c.post("/api/tutor/qa", json={"course_id": "sdp99-surprise-demo", "question": "What must AI systems be?"}).json()
assert sqa["result"]["in_scope"]
print("[6. Surprise Course Ingestion (Zero Code Changes)] PASSED")

# 7. Problem 1 KLH RAG 10/10
tq = c.post("/api/test-queries/run").json()
assert tq["passed"] == 10 and tq["oos_passed"] == 2
print("[7. Problem 1 KLH RAG 10/10] PASSED")
