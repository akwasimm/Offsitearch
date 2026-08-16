"""Minimal pure-Python PDF writer (core fonts only) used for invoices and payslips."""

import io
from datetime import date
from decimal import Decimal

PAGE_W = 595.0
PAGE_H = 842.0
MARGIN = 48.0

STUDIO_NAME = "StudioERP Architecture Studio"
STUDIO_ADDRESS_LINES = (
    "42 Studio Lane, Block C",
    "Bengaluru, Karnataka 560001",
    "GSTIN: 29AAAAA0000A1Z5",
)


def _escape_text(value: str) -> str:
    out: list[str] = []
    for ch in value:
        if ch == "\\":
            out.append("\\\\")
        elif ch == "(":
            out.append("\\(")
        elif ch == ")":
            out.append("\\)")
        elif ord(ch) < 128:
            out.append(ch)
        else:
            out.append("?")
    return "".join(out)


def _wrap(value: str, width: float, size: float) -> list[str]:
    char_w = size * 0.55
    max_chars = max(1, int(width // char_w))
    if len(value) <= max_chars:
        return [value]
    words = value.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if len(candidate) <= max_chars:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


class PdfBuilder:
    """Builds a simple single/multi-page PDF using top-left (x, y) coordinates."""

    def __init__(self) -> None:
        self.pages: list[list[str]] = [[]]
        self.y = MARGIN

    def _new_page(self) -> None:
        self.pages.append([])
        self.y = MARGIN

    def _ensure_room(self, needed: float = 36.0) -> None:
        if self.y + needed > PAGE_H - MARGIN:
            self._new_page()

    def fixed(self, x: float, y_top: float, value: str, size: float = 10, bold: bool = False) -> None:
        font = "F2" if bold else "F1"
        y_pdf = PAGE_H - y_top
        self.pages[-1].append(
            f"BT /{font} {size:.1f} Tf {x:.1f} {y_pdf:.1f} Td ({_escape_text(value)}) Tj ET"
        )

    def text(self, x: float, value: str, size: float = 10, bold: bool = False, width: float | None = None) -> None:
        font = "F2" if bold else "F1"
        lines = _wrap(value, width, size) if width else [value]
        for line in lines:
            self._ensure_room(size * 1.45)
            y_pdf = PAGE_H - self.y
            self.pages[-1].append(
                f"BT /{font} {size:.1f} Tf {x:.1f} {y_pdf:.1f} Td ({_escape_text(line)}) Tj ET"
            )
            self.y += size * 1.45

    def line(self, x1: float, y1: float, x2: float, y2: float, width: float = 0.7) -> None:
        self.pages[-1].append(
            f"{width:.2f} w {x1:.1f} {PAGE_H - y1:.1f} m {x2:.1f} {PAGE_H - y2:.1f} l S"
        )

    def hline(self, y: float, x1: float | None = None, x2: float | None = None) -> None:
        self.line(x1 or MARGIN, y, x2 or (PAGE_W - MARGIN), y)

    def money(self, value: Decimal | float) -> str:
        return f"{Decimal(value):,.2f}"

    def render(self) -> bytes:
        n_pages = len(self.pages)
        kids = " ".join(f"{6 + 2 * i} 0 R" for i in range(n_pages))
        objects: list[bytes] = []
        objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
        objects.append(b"<< /Type /Pages /Kids [" + kids.encode() + b"] /Count " + str(n_pages).encode() + b" >>")
        objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
        for i, page in enumerate(self.pages):
            content = "\n".join(page).encode("latin-1")
            content_obj = (
                b"<< /Length " + str(len(content)).encode() + b" >>\nstream\n" + content + b"\nendstream"
            )
            objects.append(content_obj)
            page_obj = (
                b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
                b"/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> "
                b"/Contents " + str(5 + 2 * i).encode() + b" 0 R >>"
            )
            objects.append(page_obj)

        buf = io.BytesIO()
        buf.write(b"%PDF-1.4\n")
        offsets: list[int] = []
        for idx, obj in enumerate(objects, start=1):
            offsets.append(buf.tell())
            buf.write(f"{idx} 0 obj\n".encode())
            buf.write(obj)
            buf.write(b"\nendobj\n")
        xref_pos = buf.tell()
        buf.write(f"xref\n0 {len(objects) + 1}\n".encode())
        buf.write(b"0000000000 65535 f \n")
        for off in offsets:
            buf.write(f"{off:010d} 00000 n \n".encode())
        buf.write(
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode()
        )
        return buf.getvalue()


def invoice_pdf(
    invoice_number: str,
    client_name: str,
    invoice_date: date,
    due_date: date,
    status: str,
    items: list[dict],
    subtotal: Decimal,
    tax_percent: Decimal,
    tax_amount: Decimal,
    total: Decimal,
    paid_amount: Decimal,
    notes: str | None = None,
    terms: str | None = None,
) -> bytes:
    pdf = PdfBuilder()
    pdf.fixed(MARGIN, MARGIN, STUDIO_NAME, 16, bold=True)
    y = MARGIN + 20
    for line in STUDIO_ADDRESS_LINES:
        pdf.fixed(MARGIN, y, line, 9)
        y += 13
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN, "INVOICE", 20, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN + 26, f"No: {invoice_number}", 10, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN + 39, f"Date: {invoice_date.isoformat()}", 10)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN + 52, f"Due: {due_date.isoformat()}", 10)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN + 65, f"Status: {status.upper()}", 10, bold=True)

    y += 8
    pdf.hline(y)
    y += 24
    pdf.text(MARGIN, "BILLED TO", 9, bold=True)
    pdf.text(MARGIN, client_name, 11, bold=True)
    y = pdf.y + 12

    header_y = y
    pdf.fixed(MARGIN, header_y, "DESCRIPTION", 9, bold=True)
    pdf.fixed(MARGIN + 300, header_y, "QTY", 9, bold=True)
    pdf.fixed(MARGIN + 360, header_y, "RATE", 9, bold=True)
    pdf.fixed(MARGIN + 440, header_y, "AMOUNT", 9, bold=True)
    pdf.hline(header_y + 16)
    pdf.y = header_y + 28
    for item in items:
        pdf.text(MARGIN, str(item.get("description", "")), 9, width=280)
        pdf.fixed(MARGIN + 300, pdf.y, f"{item.get('quantity', 0):.2f}", 9)
        pdf.fixed(MARGIN + 360, pdf.y, f"{item.get('rate', 0):,.2f}", 9)
        pdf.fixed(MARGIN + 440, pdf.y, f"{item.get('amount', 0):,.2f}", 9)
        pdf.y += 16

    pdf.hline(pdf.y)
    pdf.y += 8
    pdf.fixed(MARGIN + 360, pdf.y, "Subtotal", 9)
    pdf.fixed(MARGIN + 440, pdf.y, f"{subtotal:,.2f}", 9, bold=True)
    pdf.y += 16
    pdf.fixed(MARGIN + 360, pdf.y, f"Tax ({tax_percent:g}%)", 9)
    pdf.fixed(MARGIN + 440, pdf.y, f"{tax_amount:,.2f}", 9, bold=True)
    pdf.y += 16
    pdf.fixed(MARGIN + 360, pdf.y, "Total", 10, bold=True)
    pdf.fixed(MARGIN + 440, pdf.y, f"{total:,.2f}", 10, bold=True)
    pdf.y += 16
    pdf.fixed(MARGIN + 360, pdf.y, "Paid", 9)
    pdf.fixed(MARGIN + 440, pdf.y, f"{paid_amount:,.2f}", 9)
    pdf.y += 16
    pdf.fixed(MARGIN + 360, pdf.y, "Balance Due", 10, bold=True)
    pdf.fixed(MARGIN + 440, pdf.y, f"{total - paid_amount:,.2f}", 10, bold=True)

    if notes or terms:
        pdf.y += 24
        if notes:
            pdf.text(MARGIN, "NOTES", 9, bold=True)
            pdf.text(MARGIN, notes, 9, width=PAGE_W - 2 * MARGIN)
        if terms:
            pdf.text(MARGIN, "TERMS", 9, bold=True)
            pdf.text(MARGIN, terms, 9, width=PAGE_W - 2 * MARGIN)

    pdf.y = PAGE_H - MARGIN - 16
    pdf.hline(pdf.y)
    pdf.fixed(MARGIN, pdf.y + 8, "Thank you for your business.", 8)
    pdf.fixed(MARGIN, pdf.y + 20, "Generated by StudioERP", 8)
    return pdf.render()


