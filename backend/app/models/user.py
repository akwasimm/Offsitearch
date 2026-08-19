from datetime import date

from sqlalchemy import Boolean, Date, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import Enum as SAEnum

from app.db.base import Base, TimestampMixin
from app.utils.enums import EmploymentType, UserRole, _enum_values


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    employee_id: Mapped[str | None] = mapped_column(String(20), unique=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    contact_email: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(20))
    name: Mapped[str] = mapped_column(String(120))
    password_hash: Mapped[str] = mapped_column(String(255))
    password_plain: Mapped[str | None] = mapped_column(String(128))
    role: Mapped[UserRole] = mapped_column(
        SAEnum(UserRole, native_enum=False, length=20, values_callable=_enum_values), default=UserRole.EMPLOYEE, index=True
    )
    department_id: Mapped[int | None] = mapped_column(ForeignKey("departments.id"), index=True)
    designation: Mapped[str | None] = mapped_column(String(120))
    reporting_to_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), index=True)
    date_of_joining: Mapped[date | None] = mapped_column(Date)
    date_of_birth: Mapped[date | None] = mapped_column(Date)
    gender: Mapped[str | None] = mapped_column(String(10))
    blood_group: Mapped[str | None] = mapped_column(String(5))
    address: Mapped[str | None] = mapped_column(Text)
    emergency_contact_name: Mapped[str | None] = mapped_column(String(120))
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(20))
    profile_photo: Mapped[str | None] = mapped_column(String(255))
    skills: Mapped[list[str] | None] = mapped_column(ARRAY(String))
    employment_type: Mapped[EmploymentType] = mapped_column(
        SAEnum(EmploymentType, native_enum=False, length=20, values_callable=_enum_values), default=EmploymentType.FULL_TIME
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)

    department = relationship("Department", back_populates="members", foreign_keys=[department_id])
    reports_to = relationship("User", remote_side=[id])
    leave_balances = relationship(
        "LeaveBalance", back_populates="user", cascade="all, delete-orphan"
    )
    leaves = relationship("Leave", back_populates="user", foreign_keys="Leave.user_id")
    documents = relationship(
        "EmployeeDocument",
        back_populates="user",
        foreign_keys="EmployeeDocument.user_id",
        cascade="all, delete-orphan",
    )
    salary = relationship(
        "SalaryComponent", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
