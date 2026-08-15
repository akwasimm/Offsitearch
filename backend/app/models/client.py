from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import Enum as SAEnum

from app.db.base import Base, TimestampMixin
from app.utils.enums import ClientType, CommunicationType


class Client(TimestampMixin, Base):
    __tablename__ = "clients"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    client_type: Mapped[ClientType] = mapped_column(
        SAEnum(ClientType, native_enum=False, length=20), default=ClientType.INDIVIDUAL
    )
    company_name: Mapped[str | None] = mapped_column(String(200))
    contact_person: Mapped[str | None] = mapped_column(String(120))
    phone: Mapped[str | None] = mapped_column(String(20))
    phone_secondary: Mapped[str | None] = mapped_column(String(20))
    email: Mapped[str | None] = mapped_column(String(255))
    address: Mapped[str | None] = mapped_column(Text)
    gst_number: Mapped[str | None] = mapped_column(String(20))
    pan_number: Mapped[str | None] = mapped_column(String(20))
    source: Mapped[str | None] = mapped_column(String(40))
    referred_by: Mapped[int | None] = mapped_column(ForeignKey("clients.id"))
    budget_range: Mapped[str | None] = mapped_column(String(40))
    interest: Mapped[str | None] = mapped_column(String(120))
    notes: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    referred_client = relationship("Client", remote_side=[id], foreign_keys=[referred_by])
    projects = relationship("Project", back_populates="client", cascade="all, delete-orphan")
    communications = relationship(
        "ClientCommunication",
        back_populates="client",
        cascade="all, delete-orphan",
        order_by="ClientCommunication.occurred_at.desc()",
    )


class ClientCommunication(Base):
    __tablename__ = "client_communications"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    client_id: Mapped[int] = mapped_column(ForeignKey("clients.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    type: Mapped[CommunicationType] = mapped_column(
        SAEnum(CommunicationType, native_enum=False, length=20)
    )
    subject: Mapped[str | None] = mapped_column(String(200))
    notes: Mapped[str | None] = mapped_column(Text)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    client = relationship("Client", back_populates="communications")
    user = relationship("User")
