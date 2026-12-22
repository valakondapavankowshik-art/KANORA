"""
KANORA AI Classroom Engines — Team 21
Problem 4 Course Packs:
- SDP 21: Step-by-Step Maths Reasoning Tutor (safe AST + algebraic solver + step checker)
- SDP 41: SQL Query Coach (real sandboxed in-memory SQLite execution & auto-grading)
- SDP 49: Public Speaking Coach (real WPM, filler words, structure, vocabulary & rubric scoring)
"""

from __future__ import annotations

import ast
import math
import operator
import re
import sqlite3
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple


# =====================================================================
# SDP 21: STEP-BY-STEP MATHS REASONING TUTOR
# =====================================================================

_SAFE_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.Mod: operator.mod,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}
_SAFE_FUNCS = {
    "sqrt": math.sqrt,
    "sin": lambda x: math.sin(math.radians(x)),
    "cos": lambda x: math.cos(math.radians(x)),
    "tan": lambda x: math.tan(math.radians(x)),
    "log": math.log10,
    "ln": math.log,
    "abs": abs,
}


def _safe_eval(expr: str) -> float:
    cleaned = expr.replace("^", "**").replace("×", "*").replace("÷", "/").replace("−", "-").strip()
    # Handle implicit multiplication like 2(3+4)
    cleaned = re.sub(r"(\d)\s*\(", r"\1*(", cleaned)
    tree = ast.parse(cleaned, mode="eval")

    def _ev(node):
        if isinstance(node, ast.Expression):
            return _ev(node.body)
        if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
            return float(node.value)
        if isinstance(node, ast.BinOp) and type(node.op) in _SAFE_OPS:
            left, right = _ev(node.left), _ev(node.right)
            if isinstance(node.op, ast.Pow) and abs(right) > 100:
                raise ValueError("Exponent too large.")
            return _SAFE_OPS[type(node.op)](left, right)
        if isinstance(node, ast.UnaryOp) and type(node.op) in _SAFE_OPS:
            return _SAFE_OPS[type(node.op)](_ev(node.operand))
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in _SAFE_FUNCS:
            args = [_ev(a) for a in node.args]
            return float(_SAFE_FUNCS[node.func.id](*args))
        raise ValueError("Unsupported expression syntax.")

    val = _ev(tree)
    if not math.isfinite(val):
        raise ValueError("Result is undefined or infinite.")
    return val


def _fmt_num(x: float) -> str:
    if abs(x - round(x)) < 1e-9:
        return str(int(round(x)))
    return f"{x:.4f}".rstrip("0").rstrip(".")


def _parse_poly_terms(expr: str, var: str = "x") -> Tuple[float, float, float]:
    """Parse ax^2 + bx + c into (a, b, c) safely."""
    s = expr.replace(" ", "").replace("−", "-").replace("**", "^")
    # Insert + before -
    s = s.replace("-", "+-")
    parts = [p for p in s.split("+") if p]
    a = b = c = 0.0
    for p in parts:
        if f"{var}^2" in p:
            coef = p.replace(f"{var}^2", "")
            a += 1.0 if coef in ("", "+") else (-1.0 if coef == "-" else float(coef))
        elif var in p:
            coef = p.replace(var, "")
            b += 1.0 if coef in ("", "+") else (-1.0 if coef == "-" else float(coef))
        else:
            c += float(p)
    return a, b, c


