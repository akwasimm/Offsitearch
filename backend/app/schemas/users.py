from datetime import date

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.utils.enums import UserRole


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
