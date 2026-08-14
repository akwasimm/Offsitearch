from pydantic import BaseModel, ConfigDict, EmailStr


class UserBriefOut(BaseModel):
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
