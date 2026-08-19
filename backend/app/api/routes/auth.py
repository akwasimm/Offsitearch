"""Authentication routes.

Endpoints: /auth — login, logout, password change, token refresh. No role requirement for login.
"""
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.security import hash_password, verify_password
from app.core.rate_limit import check_blocked, record_failure, record_success
from app.db.session import get_db
from app.models import User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    LogoutRequest,
    MessageResponse,
    RefreshRequest,
    TokenResponse,
    UserOut,
)
from app.services import auth_service
from app.services.audit_service import log_audit
from app.utils.errors import AuthError

router = APIRouter(prefix="/auth", tags=["auth"])


def _client_key(request: Request) -> str:
    return request.client.host if request.client else "unknown"


@router.post("/login", response_model=TokenResponse, status_code=status.HTTP_200_OK)
async def login(
    request: Request,
    payload: LoginRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> TokenResponse:
    key = _client_key(request)
    blocked, retry = check_blocked(key, settings.login_max_attempts, settings.login_rate_window_seconds)
    if blocked:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Try again later.",
            headers={"Retry-After": str(retry)},
        )

    try:
        user = await auth_service.authenticate(db, payload.email, payload.password)
    except AuthError as exc:
        allowed, retry = record_failure(key, settings.login_max_attempts, settings.login_rate_window_seconds)
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many failed login attempts. Try again later.",
                headers={"Retry-After": str(retry)},
            ) from exc
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=exc.message) from exc

    record_success(key)
    await log_audit(db, user, "login", "auth", entity_id=str(user.id))
    tokens = await auth_service.issue_tokens(db, user)
    return TokenResponse(**tokens, user=UserOut.model_validate(user))


@router.post("/refresh", response_model=TokenResponse)
async def refresh(
    payload: RefreshRequest, db: Annotated[AsyncSession, Depends(get_db)]
) -> TokenResponse:
    try:
        tokens = await auth_service.rotate_refresh(db, payload.refresh_token)
    except AuthError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=exc.message) from exc

    user = await auth_service.get_user_from_token(db, payload.refresh_token)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return TokenResponse(**tokens, user=UserOut.model_validate(user))


@router.post("/logout", response_model=MessageResponse)
async def logout(
    payload: LogoutRequest, db: Annotated[AsyncSession, Depends(get_db)]
) -> MessageResponse:
    await auth_service.revoke_refresh(db, payload.refresh_token)
    await log_audit(db, None, "logout", "auth")
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserOut)
async def me(current_user: Annotated[User, Depends(get_current_user)]) -> UserOut:
    return UserOut.model_validate(current_user)


@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    payload: ChangePasswordRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password",
        )
    current_user.password_hash = hash_password(payload.new_password)
    await db.commit()
    await log_audit(db, current_user, "change_password", "auth", entity_id=str(current_user.id))
    return MessageResponse(message="Password changed successfully")
