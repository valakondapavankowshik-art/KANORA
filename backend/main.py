"""
KANORA FastAPI Backend
Your Intelligent Academic Companion — Powered by Hybrid RAG over KLH_Document.pdf
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from rag_engine import DATA_DIR, KanoraRAGEngine
from studio_routes import router as studio_router
from classroom_routes import router as classroom_router
from tutor_routes import router as tutor_router
from advanced_routes import router as advanced_router

app = FastAPI(
    title="KANORA API",
    description="Your Intelligent Academic Companion — Grounded RAG API for KLH Y25 B.Tech. AI & DS Regulations + Smart Document Studio + AI Classroom (Team 21)",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

rag = KanoraRAGEngine()
app.include_router(studio_router)
app.include_router(classroom_router)
app.include_router(tutor_router)
app.include_router(advanced_router)


# ---------- Request Models ----------

class ChatRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1500)
    language: str = Field(default="en", pattern="^(en|te|hi)$")
    top_k: int = Field(default=8, ge=1, le=12)


class RetrieveRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1500)
    top_k: int = Field(default=6, ge=1, le=15)


class AttendanceComponent(BaseModel):
    name: str  # L, T, P, S
    credits: float = Field(..., ge=0)
    attended: float = Field(..., ge=0)
    conducted: float = Field(..., ge=0)


class AttendanceRequest(BaseModel):
    components: List[AttendanceComponent]
    previous_cgpa: float = Field(default=7.5, ge=0, le=10)
    previous_sgpa: float = Field(default=7.5, ge=0, le=10)
    is_summer: bool = False
    has_medical_docs: bool = False
    is_sports_rep: bool = False


class CourseGrade(BaseModel):
    code: str = ""
    title: str = ""
    credits: float = Field(..., gt=0, le=12)
    marks: Optional[float] = Field(default=None, ge=0, le=100)
    grade: Optional[str] = None


class GpaRequest(BaseModel):
    courses: List[CourseGrade]
    previous_credits: float = Field(default=0, ge=0)
    previous_cgpa: float = Field(default=0, ge=0, le=10)
    all_first_attempt: bool = True
    used_supplementary: bool = False
    used_betterment: bool = False
    completed_in_min_duration: bool = True


class EligibilityRequest(BaseModel):
    attendance: float = Field(..., ge=0, le=100)
    has_medical_condonation: bool = False
    has_academic_waiver: bool = False
    is_sports_exempt: bool = False
    is_summer: bool = False
    fees_paid: bool = True
    has_hall_ticket: bool = True
    withdrawn: bool = False
    disciplinary_hold: bool = False
    sem_in_marks_ok: bool = True


class CreditsRequest(BaseModel):
    term: str = Field(default="regular", pattern="^(regular|summer)$")
    planned_credits: float = Field(..., ge=0, le=45)
    current_cgpa: float = Field(default=7.5, ge=0, le=10)
    selected_flexibility: str = "none"  # none | honors | research | innovation | experiential
    selected_addon: str = "none"  # none | specialization | minor | double_major
    mooc_credits_planned: float = Field(default=0, ge=0)
    min_grad_credits: float = Field(default=160, ge=100)


class LetterRequest(BaseModel):
    letter_type: str  # condonation | waiver | branch_transfer | deceleration | re_registration | mooc_approval | makeup_exam
    student_name: str = Field(..., min_length=1)
    roll_number: str = Field(..., min_length=1)
    branch: str = "B.Tech. AI & DS (Y25)"
    semester: str = "III Semester"
    course_info: str = ""
    attendance_pct: str = ""
    cgpa: str = ""
    reason: str = ""
    desired_branch: str = ""
    date: str = ""


# ---------- Core Routes ----------

@app.get("/api/health")
def health():
    s = rag.stats()
    return {"status": "ok", **s}


@app.get("/api/stats")
def stats():
    return rag.stats()


@app.post("/api/chat")
async def chat(req: ChatRequest):
    return await rag.answer(req.query.strip(), language=req.language, top_k=req.top_k)


@app.post("/api/retrieve")
def retrieve(req: RetrieveRequest):
    return rag.retrieve(req.query.strip(), top_k=req.top_k)


# ---------- Document & PDF Explorer ----------

@app.get("/api/documents/pages")
def list_pages():
    return [
        {
            "page_number": p["page_number"],
            "pdf_index": p.get("pdf_index", p["page_number"] - 1),
            "title": p["title"],
            "sections": [s["heading"] for s in p.get("sections", [])],
            "table_count": len(p.get("tables", [])),
        }
        for p in rag.pages
    ]


@app.get("/api/documents/page/{page_number}")
def get_page(page_number: int):
    for p in rag.pages:
        if p["page_number"] == page_number:
            return p
    raise HTTPException(status_code=404, detail=f"Page {page_number} not found in KLH_Document.pdf")


@app.get("/api/documents/search")
def search_docs(q: str = Query(..., min_length=1)):
    return {"query": q, "results": rag.search_pages(q)}


@app.get("/api/documents/pdf")
def serve_pdf(download: bool = False):
    pdf_path = DATA_DIR / "KLH_Document.pdf"
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="KLH_Document.pdf not generated yet")
    disposition = "attachment" if download else "inline"
    return FileResponse(
        str(pdf_path),
        media_type="application/pdf",
        headers={"Content-Disposition": f'{disposition}; filename="KLH_Document.pdf"'},
    )


@app.post("/api/documents/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")
    data = await file.read()
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF file must be under 20 MB.")
    try:
        res = rag.add_uploaded_pdf(file.filename, data)
        return {"status": "indexed", **res, "total_chunks": len(rag.chunks)}
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not parse PDF: {exc}")


# ---------- Official 10 Faculty Test Queries ----------

@app.get("/api/test-queries")
def get_test_queries():
    path = DATA_DIR / "hackathon_test_queries.json"
    return json.loads(path.read_text(encoding="utf-8"))


@app.post("/api/test-queries/run")
async def run_test_queries():
    path = DATA_DIR / "hackathon_test_queries.json"
    queries = json.loads(path.read_text(encoding="utf-8"))
    results = []
    passed = 0
    for q in queries:
        res = await rag.answer(q["query"], language="en", top_k=8)
        cited_pages = {c["page_number"] for c in res["citations"]}
        expected_pages = set(q.get("expected_pages", []))
        page_hit = bool(cited_pages & expected_pages)
        ok = res["is_in_scope"] and page_hit
        if ok:
            passed += 1
        results.append(
            {
                "id": q["id"],
                "category": q["category"],
                "query": q["query"],
                "expected_pages": q["expected_pages"],
                "cited_pages": sorted(cited_pages),
                "page_match": page_hit,
                "is_in_scope": res["is_in_scope"],
                "status": "PASS" if ok else "REVIEW",
                "confidence": res["confidence"],
                "provider": res["provider"],
                "answer": res["answer"],
                "citations": res["citations"],
            }
        )

    # Also run 2 out-of-scope checks
    oos_prompts = [
        "What is the hostel mess menu and Wi-Fi password for Block C?",
        "Who won the IPL 2026 cricket final?",
    ]
    oos_results = []
    oos_passed = 0
    for p in oos_prompts:
        res = await rag.answer(p, language="en", top_k=4)
        ok = not res["is_in_scope"]
        if ok:
            oos_passed += 1
        oos_results.append(
            {
                "query": p,
                "status": "PASS" if ok else "FAIL",
                "is_in_scope": res["is_in_scope"],
                "confidence": res["confidence"],
                "answer": res["answer"],
            }
        )

    return {
        "total": len(queries),
        "passed": passed,
        "oos_total": len(oos_prompts),
        "oos_passed": oos_passed,
        "results": results,
        "out_of_scope_checks": oos_results,
    }


# ---------- Functional Academic Tool APIs (Grounded in KLH_Document.pdf) ----------

def _attendance_marks(pct: float) -> int:
    if pct < 85:
        return 0
    if pct <= 88:
        return 1
    if pct <= 91:
        return 2
    if pct <= 94:
        return 3
    if pct <= 97:
        return 4
    return 5


@app.post("/api/tools/attendance")
def calc_attendance(req: AttendanceRequest):
    active = [c for c in req.components if c.credits > 0 and c.conducted > 0]
    if not active:
        raise HTTPException(status_code=400, detail="Enter at least one L-T-P-S component with conducted classes > 0.")

    weighted_sum = 0.0
    total_credits = 0.0
    breakdown = []
    for c in active:
        pct = min(100.0, (c.attended / c.conducted) * 100.0)
        weighted_sum += pct * c.credits
        total_credits += c.credits
        breakdown.append({**c.model_dump(), "percentage": round(pct, 2)})

    overall = round(weighted_sum / total_credits, 2)
    waiver_eligible = req.previous_cgpa >= 9.0 and req.previous_sgpa >= 9.0
    bonus_marks = _attendance_marks(overall)

    if req.is_sports_rep:
        status = "EXEMPT_SPORTS"
        label = "Exempted — Sports Representation"
        guidance = "Submit prior intimation, proof of participation, and Director of Sports endorsement (p. 13)."
    elif waiver_eligible:
        status = "WAIVER_ELIGIBLE"
        label = "Eligible for Attendance Waiver (up to 3 courses)"
        guidance = "CGPA & SGPA >= 9.00 qualifies for an attendance waiver with prior Dean Academics approval (p. 12)."
    elif overall >= 85:
        status = "PROMOTED"
        label = "Eligible for Promotion & Sem-End Exam"
        guidance = f"Meets mandatory 85% attendance threshold. Eligible for up to {bonus_marks}/5 attendance marks if allocated in course handout (p. 12)."
    elif overall >= 75:
        if req.is_summer:
            status = "DETAINED"
            label = "Not Eligible — No Condonation in Summer Term"
            guidance = "Attendance condonation is NOT available during the summer term (p. 7). Course grade marked 'DT' (p. 13)."
        else:
            status = "CONDONATION"
            label = "Shortfall (75%–84.99%) — Condonation Required"
            guidance = "Up to 10% condonation by Principal, College of Engineering for medical emergencies with documentation submitted within 1 week + condonation fee. Attendance marks = 0 even with condonation (p. 12)."
    else:
        status = "MARGINAL_OR_DETAINED"
        label = "Below 75% — Detention Risk (Marginal Board Only)"
        guidance = "Attendance below 75% normally results in 'DT' (Detained) and requires re-registration (p. 13, 28). Slightly below 75% due to severe medical/valid reasons may be reviewed by the Vice-Chancellor's Condonation Board (p. 12)."

    # Classes needed to hit 85% (assuming equal remaining across active total)
    total_att = sum(c.attended for c in active)
    total_cond = sum(c.conducted for c in active)
    needed_for_85 = max(0, int(((0.85 * total_cond) - total_att) / 0.15 + 0.9999)) if overall < 85 else 0
    can_miss_85 = max(0, int((total_att / 0.85) - total_cond)) if overall >= 85 else 0

    return {
        "overall_percentage": overall,
        "status": status,
        "label": label,
        "guidance": guidance,
        "attendance_marks": bonus_marks,
        "waiver_eligible": waiver_eligible,
        "classes_needed_for_85": needed_for_85,
        "classes_can_miss_above_85": can_miss_85,
        "breakdown": breakdown,
        "citation": {"page": 12, "section": "Attendance requirements leading to promotion & Attendance-based marks"},
    }


ABS_GRADES = [
    ("O", 10, 90, 100, "Outstanding"),
    ("A+", 9, 80, 89, "Excellent"),
    ("A", 8, 70, 79, "Very Good"),
    ("B+", 7, 60, 69, "Good"),
    ("B", 6, 50, 59, "Above Average"),
    ("C", 5, 46, 49, "Average"),
    ("P", 4, 40, 45, "Pass"),
    ("F", 0, 0, 39, "Fail"),
]
GRADE_POINTS = {g[0]: g[1] for g in ABS_GRADES}
GRADE_POINTS["AB"] = 0


def _marks_to_grade(marks: float) -> tuple[str, int, str]:
    m = round(marks)
    for letter, gp, lo, hi, perf in ABS_GRADES:
        if lo <= m <= hi:
            return letter, gp, perf
    return "F", 0, "Fail"


@app.post("/api/tools/gpa")
def calc_gpa(req: GpaRequest):
    total_cr = 0.0
    total_pts = 0.0
    rows = []
    for c in req.courses:
        if c.marks is not None:
            letter, gp, perf = _marks_to_grade(c.marks)
        elif c.grade and c.grade.upper() in GRADE_POINTS:
            letter = c.grade.upper()
            gp = GRADE_POINTS[letter]
            perf = next((g[4] for g in ABS_GRADES if g[0] == letter), "Absent")
        else:
            raise HTTPException(status_code=400, detail=f"Course '{c.title or c.code}' needs marks or valid grade.")
        cp = gp * c.credits
        total_cr += c.credits
        total_pts += cp
        rows.append({"code": c.code, "title": c.title, "credits": c.credits, "letter": letter, "grade_point": gp, "credit_points": round(cp, 2), "performance": perf})

    sgpa = round(total_pts / total_cr, 2) if total_cr else 0.0
    cum_cr = req.previous_credits + total_cr
    cum_pts = (req.previous_cgpa * req.previous_credits) + total_pts
    cgpa = round(cum_pts / cum_cr, 2) if cum_cr else sgpa

    if cgpa < 5.25:
        award_class = "Below Minimum CGPA (5.25 required for Degree)"
    elif cgpa < 5.75:
        award_class = "Pass Class"
    elif cgpa < 6.75:
        award_class = "Second Class"
    elif cgpa < 7.75:
        award_class = "First Class"
    elif req.all_first_attempt and not req.used_supplementary and req.completed_in_min_duration:
        award_class = "First Class with Distinction"
    else:
        award_class = "First Class (Distinction ineligible due to attempt/supplementary/duration constraint)"

    medal_eligible = (
        award_class == "First Class with Distinction"
        and not req.used_betterment
        and not req.used_supplementary
    )

    return {
        "sgpa": sgpa,
        "cgpa": cgpa,
        "semester_credits": total_cr,
        "total_credit_points": round(total_pts, 2),
        "cumulative_credits": cum_cr,
        "award_class": award_class,
        "medal_eligible": medal_eligible,
        "honors_eligible_betterment": not req.used_betterment,
        "courses": rows,
        "citations": [
            {"page": 16, "section": "Absolute Grading"},
            {"page": 11, "section": "Award of Class & Award of Medals"},
        ],
    }


@app.post("/api/tools/eligibility")
def check_eligibility(req: EligibilityRequest):
    reasons = []
    warnings = []

    if req.withdrawn:
        reasons.append("Student has withdrawn from the course (p. 13).")
    if req.disciplinary_hold:
        reasons.append("Acts of indiscipline / disciplinary hold (p. 13).")
    if not req.fees_paid:
        reasons.append("Non-payment of examination fees (p. 13).")
    if not req.has_hall_ticket:
        reasons.append("Missing hall ticket (p. 13).")
    if not req.sem_in_marks_ok:
        reasons.append("Did not meet minimum prescribed continuous in-semester marks — detained (p. 24).")

    # Attendance check
    if not req.has_academic_waiver and not req.is_sports_exempt:
        if req.attendance < 75:
            reasons.append("Attendance below 75% (detained 'DT' unless Vice-Chancellor's Condonation Board grants marginal relaxation for severe medical/valid reasons, p. 12–13).")
        elif req.attendance < 85:
            if req.is_summer:
                reasons.append("Attendance below 85% in Summer Term — condonation is NOT available in summer (p. 7).")
            elif req.has_medical_condonation:
                warnings.append("Eligible via medical condonation (Principal, College of Engineering + documentation within 1 week + condonation fee). Attendance marks = 0 (p. 12).")
            else:
                reasons.append("Attendance between 75% and 84.99% requires medical condonation approved by Principal, College of Engineering within 1 week (p. 12).")
    elif req.is_sports_exempt:
        warnings.append("Sports representation exemption applies with Director of Sports endorsement (p. 13).")
    elif req.has_academic_waiver:
        warnings.append("Academic Excellence attendance waiver applies (requires CGPA & SGPA >= 9.00, up to 3 courses, Dean approval, p. 12).")

    eligible = len(reasons) == 0
    return {
        "eligible": eligible,
        "verdict": "ELIGIBLE FOR SEM-END EXAM" if eligible else "NOT ELIGIBLE",
        "blocking_reasons": reasons,
        "warnings": warnings,
        "attendance_marks": 0 if (req.attendance < 85 and not req.has_academic_waiver) else _attendance_marks(req.attendance),
        "citations": [
            {"page": 12, "section": "Attendance requirements leading to promotion"},
            {"page": 13, "section": "Eligibility for appearing Sem-End Examination"},
        ],
    }


@app.post("/api/tools/credits")
def plan_credits(req: CreditsRequest):
    warnings = []
    notes = []

    if req.term == "summer":
        max_allowed = 12
        recommended = "Up to 12 credits (backlogs, prerequisites, or approved acceleration)"
        if req.planned_credits > 12:
            warnings.append("Exceeds Summer Term maximum limit of 12 credits (p. 7, 29).")
        else:
            notes.append("Within Summer Term credit limit (max 12 credits). Attendance condonation is NOT available in summer (p. 7).")
    else:
        max_allowed = 30
        recommended = "22–24 credits (recommended standard load)"
        if req.planned_credits > 30:
            warnings.append("Exceeds Regular Semester maximum credit limit of 30 credits (p. 6, 29).")
        elif req.planned_credits > 24:
            notes.append("Above recommended 22–24 load (Overloading/Acceleration): requires prior permission from Dean of Academics (p. 6).")
        elif req.planned_credits < 20:
            notes.append("Below standard load (Deceleration/Underloading): consult counsellor/HoD and obtain permission from Office of Dean Academics (p. 6, 29).")
        else:
            notes.append("Within recommended regular semester load (22–24 credits, p. 6).")

    extra_flex = 20 if req.selected_flexibility != "none" else 0
    extra_addon = {"none": 0, "specialization": 0, "minor": 20, "double_major": 40}.get(req.selected_addon, 0)
    total_required = req.min_grad_credits + extra_flex + extra_addon

    # Degree title from matrix (p. 5)
    flex_title = {
        "none": "B.Tech.",
        "honors": "B.Tech. (Honors)",
        "research": "B.Tech. (Honors through Research)",
        "innovation": "B.Tech. (Honors through Innovation)",
        "experiential": "B.Tech. (Honors through Experiential Learning)",
    }[req.selected_flexibility]
    addon_title = {
        "none": "",
        "specialization": " with Specialization (5 PECs in same track)",
        "minor": " with Minor (+20 credits)",
        "double_major": " with Second Major (+40 credits)",
    }[req.selected_addon]

    # MOOCs cap (p. 19)
    mooc_core_cap = round(req.min_grad_credits * 0.20, 1)
    if req.mooc_credits_planned > mooc_core_cap + 20:
        warnings.append(f"MOOCs credits exceed max 20% of graduation credits ({mooc_core_cap} cr) plus 20 additional credits (p. 19).")
    elif req.mooc_credits_planned > 0 and req.selected_flexibility == "none" and req.selected_addon == "none" and req.current_cgpa < 7.5:
        notes.append("Additional MOOCs credits beyond minimum graduation require CGPA >= 7.5 (unless for Honors/Minor) and prior Dean Academics approval (p. 19).")

    extra_certs = 4 if req.selected_flexibility != "none" else 3

    return {
        "term": req.term,
        "max_allowed": max_allowed,
        "recommended": recommended,
        "planned_credits": req.planned_credits,
        "degree_title": flex_title + addon_title,
        "extra_credits_flexibility": extra_flex,
        "extra_credits_addon": extra_addon,
        "total_credits_required": total_required,
        "mooc_core_cap_20pct": mooc_core_cap,
        "required_global_certs": extra_certs,
        "warnings": warnings,
        "notes": notes,
        "citations": [
            {"page": 5, "section": "Program Add-ons & Degree Combination Matrix"},
            {"page": 6, "section": "Registration Process - Credit Limits"},
            {"page": 7, "section": "Summer Term Registration"},
            {"page": 19, "section": "Credit Transfer Through MOOCs"},
        ],
    }


@app.post("/api/tools/letter")
def generate_letter(req: LetterRequest):
    dt = req.date or "22 December 2026"
    templates = {
        "condonation": (
            "The Principal,\nCollege of Engineering,\nKoneru Lakshmaiah Education Foundation (Deemed to be University).",
            f"Request for Medical Attendance Condonation — {req.course_info or 'Course(s)'} ({req.semester})",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), a student of {req.branch}, {req.semester}, "
                f"respectfully submit that my attendance currently stands at {req.attendance_pct or '__%'} "
                f"due to a medical emergency ({req.reason or 'medical grounds supported by enclosed doctor certificate'}).\n\n"
                "In accordance with the Y25 B.Tech. Academic Regulations (Attendance Requirements — Condonation Policy, Page 12), "
                "which permits up to 10% attendance condonation by the Principal, College of Engineering upon submission of proper "
                "medical documentation within one week, I kindly request you to grant condonation so that I may appear for the "
                "Semester-End Examination. I understand that a condonation fee applies and that attendance-based marks remain zero below 85%."
            ),
            "Enclosures: Medical Certificate, Hospital/Doctor Prescription, Proof of Admission (submitted within 1 week).",
        ),
        "waiver": (
            "The Dean of Academics,\nKoneru Lakshmaiah Education Foundation (Deemed to be University).",
            f"Request for Academic Excellence Attendance Waiver — {req.semester}",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), pursuing {req.branch}, secured a CGPA/SGPA of "
                f"{req.cgpa or '9.00+'} in the previous semester.\n\n"
                "As per the Academic Excellence Attendance Waiver policy in the Y25 B.Tech. Regulations (Page 12), students with "
                "a CGPA and SGPA of 9.00 or higher are eligible for an attendance waiver for up to three courses with prior approval. "
                f"I kindly request approval for an attendance waiver in: {req.course_info or 'Course 1, Course 2, Course 3'} to pursue "
                f"{req.reason or 'research/project/academic innovation activities'}. I commit to participating in all assessments and periodic reviews."
            ),
            "Enclosures: Previous Semester Grade Sheet, Proposed Work/Activity Plan.",
        ),
        "branch_transfer": (
            "The Dean of Academics,\nKoneru Lakshmaiah Education Foundation (Deemed to be University).",
            f"Application for Branch Transfer to {req.desired_branch or 'Desired Branch'} (Effective III Semester)",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), currently enrolled in {req.branch}, have successfully completed "
                f"all First and Second Semester courses with a CGPA of {req.cgpa or '__'}.\n\n"
                "Under the Branch Transfer Regulations (Pages 10–11), students who meet the top 1% criterion or hold a CGPA >= 8.00 "
                "after the second semester may apply for transfer effective from the third semester, subject to seat availability. "
                f"I request consideration for transfer to {req.desired_branch or '____'} ({req.reason or 'aligned with my academic and career goals'}). "
                "I acknowledge that a branch change once granted is final and binding."
            ),
            "Enclosures: Semester I & II Grade Sheets.",
        ),
        "deceleration": (
            "The Office of Dean Academics (Through Counsellor & HoD),\nKoneru Lakshmaiah Education Foundation.",
            f"Request for Academic Deceleration / Reduced Credit Load — {req.semester}",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), {req.branch}, {req.semester}, wish to apply for deceleration "
                f"and register for a reduced credit load for the upcoming term due to {req.reason or 'academic workload management'}.\n\n"
                "Per the Registration Flexibilities — Deceleration & Underloading policy (Pages 6 & 29), I have consulted my faculty "
                "counsellor and Head of Department and seek approval from the Office of Dean Academics to postpone selected courses "
                f"({req.course_info or 'specified courses'}) to a future semester or optional Summer Term."
            ),
            "Endorsements: Faculty Counsellor | Head of Department.",
        ),
        "re_registration": (
            "The Dean of Academics,\nKoneru Lakshmaiah Education Foundation (Deemed to be University).",
            f"Request for Course Re-Registration — {req.course_info or 'Course Name'}",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), {req.branch}, {req.semester}, respectfully request permission "
                f"to re-register for {req.course_info or 'the specified course'} ({req.reason or 'grade improvement / clearing detained DT course'}).\n\n"
                "Per the Y25 B.Tech. Regulations on Re-registration (Pages 6, 13, 17 & 28), I will attend all classwork, submit all "
                "assessments, and fulfill all evaluation components as prescribed."
            ),
            "Enclosures: Grade Sheet / Course Registration Form.",
        ),
        "mooc_approval": (
            "The Office of Dean Academics,\nKoneru Lakshmaiah Education Foundation (Deemed to be University).",
            f"Prior Approval Request for MOOCs Credit Transfer — {req.course_info or 'Course Title'}",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), {req.branch}, CGPA: {req.cgpa or '__'}, seek prior approval to "
                f"enroll in the MOOC course(s): {req.course_info or 'Course Title & Platform'} ({req.reason or 'for curriculum/Minor/Honors equivalence'}).\n\n"
                "In accordance with Credit Transfer Through MOOCs regulations (Page 19), I request verification of course equivalence "
                "and prior approval before enrollment so that the earned credits may be counted toward my degree requirements."
            ),
            "Enclosures: MOOC Syllabus, Duration & Assessment Structure.",
        ),
        "makeup_exam": (
            "The Dean of Academics,\nKoneru Lakshmaiah Education Foundation (Deemed to be University).",
            f"Application for Make-up Examination — {req.course_info or 'Exam Component'}",
            (
                f"I, {req.student_name} (Roll No: {req.roll_number}), {req.branch}, {req.semester}, was unable to appear for "
                f"{req.course_info or 'the scheduled Semester-In / Semester-End examination'} due to "
                f"{req.reason or 'hospitalization / pre-approved university representation / immediate family bereavement'}.\n\n"
                "As permitted under the Make-up Exams policy (Pages 14–15), I kindly request approval to appear for a make-up "
                "examination and enclose the required official supporting certificate."
            ),
            "Enclosures: Doctor's Hospitalization Certificate / Event Approval Letter / Supporting Proof.",
        ),
    }

    if req.letter_type not in templates:
        raise HTTPException(status_code=400, detail="Unsupported letter type.")

    to_block, subject, body, enclosure = templates[req.letter_type]
    full_letter = (
        f"Date: {dt}\n\n"
        f"To,\n{to_block}\n\n"
        f"Subject: {subject}\n\n"
        "Respected Sir/Madam,\n\n"
        f"{body}\n\n"
        "Thanking you for your kind consideration.\n\n"
        "Yours sincerely,\n"
        f"{req.student_name}\n"
        f"Roll Number: {req.roll_number}\n"
        f"{req.branch} | {req.semester}\n\n"
        f"{enclosure}"
    )
    return {"letter_type": req.letter_type, "subject": subject, "content": full_letter}


@app.get("/api/flowcharts")
def get_flowcharts():
    return [
        {
            "id": "attendance",
            "title": "Attendance & Condonation Flow",
            "page": 12,
            "color": "#FF6330",
            "nodes": [
                {"id": "start", "type": "start", "label": "Check LTPS Credit-Weighted Attendance", "detail": "Counted from class commencement date (or admission date for transfers/new admits)."},
                {"id": "waiver", "type": "decision", "label": "CGPA & SGPA >= 9.00 OR State/Natl Sports Rep?", "yes": "Eligible for Waiver/Exemption (Dean / Director of Sports approval, up to 3 courses for Academic Excellence).", "no": "Continue to 85% check"},
                {"id": "ge85", "type": "decision", "label": "Attendance >= 85%?", "yes": "Promoted & Eligible for Sem-End Exam + Attendance marks (85–88%=1, 89–91%=2, up to 5%).", "no": "Check 75%–84.99% band"},
                {"id": "summer", "type": "decision", "label": "Is this the Summer Term?", "yes": "NO condonation allowed in Summer Term (p. 7) → Marked DT (Detained).", "no": "Check medical emergency docs"},
                {"id": "cond", "type": "decision", "label": "Attendance 75%–84.99% with Medical Docs within 1 week?", "yes": "Up to 10% Condonation by Principal (CoE) + fee. Eligible for SEE, but 0 attendance marks.", "no": "Below 75% band"},
                {"id": "end", "type": "end", "label": "Below 75%: Detained ('DT') or VC Marginal Board", "detail": "Re-register & repeat full course, unless VC's Condonation Board grants severe medical relaxation."},
            ],
        },
        {
            "id": "branch",
            "title": "Branch Transfer Eligibility",
            "page": 10,
            "color": "#9875C9",
            "nodes": [
                {"id": "b1", "type": "start", "label": "After Completion of 2nd Semester", "detail": "Branch transfer is NOT permitted after the 3rd semester begins."},
                {"id": "b2", "type": "decision", "label": "In Top 1% (by CGPA till 2nd sem)?", "yes": "Permitted to change to any branch within program discipline (subject to seat availability).", "no": "Check Clause (b)"},
                {"id": "b3", "type": "decision", "label": "Passed all Sem 1 & 2 courses with CGPA >= 8.0?", "yes": "Eligible to apply — purely at KLEF discretion & subject to seat availability.", "no": "Not eligible for branch transfer."},
                {"id": "b4", "type": "end", "label": "Effective from 3rd Semester (Final & Binding)", "detail": "Student cannot refuse the branch change once offered (p. 11)."},
            ],
        },
        {
            "id": "distinction",
            "title": "Class, Distinction & Honors Impact",
            "page": 11,
            "color": "#67B98B",
            "nodes": [
                {"id": "d1", "type": "start", "label": "Fulfill Degree Credits, Internships & Certs", "detail": "Min 5.25 CGPA, Social + Technical internships, 3 global certs (+1 for Honors), 8 sem–8 yrs."},
                {"id": "d2", "type": "decision", "label": "CGPA >= 7.75?", "yes": "Check first-attempt & minimum duration rules.", "no": "6.75–7.74: First Class | 5.75–6.74: Second | 5.25–5.74: Pass Class."},
                {"id": "d3", "type": "decision", "label": "Cleared all courses in 1st attempt (no Supplementary) within min duration?", "yes": "Awarded FIRST CLASS WITH DISTINCTION! Eligible for Gold/Silver medals if no betterment used.", "no": "First Class only — Supplementary forfeits Distinction (p. 18)."},
                {"id": "d4", "type": "end", "label": "Opted for Betterment Exam?", "detail": "Betterment (CGPA<=6.75, grade<=C, theory only) disqualifies from Honors & Medals (p. 11, 17)."},
            ],
        },
        {
            "id": "malpractice",
            "title": "Malpractice Clause Escalation",
            "page": 21,
            "color": "#FFD34D",
            "nodes": [
                {"id": "m1", "type": "start", "label": "Examination Malpractice Detected", "detail": "Clauses 1–8 enforced by Examination Malpractice Committee (pp. 21–22)."},
                {"id": "m2", "type": "decision", "label": "Clause 1: Possession only?", "yes": "Immediate expulsion from hall, paper NOT cancelled.", "no": "Check Clauses 2–3"},
                {"id": "m3", "type": "decision", "label": "Clause 2 (Assist/Smuggle/Exchange) or Clause 3 (Copying)?", "yes": "Clause 2: Cancel that subject. Clause 3 (Copying): Expulsion + cancel subject + Rs. 1000 fine.", "no": "Check Clauses 4–6"},
                {"id": "m4", "type": "end", "label": "Clauses 4–7: Severe Offenses", "detail": "Clause 4: Cancel all exams of term. Clause 6 (Impersonation): Cancel all + bar 2 consecutive semesters + police for outsider. Clause 7 (Repeat): Cancel term + Rs. 1000 + possible TC."},
            ],
        },
    ]


@app.get("/api/companion")
def get_companion():
    return {
        "mentor_ratio": "~20 students per faculty mentor (assigned by DACB, p. 21)",
        "first_year": "Fresh Engineering Department (FED) faculty act as counsellors/mentors (p. 21).",
        "second_year_on": "Parent department faculty continue until course completion (p. 21).",
        "reporting": "ERP counselling remarks updated every fortnight for students & parents (phone, SMS, WhatsApp, Telegram). DACB monthly & CACB semester reports (p. 21).",
        "acb_triggers": [
            "CGPA less than 6.00 (p. 21)",
            "F grade or Detained ('DT') in multiple courses (p. 21)",
            "First-level counselling by Mentor & HoD, then ACB; may restrict course registration count.",
        ],
        "pillars": [
            {
                "name": "Academic Counselling",
                "page": 20,
                "color": "#FF6330",
                "points": ["Registration guidance", "Attendance monitoring & parent alerts", "Backlog strategy", "Domain specializations & study abroad"],
            },
            {
                "name": "Career Counselling",
                "page": 20,
                "color": "#9875C9",
                "points": ["Technical skilling & certifications", "Internships & competitive exams", "Projects, hackathons & startups", "Placements & higher education"],
            },
            {
                "name": "Psychological Counselling",
                "page": 20,
                "color": "#67B98B",
                "points": ["Time management", "Anti-ragging & positive attitude", "Mental stress & well-being", "Hostel, room, home & food concerns"],
            },
        ],
        "sil_categories": [
            "Extension, Social & Outreach Events",
            "Technology Club Events",
            "Literary, Hobby & Cultural Events",
            "Innovation, Incubation & Entrepreneurship Events",
            "Health & Well-Being Events",
        ],
        "authorities": [
            {"role": "Principal, College of Engineering", "scope": "Medical attendance condonation (up to 10%), remedial discretion, formative retake co-approval (pp. 12, 15)."},
            {"role": "Dean of Academics", "scope": "Attendance waiver (9.00+), overloading/deceleration, MOOCs credit approval, re-registration, supplementary scheduling (pp. 6, 12, 19)."},
            {"role": "Controller of Examinations (COE)", "scope": "Revaluation applications via ERP, final grade announcements, exam script verification (p. 18)."},
            {"role": "Vice-Chancellor", "scope": "Marginal attendance condonation board (<75%), rustication, malpractice Clause 8 approval (pp. 12, 21–22)."},
            {"role": "Director of Sports", "scope": "Endorsement for State/National/International sports attendance exemption (p. 13)."},
        ],
    }


# ---------- All-in-One Static Frontend Serving (Single-URL Production Mode) ----------

FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"

if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="frontend-assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    if FRONTEND_DIST.exists():
        candidate = (FRONTEND_DIST / full_path).resolve()
        if full_path and candidate.is_file() and str(candidate).startswith(str(FRONTEND_DIST.resolve())):
            return FileResponse(str(candidate))
        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file))
    return {"message": "KANORA API is running. Build frontend/dist to serve the all-in-one web UI."}
