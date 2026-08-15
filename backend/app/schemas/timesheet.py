from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class TimesheetEntryIn(BaseModel):
    id: int | None = None
    project_id: int | None = None
    task_id: int | None = None
    date: date
    hours: Decimal = Field(ge=0, le=24)
    description: str | None = None


class TimesheetEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    timesheet_id: int
    project_id: int | None
    project_name: str | None = None
    task_id: int | None
    task_title: str | None = None
    date: date
    hours: Decimal
    description: str | None


class TimesheetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    user_name: str | None = None
    week_start: date
    status: str
    submitted_at: datetime | None
    approved_by: int | None
    approved_at: datetime | None
    rejection_reason: str | None
    total_hours: Decimal = Decimal("0")
    entries: list[TimesheetEntryOut] = []


class TimesheetSubmitIn(BaseModel):
    entries: list[TimesheetEntryIn] = []
    submit: bool = False
