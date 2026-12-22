import json
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
)

DATA_DIR = Path(__file__).parent / "data"


def merge_pages():
    p1 = json.loads((DATA_DIR / "klh_regulations_pages_1.json").read_text(encoding="utf-8"))
    p2 = json.loads((DATA_DIR / "klh_regulations_pages_2.json").read_text(encoding="utf-8"))
    pages = sorted(p1 + p2, key=lambda x: x["page_number"])
    out_path = DATA_DIR / "klh_regulations_pages.json"
    out_path.write_text(json.dumps(pages, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Merged {len(pages)} pages into {out_path}")
    return pages


def _escape(text: str) -> str:
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\n", "<br/>")
    )


def build_pdf(pages):
    pdf_path = DATA_DIR / "KLH_Document.pdf"
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontSize=12.5,
        leading=15,
        textColor=colors.HexColor("#1E1E6B"),
        spaceAfter=3,
    )
    heading_style = ParagraphStyle(
        "SecHeading",
        parent=styles["Heading2"],
        fontSize=9.2,
        leading=11.5,
        textColor=colors.HexColor("#D95B26"),
        spaceBefore=4,
        spaceAfter=1.5,
    )
    body_style = ParagraphStyle(
        "Body",
        parent=styles["BodyText"],
        fontSize=7.4,
        leading=9.6,
        textColor=colors.HexColor("#202020"),
        spaceAfter=2,
    )
    cell_style = ParagraphStyle(
        "Cell",
        parent=styles["BodyText"],
        fontSize=6.5,
        leading=8.0,
        textColor=colors.HexColor("#202020"),
    )
    head_cell_style = ParagraphStyle(
        "HeadCell",
        parent=styles["BodyText"],
        fontSize=6.8,
        leading=8.2,
        textColor=colors.white,
    )

    page_numbers = [p["page_number"] for p in pages]

    def draw_chrome(canvas, doc):
        canvas.saveState()
        idx = doc.page - 1
        printed = page_numbers[idx] if idx < len(page_numbers) else doc.page
        w, h = A4
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(colors.HexColor("#444444"))
        canvas.drawString(16 * mm, h - 12 * mm, "Y25: B.Tech. - Artificial Intelligence and Data Science")
        canvas.drawRightString(w - 16 * mm, h - 12 * mm, f"{printed}")
        canvas.setStrokeColor(colors.HexColor("#202020"))
        canvas.setLineWidth(0.5)
        canvas.line(16 * mm, h - 14 * mm, w - 16 * mm, h - 14 * mm)
        canvas.line(16 * mm, 14 * mm, w - 16 * mm, 14 * mm)
        canvas.drawString(16 * mm, 10 * mm, "Koneru Lakshmaiah Education Foundation (Deemed to be University)")
        canvas.restoreState()

    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title="KLH_Document.pdf — Y25 B.Tech. AI & DS Academic Regulations",
        author="Koneru Lakshmaiah Education Foundation",
    )

    story = []
    for i, page in enumerate(pages):
        story.append(Paragraph(_escape(page["title"]), title_style))
        for sec in page.get("sections", []):
            story.append(Paragraph(_escape(sec["heading"]), heading_style))
            story.append(Paragraph(_escape(sec["content"]), body_style))

        for tbl in page.get("tables", []):
            story.append(Spacer(1, 5))
            story.append(Paragraph(_escape(f"Table: {tbl['name']}"), heading_style))
            headers = [Paragraph(f"<b>{_escape(h)}</b>", head_cell_style) for h in tbl["headers"]]
            rows = [headers]
            for r in tbl["rows"]:
                rows.append([Paragraph(_escape(c), cell_style) for c in r])
            col_count = len(tbl["headers"])
            avail = A4[0] - 32 * mm
            if col_count == 2:
                widths = [avail * 0.16, avail * 0.84]
            elif col_count == 4:
                widths = [avail * 0.25, avail * 0.22, avail * 0.22, avail * 0.31]
            elif col_count == 5:
                widths = [avail * 0.28, avail * 0.20, avail * 0.20, avail * 0.16, avail * 0.16]
            else:
                widths = [avail / col_count] * col_count
            t = Table(rows, colWidths=widths, repeatRows=1)
            t.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#202020")),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#FAF6EE"), colors.white]),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#555555")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 4),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
                    ]
                )
            )
            story.append(t)

        if i < len(pages) - 1:
            story.append(PageBreak())

    doc.build(story, onFirstPage=draw_chrome, onLaterPages=draw_chrome)
    print(f"Built PDF: {pdf_path} ({pdf_path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    pages = merge_pages()
    build_pdf(pages)