def solve_math_problem(problem: str, student_answer: str = "") -> Dict[str, Any]:
    raw = problem.strip()
    if not raw:
        raise ValueError("Please enter a math problem or equation.")

    low = raw.lower()
    steps: List[Dict[str, str]] = []
    hints: List[str] = []
    final_answer = ""
    topic = "Arithmetic"
    expected_nums: List[float] = []

    # 1. Derivative of polynomial: "d/dx (3x^2 + 2x - 5)" or "derivative of 3x^2 + 2x"
    deriv_match = re.match(r"^(?:d/dx|differentiate|derivative\s+of)\s*\(?([^)]+)\)?$", low)
    if deriv_match:
        topic = "Calculus — Differentiation"
        body = deriv_match.group(1).strip()
        a, b, c = _parse_poly_terms(body, "x")
        steps = [
            {"step": 1, "title": "Identify the polynomial", "detail": f"f(x) = {body} with coefficients a={_fmt_num(a)}, b={_fmt_num(b)}, c={_fmt_num(c)}."},
            {"step": 2, "title": "Apply the power rule d/dx(x^n) = n·x^(n-1)", "detail": f"d/dx({_fmt_num(a)}x²) = {_fmt_num(2*a)}x, d/dx({_fmt_num(b)}x) = {_fmt_num(b)}, d/dx({_fmt_num(c)}) = 0."},
        ]
        terms = []
        if abs(2 * a) > 1e-9:
            terms.append(f"{_fmt_num(2*a)}x")
        if abs(b) > 1e-9:
            terms.append(f"{_fmt_num(b)}" if not terms else (f"+ {_fmt_num(b)}" if b > 0 else f"- {_fmt_num(abs(b))}"))
        final_answer = " ".join(terms) if terms else "0"
        steps.append({"step": 3, "title": "Combine simplified terms", "detail": f"f'(x) = {final_answer}"})
        hints = [
            "Apply the power rule independently to each term: d/dx(k·x^n) = k·n·x^(n-1).",
            "Remember that the derivative of any constant term is 0.",
        ]

    # 2. Indefinite integral of polynomial: "integrate 2x + 3" or "int (2x + 3) dx"
    elif re.match(r"^(?:integrate|integral\s+of|int\b)\s*\(?([^)]+?)\)?\s*(?:dx)?$", low):
        m = re.match(r"^(?:integrate|integral\s+of|int\b)\s*\(?([^)]+?)\)?\s*(?:dx)?$", low)
        topic = "Calculus — Integration"
        body = m.group(1).strip()
        a, b, c = _parse_poly_terms(body, "x")
        parts = []
        if abs(a) > 1e-9:
            parts.append(f"({_fmt_num(a/3)})x³")
        if abs(b) > 1e-9:
            parts.append(f"{_fmt_num(b/2)}x²")
        if abs(c) > 1e-9:
            parts.append(f"{_fmt_num(c)}x")
        final_answer = (" + ".join(parts) + " + C") if parts else "C"
        steps = [
            {"step": 1, "title": "Identify terms to integrate", "detail": f"∫({body}) dx"},
            {"step": 2, "title": "Apply reverse power rule ∫x^n dx = x^(n+1)/(n+1)", "detail": f"Integrate each term and include the constant of integration C."},
            {"step": 3, "title": "Write antiderivative", "detail": final_answer},
        ]
        hints = [
            "Increase each exponent by 1 and divide the coefficient by the new exponent.",
            "Do not forget '+ C' for indefinite integrals.",
        ]

    # 3. Linear or Quadratic equation containing "=" and "x"
    elif "=" in raw and re.search(r"[xX]", raw):
        lhs, rhs = raw.replace("X", "x").split("=", 1)
        try:
            la, lb, lc = _parse_poly_terms(lhs, "x")
            ra, rb, rc = _parse_poly_terms(rhs, "x")
        except Exception as exc:
            raise ValueError(f"Could not parse equation terms: {exc}. Try e.g. '2x + 5 = 17' or 'x^2 - 5x + 6 = 0'.")

        a, b, c = la - ra, lb - rb, lc - rc
        if abs(a) > 1e-9:
            topic = "Algebra — Quadratic Equation"
            disc = b * b - 4 * a * c
            steps.append({"step": 1, "title": "Move all terms to one side (standard form)", "detail": f"{_fmt_num(a)}x² + ({_fmt_num(b)})x + ({_fmt_num(c)}) = 0"})
            steps.append({"step": 2, "title": "Compute the discriminant Δ = b² − 4ac", "detail": f"Δ = ({_fmt_num(b)})² − 4({_fmt_num(a)})({_fmt_num(c)}) = {_fmt_num(disc)}"})
            hints = [
                "Rewrite the equation in standard form ax² + bx + c = 0.",
                f"Compute the discriminant Δ = b² − 4ac first (here Δ = {_fmt_num(disc)}).",
            ]
            if disc > 1e-9:
                r1 = (-b + math.sqrt(disc)) / (2 * a)
                r2 = (-b - math.sqrt(disc)) / (2 * a)
                expected_nums = [r1, r2]
                steps.append({"step": 3, "title": "Apply quadratic formula x = (-b ± √Δ) / (2a)", "detail": f"Since Δ > 0, there are 2 distinct real roots: √Δ = {_fmt_num(math.sqrt(disc))}"})
                steps.append({"step": 4, "title": "Calculate both roots", "detail": f"x₁ = {_fmt_num(r1)},  x₂ = {_fmt_num(r2)}"})
                final_answer = f"x = {_fmt_num(r1)} or x = {_fmt_num(r2)}"
            elif abs(disc) <= 1e-9:
                r0 = -b / (2 * a)
                expected_nums = [r0]
                steps.append({"step": 3, "title": "Single repeated real root (Δ = 0)", "detail": f"x = -b / (2a) = {_fmt_num(r0)}"})
                final_answer = f"x = {_fmt_num(r0)}"
            else:
                real = -b / (2 * a)
                imag = math.sqrt(-disc) / (2 * a)
                steps.append({"step": 3, "title": "Complex conjugate roots (Δ < 0)", "detail": f"x = {_fmt_num(real)} ± {_fmt_num(imag)}i"})
                final_answer = f"x = {_fmt_num(real)} ± {_fmt_num(imag)}i"
        elif abs(b) > 1e-9:
            topic = "Algebra — Linear Equation"
            sol = -c / b
            expected_nums = [sol]
            steps = [
                {"step": 1, "title": "Collect like terms", "detail": f"{_fmt_num(b)}x + ({_fmt_num(c)}) = 0"},
                {"step": 2, "title": "Isolate the variable term", "detail": f"{_fmt_num(b)}x = {_fmt_num(-c)}"},
                {"step": 3, "title": "Divide both sides by coefficient of x", "detail": f"x = {_fmt_num(-c)} / {_fmt_num(b)} = {_fmt_num(sol)}"},
                {"step": 4, "title": "Check by substitution", "detail": f"Substituting x = {_fmt_num(sol)} balances LHS = RHS."},
            ]
            final_answer = f"x = {_fmt_num(sol)}"
            hints = [
                "Move all x-terms to the left side and constant numbers to the right side.",
                f"Divide the constant on the right ({_fmt_num(-c)}) by {_fmt_num(b)}.",
            ]
        else:
            topic = "Identity / Contradiction"
            final_answer = "Infinite solutions (identity)" if abs(c) < 1e-9 else "No solution (contradiction)"
            steps = [{"step": 1, "title": "Variable cancelled out", "detail": f"Simplified to {_fmt_num(c)} = 0 → {final_answer}."}]
            hints = ["Check if the x terms on both sides cancel out."]

    # 4. Safe arithmetic / trig / sqrt evaluation
    else:
        topic = "Numerical Reasoning & BODMAS"
        try:
            val = _safe_eval(raw)
        except Exception as exc:
            raise ValueError(f"Could not parse '{raw}'. Supported: arithmetic (e.g. (12+8)*3/4, sqrt(144)+5^2), linear/quadratic equations (e.g. 2x + 5 = 17, x^2 - 5x + 6 = 0), d/dx (...), integrate (...).")
        expected_nums = [val]
        final_answer = _fmt_num(val)
        steps = [
            {"step": 1, "title": "Parse expression respecting BODMAS/PEMDAS", "detail": f"Expression: {raw}"},
            {"step": 2, "title": "Evaluate brackets, exponents, multiply/divide, add/subtract", "detail": f"Safe AST evaluation yields {_fmt_num(val)}."},
            {"step": 3, "title": "Verify precision", "detail": f"Final value = {final_answer}"},
        ]
        hints = [
            "Follow BODMAS: Brackets → Orders/Exponents → Division/Multiplication → Addition/Subtraction.",
            "Double-check signs and parentheses carefully.",
        ]

    # Check student's submitted answer if provided
    check = None
    if student_answer.strip():
        sa = student_answer.strip().lower().replace(" ", "")
        fa_norm = final_answer.lower().replace(" ", "")
        is_correct = False
        if expected_nums:
            found_nums = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", student_answer)]
            if len(expected_nums) == 1 and found_nums:
                is_correct = any(abs(fn - expected_nums[0]) < 1e-2 for fn in found_nums)
            elif len(expected_nums) == 2 and len(found_nums) >= 2:
                is_correct = all(any(abs(fn - en) < 1e-2 for fn in found_nums) for en in expected_nums)
        else:
            is_correct = sa == fa_norm or sa in fa_norm

        check = {
            "submitted": student_answer.strip(),
            "correct": is_correct,
            "feedback": (
                "Exact match! Great mathematical reasoning."
                if is_correct
                else f"Not quite yet — compare your reasoning with Hint 1 and Step 2. Expected form: {final_answer}."
            ),
        }

    return {
        "pack": "SDP 21",
        "topic": topic,
        "problem": raw,
        "steps": steps,
        "hints": hints,
        "final_answer": final_answer,
        "check": check,
    }


