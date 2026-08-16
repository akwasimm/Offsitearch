class AuthError(Exception):
    """Raised when authentication/authorization fails."""

    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class AttendanceError(Exception):
    """Raised when an attendance operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class LeaveError(Exception):
    """Raised when a leave operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class EmployeeError(Exception):
    """Raised when an HR/employee operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class ProjectError(Exception):
    """Raised when a project operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class ClientError(Exception):
    """Raised when a client/CRM operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class TaskError(Exception):
    """Raised when a task operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class TimesheetError(Exception):
    """Raised when a timesheet operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class DocumentError(Exception):
    """Raised when a document operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class FinanceError(Exception):
    """Raised when a finance operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class PayrollError(Exception):
    """Raised when a payroll operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class VendorError(Exception):
    """Raised when a vendor/procurement operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class SettingsError(Exception):
    """Raised when a settings/admin operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class MeetingError(Exception):
    """Raised when a meeting/scheduling operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class SiteVisitError(Exception):
    """Raised when a site-visit operation violates business rules."""

    def __init__(self, message: str, status_code: int = 409) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)
