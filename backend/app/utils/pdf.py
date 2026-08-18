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
        self._fill_color = "0 0 0"
        self._stroke_color = "0 0 0"

    def _new_page(self) -> None:
        self.pages.append([])
        self.y = MARGIN

    def _ensure_room(self, needed: float = 36.0) -> None:
        if self.y + needed > PAGE_H - MARGIN:
            self._new_page()

    def set_fill_color(self, r: int, g: int, b: int) -> None:
        """Set fill color (0-255 range)."""
        self._fill_color = f"{r/255:.3f} {g/255:.3f} {b/255:.3f}"

    def set_stroke_color(self, r: int, g: int, b: int) -> None:
        """Set stroke color."""
        self._stroke_color = f"{r/255:.3f} {g/255:.3f} {b/255:.3f}"

    def draw_rect(self, x: float, y: float, w: float, h: float, fill: bool = True, stroke: bool = False) -> None:
        """Draw a rectangle. Coordinates are top-left origin."""
        op = ""
        if fill:
            self.pages[-1].append(f"{self._fill_color} rg")
            op += "f"
        if stroke:
            self.pages[-1].append(f"{self._stroke_color} RG")
            op += "S" if not fill else "B"
        y_pdf = PAGE_H - y - h
        self.pages[-1].append(f"{x:.2f} {y_pdf:.2f} {w:.2f} {h:.2f} re {op}")

    def draw_line(self, x1: float, y1: float, x2: float, y2: float) -> None:
        """Draw a line using the current stroke color."""
        self.pages[-1].append(f"{self._stroke_color} RG")
        self.pages[-1].append(f"{x1:.2f} {PAGE_H - y1:.2f} m {x2:.2f} {PAGE_H - y2:.2f} l S")

    def fixed(self, x: float, y_top: float, value: str, size: float = 10, bold: bool = False) -> None:
        font = "F2" if bold else "F1"
        y_pdf = PAGE_H - y_top
        self.pages[-1].append(
            f"BT /{font} {size:.1f} Tf {x:.1f} {y_pdf:.1f} Td ({_escape_text(value)}) Tj ET"
        )

    def fixed_color(self, x: float, y_top: float, value: str, size: float = 10, bold: bool = False,
                    r: int = 0, g: int = 0, b: int = 0) -> None:
        """Draw text with a specific color."""
        font = "F2" if bold else "F1"
        y_pdf = PAGE_H - y_top
        color = f"{r/255:.3f} {g/255:.3f} {b/255:.3f}"
        self.pages[-1].append(f"{color} rg")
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

    def text_color(self, x: float, value: str, size: float = 10, bold: bool = False, width: float | None = None,
                   r: int = 0, g: int = 0, b: int = 0) -> None:
        """Draw text with a specific color. Does NOT advance pdf.y (use text() for that)."""
        font = "F2" if bold else "F1"
        color = f"{r/255:.3f} {g/255:.3f} {b/255:.3f}"
        lines = _wrap(value, width, size) if width else [value]
        for line in lines:
            y_pdf = PAGE_H - self.y
            self.pages[-1].append(f"{color} rg")
            self.pages[-1].append(
                f"BT /{font} {size:.1f} Tf {x:.1f} {y_pdf:.1f} Td ({_escape_text(line)}) Tj ET"
            )

    def line(self, x1: float, y1: float, x2: float, y2: float, width: float = 0.7) -> None:
        self.pages[-1].append(
            f"{width:.2f} w {x1:.1f} {PAGE_H - y1:.1f} m {x2:.1f} {PAGE_H - y2:.1f} l S"
        )

    def hline(self, y: float, x1: float | None = None, x2: float | None = None) -> None:
        self.line(x1 or MARGIN, y, x2 or (PAGE_W - MARGIN), y)

    def money(self, value: Decimal | float) -> str:
        return f"{Decimal(value):,.2f}"

    def _render_page_numbers(self) -> None:
        """Add 'Page X of Y' to every page footer."""
        total = len(self.pages)
        for i in range(total):
            self.pages[i].append(f"{self._fill_color} rg")
            y_pdf = PAGE_H - (PAGE_H - 24)
            self.pages[i].append(
                f"BT /F1 8.0 Tf {PAGE_W / 2:.1f} {y_pdf:.1f} Td "
                f"({_escape_text(f'Page {i + 1} of {total}')}) Tj ET"
            )

    def render(self) -> bytes:
        self._render_page_numbers()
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