MATH_PRESETS = [
    {"id": "m1", "level": "Beginner", "title": "Linear Equation", "problem": "3x + 7 = 22"},
    {"id": "m2", "level": "Beginner", "title": "BODMAS + Root", "problem": "sqrt(144) + (8 - 3)^2 * 2"},
    {"id": "m3", "level": "Intermediate", "title": "Quadratic Roots", "problem": "x^2 - 5x + 6 = 0"},
    {"id": "m4", "level": "Intermediate", "title": "Quadratic Formula", "problem": "2x^2 + 3x - 2 = 0"},
    {"id": "m5", "level": "Advanced", "title": "Derivative (Power Rule)", "problem": "d/dx (4x^2 + 3x - 9)"},
    {"id": "m6", "level": "Advanced", "title": "Indefinite Integral", "problem": "integrate (6x^2 + 4x + 5) dx"},
]


# =====================================================================
# SDP 41: SQL QUERY COACH (Sandboxed In-Memory SQLite)
# =====================================================================

SQL_SCHEMA_SEED = """
CREATE TABLE departments (
    dept_id INTEGER PRIMARY KEY,
    dept_name TEXT NOT NULL,
    hod TEXT NOT NULL
);
CREATE TABLE students (
    student_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    dept_id INTEGER,
    semester INTEGER,
    cgpa REAL,
    attendance REAL,
    FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
CREATE TABLE courses (
    course_id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    dept_id INTEGER,
    credits INTEGER
);
CREATE TABLE enrollments (
    student_id INTEGER,
    course_id TEXT,
    marks INTEGER,
    grade TEXT
);

INSERT INTO departments VALUES
 (1, 'AI & DS', 'Dr. Rao'),
 (2, 'CSE', 'Dr. Nair'),
 (3, 'ECE', 'Dr. Mehta');

INSERT INTO students VALUES
 (101, 'Harini', 1, 3, 9.20, 94),
 (102, 'Sravya', 1, 3, 8.65, 89),
 (103, 'Charitha', 2, 3, 8.10, 78),
 (104, 'Manisha', 1, 5, 9.05, 91),
 (105, 'Aarav', 2, 5, 6.80, 72),
 (106, 'Vikram', 3, 3, 7.90, 86),
 (107, 'Diya', 2, 3, 8.95, 95),
 (108, 'Kabir', 3, 5, 5.90, 68);

INSERT INTO courses VALUES
 ('AI201', 'Machine Learning', 1, 4),
 ('AI202', 'Data Structures', 1, 4),
 ('CS301', 'DBMS', 2, 3),
 ('EC201', 'Signals', 3, 3);

INSERT INTO enrollments VALUES
 (101, 'AI201', 93, 'O'),
 (101, 'AI202', 88, 'A+'),
 (102, 'AI201', 84, 'A+'),
 (103, 'CS301', 74, 'A'),
 (104, 'AI201', 91, 'O'),
 (105, 'CS301', 55, 'B'),
 (106, 'EC201', 79, 'A'),
 (107, 'CS301', 89, 'A+');
"""

