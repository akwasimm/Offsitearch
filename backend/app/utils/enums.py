from enum import Enum


class UserRole(str, Enum):
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    PROJECT_LEAD = "project_lead"
    EMPLOYEE = "employee"
    INTERN = "intern"
    CLIENT = "client"


class EmploymentType(str, Enum):
    FULL_TIME = "full_time"
    PART_TIME = "part_time"
    CONTRACT = "contract"
    INTERNSHIP = "internship"


class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    HALF_DAY = "half_day"
    WORK_FROM_HOME = "work_from_home"
    ON_LEAVE = "on_leave"


class AttendanceMethod(str, Enum):
    WEB = "web"
    MANUAL = "manual"
    QR = "qr"
    GPS = "gps"
    IP = "ip"