async def _get_studio_info(db) -> dict:
    """Read studio/company profile from the settings table."""
    from app.models import Setting
    from sqlalchemy import select
    result = await db.execute(
        select(Setting).where(Setting.group == "company", Setting.key == "profile")
    )
    setting = result.scalar_one_or_none()
    return setting.value if setting else {
        "name": STUDIO_NAME,
        "address": list(STUDIO_ADDRESS_LINES),
        "gstin": "29AAAAA0000A1Z5",
    }


# -- Color palette (matches frontend design system) -----------------------------------
_NAVY = (0x26, 0x3B, 0x4D)
_ORANGE = (0xD9, 0x82, 0x2B)
_ROW_ALT = (0xF8, 0xF9, 0xFA)
_WHITE = (0xFF, 0xFF, 0xFF)
_DARK_TEXT = (0x1A, 0x1A, 0x1A)
_MUTED_TEXT = (0x66, 0x66, 0x66)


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
    studio_info: dict | None = None,
) -> bytes:
    # Resolve studio info ---------------------------------------------------------
    info = studio_info or {}
    studio_name = info.get("name", STUDIO_NAME)
    address_lines = info.get("address", list(STUDIO_ADDRESS_LINES))
    gstin = info.get("gstin", "29AAAAA0000A1Z5")

    pdf = PdfBuilder()

    # -- Header bar (navy background) ---------------------------------------------
    pdf.set_fill_color(*_NAVY)
    pdf.draw_rect(0, 0, PAGE_W, 72, fill=True)
    pdf.set_fill_color(*_WHITE)
    pdf.fixed_color(MARGIN, 16, "INVOICE", 22, bold=True, r=255, g=255, b=255)
    pdf.fixed_color(PAGE_W - MARGIN - 160, 16, invoice_number, 12, bold=True, r=255, g=255, b=255)
    pdf.fixed_color(PAGE_W - MARGIN - 160, 34, f"Date: {invoice_date.isoformat()}", 9, r=255, g=255, b=255)
    pdf.fixed_color(PAGE_W - MARGIN - 160, 48, f"Due: {due_date.isoformat()}", 9, r=255, g=255, b=255)
    pdf.y = 82

    # -- Company info + status badge ----------------------------------------------
    pdf.set_fill_color(*_DARK_TEXT)
    pdf.fixed(MARGIN, pdf.y, studio_name, 13, bold=True)
    y_addr = pdf.y + 16
    for line in address_lines:
        pdf.fixed(MARGIN, y_addr, line, 8)
        y_addr += 11
    pdf.fixed(MARGIN, y_addr, f"GSTIN: {gstin}", 8)

    # Status badge (right-aligned)
    pdf.set_fill_color(*_NAVY)
    badge_x = PAGE_W - MARGIN - 80
    pdf.draw_rect(badge_x, pdf.y - 2, 80, 20, fill=True)
    pdf.fixed_color(badge_x + 8, pdf.y, status.upper(), 9, bold=True, r=255, g=255, b=255)

    pdf.y = max(y_addr + 16, pdf.y + 28)

    # -- Billed To ----------------------------------------------------------------
    pdf.text(MARGIN, "BILL TO", 8, bold=True)
    pdf.set_fill_color(*_DARK_TEXT)
    pdf.text(MARGIN, client_name, 11, bold=True)
    pdf.y += 16

    # -- Table header (navy bar) --------------------------------------------------
    table_x = MARGIN
    col_desc = MARGIN
    col_qty = MARGIN + 300
    col_rate = MARGIN + 370
    col_amount = MARGIN + 440
    table_w = PAGE_W - 2 * MARGIN
    row_h = 22

    pdf.set_fill_color(*_NAVY)
    pdf.draw_rect(table_x, pdf.y - 4, table_w, row_h, fill=True)
    pdf.fixed_color(col_desc + 4, pdf.y, "DESCRIPTION", 8, bold=True, r=255, g=255, b=255)
    pdf.fixed_color(col_qty, pdf.y, "QTY", 8, bold=True, r=255, g=255, b=255)
    pdf.fixed_color(col_rate, pdf.y, "RATE", 8, bold=True, r=255, g=255, b=255)
    pdf.fixed_color(col_amount, pdf.y, "AMOUNT", 8, bold=True, r=255, g=255, b=255)
    pdf.y += row_h + 4

    # -- Line items (alternating rows) -------------------------------------------
    for idx, item in enumerate(items):
        line_start_y = pdf.y
        # Measure height by drawing description text
        pdf.text(col_desc + 4, str(item.get("description", "")), 9, width=280)
        line_end_y = pdf.y
        row_height = max(line_end_y - line_start_y, 18)

        # Draw alternating row background
        if idx % 2 == 0:
            pdf.set_fill_color(*_ROW_ALT)
            pdf.draw_rect(table_x, line_start_y - 4, table_w, row_height + 8, fill=True)

        # Re-draw description on top of background
        pdf.text_color(col_desc + 4, str(item.get("description", "")), 9, r=0x1A, g=0x1A, b=0x1A, width=280)
        pdf.fixed_color(col_qty, line_start_y, f"{item.get('quantity', 0):.2f}", 9, r=0x1A, g=0x1A, b=0x1A)
        pdf.fixed_color(col_rate, line_start_y, f"{item.get('rate', 0):,.2f}", 9, r=0x1A, g=0x1A, b=0x1A)
        pdf.fixed_color(col_amount, line_start_y, f"{item.get('amount', 0):,.2f}", 9, r=0x1A, g=0x1A, b=0x1A)
        pdf.y = line_end_y + 4

    # Table bottom border
    pdf.set_stroke_color(*_NAVY)
    pdf.draw_line(table_x, pdf.y, table_x + table_w, pdf.y)
    pdf.y += 16

    # -- Totals section (right-aligned) ------------------------------------------
    totals_x = MARGIN + 280
    label_x = totals_x
    value_x = PAGE_W - MARGIN

    pdf.set_fill_color(*_DARK_TEXT)
    pdf.fixed(label_x, pdf.y, "Subtotal", 9)
    pdf.fixed_color(value_x - 60, pdf.y, f"{subtotal:,.2f}", 9, bold=True, r=0x1A, g=0x1A, b=0x1A)
    pdf.y += 16

    pdf.fixed(label_x, pdf.y, f"Tax ({tax_percent:g}%)", 9)
    pdf.fixed_color(value_x - 60, pdf.y, f"{tax_amount:,.2f}", 9, bold=True, r=0x1A, g=0x1A, b=0x1A)
    pdf.y += 16

    # Total line
    pdf.set_stroke_color(*_NAVY)
    pdf.draw_line(label_x, pdf.y, value_x, pdf.y)
    pdf.y += 8
    pdf.fixed(label_x, pdf.y, "Total", 10, bold=True)
    pdf.fixed_color(value_x - 60, pdf.y, f"{total:,.2f}", 10, bold=True, r=0x1A, g=0x1A, b=0x1A)
    pdf.y += 18

    pdf.fixed(label_x, pdf.y, "Paid", 9)
    pdf.fixed_color(value_x - 60, pdf.y, f"{paid_amount:,.2f}", 9, r=0x1A, g=0x1A, b=0x1A)
    pdf.y += 18

    # -- Balance Due (orange highlight) -------------------------------------------
    balance = total - paid_amount
    pdf.set_fill_color(*_ORANGE)
    pdf.draw_rect(label_x - 8, pdf.y - 4, table_w - 260, 26, fill=True)
    pdf.fixed_color(label_x, pdf.y, "BALANCE DUE", 10, bold=True, r=255, g=255, b=255)
    pdf.fixed_color(value_x - 60, pdf.y, f"{balance:,.2f}", 10, bold=True, r=255, g=255, b=255)
    pdf.y += 30

    # -- Notes / Terms ------------------------------------------------------------
    if notes or terms:
        pdf.y += 12
        if notes:
            pdf.text_color(MARGIN, "NOTES", 8, bold=True, r=0x66, g=0x66, b=0x66)
            pdf.text(MARGIN, notes, 9, width=PAGE_W - 2 * MARGIN)
        if terms:
            pdf.text_color(MARGIN, "TERMS", 8, bold=True, r=0x66, g=0x66, b=0x66)
            pdf.text(MARGIN, terms, 9, width=PAGE_W - 2 * MARGIN)

    # -- Footer -------------------------------------------------------------------
    footer_y = PAGE_H - MARGIN - 20
    pdf.set_stroke_color(*_NAVY)
    pdf.draw_line(MARGIN, footer_y, PAGE_W - MARGIN, footer_y)
    pdf.fixed_color(MARGIN, footer_y + 6, "Thank you for your business.", 8, r=0x66, g=0x66, b=0x66)
    pdf.fixed_color(MARGIN, footer_y + 18, "Generated by StudioERP", 8, r=0x66, g=0x66, b=0x66)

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