SQL_CHALLENGES = [
    {
        "id": "sql1",
        "level": "Beginner",
        "title": "High Attendance Students",
        "prompt": "List the name and attendance of all students who have attendance >= 85, sorted by attendance descending.",
        "hint": "Use SELECT name, attendance FROM students WHERE attendance >= 85 ORDER BY attendance DESC;",
        "solution": "SELECT name, attendance FROM students WHERE attendance >= 85 ORDER BY attendance DESC;",
        "check_order": True,
    },
    {
        "id": "sql2",
        "level": "Beginner",
        "title": "AI & DS Distinction Candidates",
        "prompt": "Find student_id, name, and cgpa of students in dept_id = 1 with cgpa >= 9.0.",
        "hint": "Combine two conditions with AND in the WHERE clause.",
        "solution": "SELECT student_id, name, cgpa FROM students WHERE dept_id = 1 AND cgpa >= 9.0;",
        "check_order": False,
    },
    {
        "id": "sql3",
        "level": "Intermediate",
        "title": "Average CGPA per Department",
        "prompt": "Show dept_name and the rounded average CGPA (ROUND(AVG(cgpa), 2) AS avg_cgpa) for each department.",
        "hint": "JOIN students s with departments d on s.dept_id = d.dept_id, then GROUP BY d.dept_name.",
        "solution": "SELECT d.dept_name, ROUND(AVG(s.cgpa), 2) AS avg_cgpa FROM departments d JOIN students s ON d.dept_id = s.dept_id GROUP BY d.dept_name;",
        "check_order": False,
    },
    {
        "id": "sql4",
        "level": "Intermediate",
        "title": "Top Course Enrollment Count",
        "prompt": "Show course_id and total enrolled students (AS student_count) for courses with at least 2 students.",
        "hint": "Use GROUP BY course_id and filter aggregated groups with HAVING COUNT(*) >= 2.",
        "solution": "SELECT course_id, COUNT(*) AS student_count FROM enrollments GROUP BY course_id HAVING COUNT(*) >= 2;",
        "check_order": False,
    },
    {
        "id": "sql5",
        "level": "Advanced",
        "title": "Above-Average Scorers (Subquery)",
        "prompt": "List name and cgpa of students whose cgpa is strictly greater than the overall average CGPA of all students.",
        "hint": "Use a scalar subquery: WHERE cgpa > (SELECT AVG(cgpa) FROM students).",
        "solution": "SELECT name, cgpa FROM students WHERE cgpa > (SELECT AVG(cgpa) FROM students);",
        "check_order": False,
    },
    {
        "id": "sql6",
        "level": "Advanced",
        "title": "Students & Course Marks Report",
        "prompt": "Return student name, course title, and marks by joining students, enrollments, and courses for students scoring >= 85.",
        "hint": "Chain two INNER JOINs through enrollments (student_id and course_id) and filter WHERE e.marks >= 85.",
        "solution": "SELECT s.name, c.title, e.marks FROM students s JOIN enrollments e ON s.student_id = e.student_id JOIN courses c ON e.course_id = c.course_id WHERE e.marks >= 85;",
        "check_order": False,
    },
]


