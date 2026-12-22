import io
from fastapi.testclient import TestClient
from pptx import Presentation
from main import app

c = TestClient(app)

# 1. List 3 data-driven courses
r = c.get("/api/tutor/courses")
assert r.status_code == 200
courses = r.json()["courses"]
ids = {x["id"] for x in courses}
assert {"sdp21-maths-reasoning", "sdp41-sql-coach", "sdp49-public-speaking"} <= ids
print(f"[Courses Loaded] PASS ({len(courses)} packs: {sorted(ids)})")

# 2. Evaluate Hit Rate@5 & MRR for all 3 courses
for cid in ["sdp21-maths-reasoning", "sdp41-sql-coach", "sdp49-public-speaking"]:
    ev = c.get(f"/api/tutor/courses/{cid}/eval").json()
    print(f"[Eval {cid}] Hit@5={ev['hits_at_5']}/{ev['total']} ({ev['hit_rate_at_5']}) | MRR={ev['mrr']}")
    assert ev["hit_rate_at_5"] >= 0.8

# 3. Grounded Course Q&A + Out-of-Course Refusal
qa_ok = c.post("/api/tutor/qa", json={"course_id": "sdp41-sql-coach", "question": "What is Second Normal Form 2NF?"}).json()
assert qa_ok["result"]["in_scope"] and qa_ok["sources"]
print(f"[Course Q&A Grounded] PASS -> {qa_ok['sources'][0]['file']} p.{qa_ok['sources'][0]['page']}")

qa_oos = c.post("/api/tutor/qa", json={"course_id": "sdp41-sql-coach", "question": "What is the recipe for chocolate cake?"}).json()
assert not qa_oos["result"]["in_scope"] and "Not found in this course's sources" in qa_oos["result"]["answer"]
print("[Course Q&A Refusal] PASS")

# 4. Teach Mode -> 7-slide JSON + real .pptx download & validation
teach = c.post("/api/tutor/teach", json={"course_id": "sdp21-maths-reasoning", "topic": "Quadratic Equations", "level": "beginner", "duration_min": 5}).json()
deck = teach["result"]
assert 6 <= len(deck["slides"]) <= 8
pptx_resp = c.get(deck["pptx_url"])
assert pptx_resp.status_code == 200
prs = Presentation(io.BytesIO(pptx_resp.content))
assert len(prs.slides) == len(deck["slides"])
print(f"[Teach Mode + .pptx] PASS ({len(prs.slides)} slides, {len(pptx_resp.content)//1024} KB, {deck['generation_time_ms']} ms)")

# 5. JWT Role Enforcement (401, 403, 200)
assert c.get("/api/tutor/admin/traces").status_code == 401
stu = c.post("/api/tutor/auth/login", json={"email": "student@klh.edu.in", "password": "student123"}).json()
fac = c.post("/api/tutor/auth/login", json={"email": "faculty@klh.edu.in", "password": "faculty123"}).json()
adm = c.post("/api/tutor/auth/login", json={"email": "admin@klh.edu.in", "password": "admin123"}).json()

assert c.get("/api/tutor/faculty/analytics", headers={"Authorization": f"Bearer {stu['access_token']}"}).status_code == 403
assert c.get("/api/tutor/faculty/analytics", headers={"Authorization": f"Bearer {fac['access_token']}"}).status_code == 200
assert c.get("/api/tutor/admin/traces", headers={"Authorization": f"Bearer {fac['access_token']}"}).status_code == 403
assert c.get("/api/tutor/admin/traces", headers={"Authorization": f"Bearer {adm['access_token']}"}).status_code == 200
print("[JWT Auth 401/403/200] PASS")

print("\nALL KLH-AI TUTOR (PROBLEM 4) TESTS PASSED!")
