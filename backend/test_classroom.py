from fastapi.testclient import TestClient
from main import app

c = TestClient(app)
ws = {"X-Workspace-Id": "classroom_test_ws"}

# 1. Overview
ov = c.get("/api/classroom/overview", headers=ws)
assert ov.status_code == 200 and ov.json()["team_number"] == 21
print("Overview: PASS (Team 21,", len(ov.json()["packs"]), "packs)")

# 2. SDP 21 — Math Reasoning Tutor
for prob, ans in [
    ("3x + 7 = 22", "5"),
    ("x^2 - 5x + 6 = 0", "x = 2 or x = 3"),
    ("sqrt(144) + (8 - 3)^2 * 2", "62"),
    ("d/dx (4x^2 + 3x - 9)", "8x + 3"),
    ("integrate (6x^2 + 4x + 5) dx", ""),
]:
    r = c.post("/api/classroom/math/solve", headers=ws, json={"problem": prob, "student_answer": ans})
    assert r.status_code == 200, r.text
    d = r.json()
    if ans:
        assert d["check"]["correct"], f"Failed check for {prob}: {d}"
    print(f"SDP 21 [{prob}] => {d['final_answer']} (steps={len(d['steps'])})")

# 3. SDP 41 — SQL Query Coach (schema + safety + pass check)
setup = c.get("/api/classroom/sql/setup", headers=ws).json()
assert len(setup["schema"]) == 4 and len(setup["challenges"]) == 6
bad = c.post("/api/classroom/sql/run", headers=ws, json={"query": "DROP TABLE students;"}).json()
assert not bad["ok"]
print("SDP 41 mutation blocked: PASS")

good = c.post(
    "/api/classroom/sql/run",
    headers=ws,
    json={"query": "SELECT name, attendance FROM students WHERE attendance >= 85 ORDER BY attendance DESC;", "challenge_id": "sql1"},
).json()
assert good["ok"] and good["passed"] is True
print(f"SDP 41 sql1 PASS ({good['row_count']} rows)")

join_q = c.post(
    "/api/classroom/sql/run",
    headers=ws,
    json={"query": "SELECT d.dept_name, ROUND(AVG(s.cgpa), 2) AS avg_cgpa FROM departments d JOIN students s ON d.dept_id = s.dept_id GROUP BY d.dept_name;", "challenge_id": "sql3"},
).json()
assert join_q["ok"] and join_q["passed"] is True
print(f"SDP 41 sql3 JOIN+GROUP BY PASS ({join_q['row_count']} rows)")

# 4. SDP 49 — Public Speaking Coach
sp = c.post(
    "/api/classroom/speech/analyze",
    headers=ws,
    json={
        "transcript": "Hello everyone. First, students struggle to find exact rules in long PDFs. Therefore we built KANORA, an intelligent academic companion that answers questions with verified citations. For example, our RAG pipeline cites exact pages. In conclusion, thank you for listening.",
        "duration_sec": 18,
        "prompt_title": "60-Second KANORA Pitch",
    },
).json()
assert sp["scores"]["overall"] >= 65 and sp["total_fillers"] == 0
print(f"SDP 49 PASS (score={sp['scores']['overall']}, wpm={sp['wpm']}, fillers={sp['total_fillers']})")

# 5. History persistence
hist = c.get("/api/classroom/history", headers=ws).json()
assert len(hist) >= 6
print(f"Classroom History persisted: {len(hist)} entries")

# 6. Ensure official KLH RAG still 10/10 untouched
tq = c.post("/api/test-queries/run").json()
assert tq["passed"] == 10 and tq["oos_passed"] == 2
print(f"Official KLH RAG Regression: {tq['passed']}/{tq['total']} | OOS: {tq['oos_passed']}/{tq['oos_total']}")

print("ALL AI CLASSROOM TESTS PASSED!")