def _make_sql_sandbox() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.executescript(SQL_SCHEMA_SEED)
    return conn


def get_sql_schema() -> List[Dict[str, Any]]:
    conn = _make_sql_sandbox()
    try:
        tables = []
        for (tname,) in conn.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").fetchall():
            cols = [{"name": r[1], "type": r[2]} for r in conn.execute(f"PRAGMA table_info({tname})").fetchall()]
            rows = conn.execute(f"SELECT * FROM {tname} LIMIT 4").fetchall()
            tables.append({"table": tname, "columns": cols, "sample_rows": [list(r) for r in rows]})
        return tables
    finally:
        conn.close()


def _is_readonly_select(sql: str) -> bool:
    stripped = re.sub(r"--.*?$|/\*.*?\*/", "", sql, flags=re.MULTILINE | re.DOTALL).strip()
    if not stripped:
        return False
    # Block multi-statement or DDL/DML mutations
    if ";" in stripped.rstrip(";"):
        return False
    first = stripped.split()[0].upper()
    if first not in {"SELECT", "WITH", "PRAGMA"}:
        return False
    blocked = r"\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|REPLACE|VACUUM|REINDEX)\b"
    if re.search(blocked, stripped, flags=re.IGNORECASE):
        return False
    return True


def evaluate_sql_query(query: str, challenge_id: Optional[str] = None) -> Dict[str, Any]:
    if not _is_readonly_select(query):
        return {
            "ok": False,
            "error": "Only single read-only SELECT / WITH queries are allowed in the SQL sandbox.",
            "passed": False,
            "columns": [],
            "rows": [],
        }

    conn = _make_sql_sandbox()
    try:
        cur = conn.execute(query)
        cols = [d[0] for d in cur.description] if cur.description else []
        rows = [list(r) for r in cur.fetchmany(100)]
    except sqlite3.Error as exc:
        msg = str(exc)
        coach_tip = "Check table and column names in the Schema tab."
        if "no such column" in msg.lower():
            coach_tip = "Column name mismatch — verify exact spelling (e.g., dept_id, student_id, cgpa)."
        elif "syntax error" in msg.lower():
            coach_tip = "SQL syntax error — check commas between columns, matching parentheses, and keyword order (SELECT → FROM → JOIN → WHERE → GROUP BY → HAVING → ORDER BY)."
        elif "ambiguous column" in msg.lower():
            coach_tip = "Prefix the column with its table alias (e.g., s.dept_id instead of dept_id)."
        return {"ok": False, "error": msg, "coach_tip": coach_tip, "passed": False, "columns": [], "rows": []}

    passed = None
    feedback = "Query executed successfully."
    expected_rows = None
    if challenge_id:
        ch = next((c for c in SQL_CHALLENGES if c["id"] == challenge_id), None)
        if ch:
            ec = conn.execute(ch["solution"])
            expected_rows = [list(r) for r in ec.fetchall()]
            norm = lambda rlist: [tuple(round(v, 2) if isinstance(v, float) else v for v in r) for r in rlist]
            if ch["check_order"]:
                passed = norm(rows) == norm(expected_rows)
            else:
                passed = Counter(norm(rows)) == Counter(norm(expected_rows))

            if passed:
                feedback = f"Passed '{ch['title']}'! Your result matches the expected output ({len(rows)} rows)."
            elif len(rows) != len(expected_rows):
                feedback = f"Returned {len(rows)} row(s), expected {len(expected_rows)} row(s). Check your WHERE / JOIN / HAVING filter."
            elif cols and len(cols) != len(ec.description):
                feedback = f"Returned {len(cols)} column(s), expected {len(ec.description)}. Check your SELECT projection."
            else:
                feedback = "Row count matches, but values or sort order differ from expected. Review aliases, aggregates, or ORDER BY."

    conn.close()
    return {
        "ok": True,
        "columns": cols,
        "rows": rows,
        "row_count": len(rows),
        "passed": passed,
        "feedback": feedback,
    }