def site_visit_pdf(
    project_code: str,
    project_name: str,
    visit_date,
    purpose: str | None,
    location: str | None,
    notes: str | None,
    attendance_notes: str | None,
    photos: list[dict],
) -> bytes:
    pdf = PdfBuilder()
    pdf.fixed(MARGIN, MARGIN, STUDIO_NAME, 14, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN, "SITE VISIT REPORT", 14, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN + 20, f"Date: {visit_date.isoformat()}", 9)
    pdf.hline(MARGIN + 36)
    pdf.text(MARGIN, "PROJECT", 9, bold=True)
    pdf.text(MARGIN, f"{project_code}  |  {project_name}", 11, bold=True)
    pdf.y += 14
    pdf.text(MARGIN, "PURPOSE", 9, bold=True)
    pdf.text(MARGIN, purpose or "—", 10, width=PAGE_W - 2 * MARGIN)
    if location:
        pdf.text(MARGIN, "LOCATION", 9, bold=True)
        pdf.text(MARGIN, location, 10, width=PAGE_W - 2 * MARGIN)
    if notes:
        pdf.text(MARGIN, "NOTES", 9, bold=True)
        pdf.text(MARGIN, notes, 10, width=PAGE_W - 2 * MARGIN)
    if attendance_notes:
        pdf.text(MARGIN, "ATTENDANCE", 9, bold=True)
        pdf.text(MARGIN, attendance_notes, 10, width=PAGE_W - 2 * MARGIN)
    if photos:
        pdf.y += 10
        pdf.text(MARGIN, f"PHOTOS ({len(photos)})", 9, bold=True)
        for photo in photos:
            caption = photo.get("caption") or "photo"
            pdf.text(MARGIN, f"• {caption} — {photo.get('file_path', '')}", 9, width=PAGE_W - 2 * MARGIN)
    pdf.y = PAGE_H - MARGIN - 16
    pdf.hline(pdf.y)
    pdf.fixed(MARGIN, pdf.y + 20, "Generated by StudioERP", 8)
    return pdf.render()


