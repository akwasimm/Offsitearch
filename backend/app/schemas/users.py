from datetime import date
import re

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.utils.enums import UserRole

_PASSWORD_RE = re.compile(r"^(?=.*[A-Za-z])(?=.*\d).{8,128}$")


def _validate_password(value: str) -> str:
    if not _PASSWORD_RE.match(value):
        raise ValueError("Password must be 8-128 characters and include at least one letter and one number")
    return value


class UserCreateIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: UserRole = UserRole.EMPLOYEE
    department_id: int | None = None
    designation: str | None = Field(default=None, max_length=120)
    employee_id: str | None = Field(default=None, max_length=20)
    phone: str | None = Field(default=None, max_length=20)
    date_of_joining: date | None = None

    @field_validator("password")
    @classmethod
    def _password_strength(cls, value: str) -> str:
        return _validate_password(value)


class UserUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=8, max_length=128)
    role: UserRole | None = None
    department_id: int | None = None
    designation: str | None = Field(default=None, max_length=120)
    employee_id: str | None = Field(default=None, max_length=20)
    phone: str | None = Field(default=None, max_length=20)
    is_active: bool | None = None

    @field_validator("password")
    @classmethod
    def _password_strength(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return _validate_password(value)


class UserBriefOut(BaseModel):
    id: int
    employee_id: str | None
    name: str
    email: EmailStr
    role: str
    department_id: int | None
    department: str | None
    designation: str | None
    is_active: bool


class UserAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str | None
    name: str
    email: EmailStr
    role: str
    department_id: int | None
    department: str | None
    designation: str | None
    is_active: bool
    phone: str | None = None
    date_of_joining: date | None = None
