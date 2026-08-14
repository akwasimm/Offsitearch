from datetime import date

from sqlalchemy import Date, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class SalaryComponent(TimestampMixin, Base):
    __tablename__ = "salary_components"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, index=True)
    ctc_annual: Mapped[float] = mapped_column(Numeric(14, 2), default=0)
    basic: Mapped[float] = mapped_column(Numeric(14, 2), default=0)
    hra: Mapped[float] = mapped_column(Numeric(14, 2), default=0)
    special_allowance: Mapped[float] = mapped_column(Numeric(14, 2), default=0)
    pf_deduction: Mapped[float] = mapped_column(Numeric(14, 2), default=0)
    bank_name: Mapped[str | None] = mapped_column(String(120))
    account_number: Mapped[str | None] = mapped_column(String(30))
    ifsc_code: Mapped[str | None] = mapped_column(String(15))
    effective_from: Mapped[date | None] = mapped_column(Date)

    user = relationship("User", back_populates="salary")