def payslip_pdf(
    employee_name: str,
    employee_id: str,
    designation: str,
    month_label: str,
    working_days: int,
    gross_salary: Decimal,
    deductions: Decimal,
    net_pay: Decimal,
) -> bytes:
    pdf = PdfBuilder()
    pdf.fixed(MARGIN, MARGIN, STUDIO_NAME, 14, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN, "PAYSLIP", 16, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 120, MARGIN + 20, f"Period: {month_label}", 9)
    pdf.hline(MARGIN + 36)
    y = MARGIN + 56
    pdf.text(MARGIN, "EMPLOYEE", 9, bold=True)
    pdf.text(MARGIN, employee_name, 11, bold=True)
    pdf.text(MARGIN, f"{employee_id}  |  {designation or 'N/A'}", 9)
    y = pdf.y + 16
    pdf.fixed(MARGIN, y, "Working days", 10)
    pdf.fixed(PAGE_W - MARGIN - 140, y, str(working_days), 10, bold=True)
    y += 18
    pdf.fixed(MARGIN, y, "Gross salary", 10)
    pdf.fixed(PAGE_W - MARGIN - 140, y, f"{gross_salary:,.2f}", 10, bold=True)
    y += 18
    pdf.fixed(MARGIN, y, "Deductions", 10)
    pdf.fixed(PAGE_W - MARGIN - 140, y, f"-{deductions:,.2f}", 10)
    y += 18
    pdf.fixed(MARGIN, y, "Net pay", 12, bold=True)
    pdf.fixed(PAGE_W - MARGIN - 140, y, f"{net_pay:,.2f}", 12, bold=True)
    pdf.hline(y + 18)
    pdf.fixed(MARGIN, y + 28, "Generated by StudioERP", 8)
    return pdf.render()