# =====================================================================
# SDP 49: PUBLIC SPEAKING COACH
# =====================================================================

SPEAKING_PROMPTS = [
    {"id": "sp1", "category": "Hackathon Pitch", "target_sec": 60, "title": "60-Second KANORA Pitch", "prompt": "Pitch your hackathon project clearly: state the problem, your solution, key impact, and end with a memorable call to action."},
    {"id": "sp2", "category": "Technical Explanation", "target_sec": 45, "title": "Explain RAG Simply", "prompt": "Explain Retrieval-Augmented Generation (RAG) to a first-year student without using heavy jargon."},
    {"id": "sp3", "category": "Self Introduction", "target_sec": 45, "title": "Placement Elevator Pitch", "prompt": "Introduce yourself, your B.Tech AI & DS strengths, one project you built, and what role excites you."},
    {"id": "sp4", "category": "Debate Rebuttal", "target_sec": 60, "title": "AI in Classrooms", "prompt": "Argue whether AI tutors improve or weaken independent student thinking, with one clear example and balanced conclusion."},
]

FILLER_WORDS = [
    "um", "uh", "erm", "ah", "like", "basically", "actually", "literally",
    "sort of", "kind of", "you know", "i mean", "right", "okay so",
]


def analyze_speech(transcript: str, duration_sec: float, prompt_title: str = "") -> Dict[str, Any]:
    text = transcript.strip()
    if len(text.split()) < 3:
        raise ValueError("Please speak or paste at least a short sentence (3+ words) to analyze.")

    dur = max(3.0, float(duration_sec or 30.0))
    words = re.findall(r"[A-Za-z']+", text)
    wc = len(words)
    wpm = round((wc / dur) * 60.0, 1)

    low = text.lower()
    filler_counts: Dict[str, int] = {}
    total_fillers = 0
    for fw in FILLER_WORDS:
        cnt = len(re.findall(r"\b" + re.escape(fw) + r"\b", low))
        if cnt > 0:
            filler_counts[fw] = cnt
            total_fillers += cnt

    filler_pct = round((total_fillers / wc) * 100.0, 1) if wc else 0.0
    unique_ratio = round((len(set(w.lower() for w in words)) / wc) * 100.0, 1) if wc else 0.0

    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    avg_sent_len = round(wc / max(1, len(sentences)), 1)

    # Pace score (ideal 120–155 WPM)
    if 120 <= wpm <= 155:
        pace_score, pace_label = 100, "Optimal Pace"
    elif 100 <= wpm < 120 or 155 < wpm <= 175:
        pace_score, pace_label = 80, "Slightly Slow" if wpm < 120 else "Slightly Fast"
    else:
        pace_score, pace_label = 58, "Too Slow — add energy" if wpm < 100 else "Too Fast — pause between ideas"

    filler_score = max(35, min(100, int(100 - filler_pct * 9)))
    clarity_score = 92 if 10 <= avg_sent_len <= 22 else (78 if avg_sent_len <= 28 else 64)
    vocab_score = max(55, min(100, int(unique_ratio * 1.35)))

    # Structure check (opening hook + transition/evidence + closing)
    has_hook = bool(sentences and len(sentences[0].split()) >= 5)
    has_transition = any(t in low for t in ["first", "second", "for example", "because", "therefore", "however", "in addition", "finally"])
    has_close = any(c in low for c in ["thank you", "in conclusion", "to summarize", "overall", "let's", "together", "impact", "join"])
    structure_score = 40 + (20 if has_hook else 0) + (20 if has_transition else 0) + (20 if has_close else 0)

    overall = round((pace_score * 0.22 + filler_score * 0.24 + clarity_score * 0.20 + structure_score * 0.20 + vocab_score * 0.14), 1)

    # Actionable coaching tips
    tips: List[str] = []
    if total_fillers > 0:
        top_f = max(filler_counts.items(), key=lambda x: x[1])[0]
        tips.append(f"Replace filler word '{top_f}' ({filler_counts[top_f]}×) with a calm 1-second silent pause.")
    else:
        tips.append("Zero filler words detected — crisp, confident delivery!")
    if wpm > 155:
        tips.append(f"Slow down slightly from {wpm} WPM toward 130–150 WPM so listeners absorb key points.")
    elif wpm < 115:
        tips.append(f"Lift energy slightly from {wpm} WPM toward 125–150 WPM to maintain audience engagement.")
    if not has_transition:
        tips.append("Add signpost transitions ('First', 'For example', 'Finally') to make structure effortless to follow.")
    if not has_close:
        tips.append("Add a strong concluding takeaway or call to action in your final sentence.")
    if avg_sent_len > 25:
        tips.append(f"Break long sentences (avg {avg_sent_len} words) into punchier 12–18 word statements.")

    return {
        "pack": "SDP 49",
        "prompt_title": prompt_title,
        "word_count": wc,
        "duration_sec": round(dur, 1),
        "wpm": wpm,
        "pace_label": pace_label,
        "total_fillers": total_fillers,
        "filler_pct": filler_pct,
        "filler_counts": filler_counts,
        "unique_vocab_pct": unique_ratio,
        "avg_sentence_length": avg_sent_len,
        "scores": {
            "overall": overall,
            "pace": pace_score,
            "filler_control": filler_score,
            "clarity": clarity_score,
            "structure": structure_score,
            "vocabulary": vocab_score,
        },
        "checks": {"opening_hook": has_hook, "transitions": has_transition, "strong_closing": has_close},
        "tips": tips,
        "spoken_feedback": f"Overall score {int(round(overall))} out of 100. Your pace was {wpm} words per minute ({pace_label}), with {total_fillers} filler words. Top tip: {tips[0]}",
    }
