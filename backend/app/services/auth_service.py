"""Authentication service.

Handles user login, JWT token creation and refresh, and logout.
"""

from datetime import datetime, timezone

from jwt import PyJWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.models import RefreshToken, User
from app.repositories.user_repository import (
    refresh_token_repository,
    user_repository,
)
from app.utils.errors import AuthError
from app.utils.shared import utc_now


def _role_value(role: str | object) -> str:
    return role.value if hasattr(role, "value") else str(role)


async def authenticate(db: AsyncSession, email: str, password: str) -> User:
    user = await user_repository.get_by_email(db, email)
    if not user or not verify_password(password, user.password_hash):
        raise AuthError("Incorrect email or password")
    if not user.is_active:
        raise AuthError("Account is deactivated")
    return user


async def issue_tokens(db: AsyncSession, user: User) -> dict[str, str]:
    access = create_access_token(user.id, _role_value(user.role))
    refresh, jti, expires_at = create_refresh_token(user.id)
    db.add(
        RefreshToken(
            user_id=user.id,
            jti=jti,
            expires_at=expires_at,
        )
    )
    await db.commit()
    return {"access_token": access, "refresh_token": refresh}


async def rotate_refresh(db: AsyncSession, refresh_token: str) -> dict[str, str]:
    try:
        payload = decode_token(refresh_token)
    except PyJWTError as exc:
        raise AuthError("Invalid refresh token") from exc

    if payload.get("type") != "refresh":
        raise AuthError("Invalid token type")

    jti = payload.get("jti")
    if not jti:
        raise AuthError("Invalid refresh token")

    stored = await refresh_token_repository.get_by_jti(db, jti)
    if stored is None or stored.revoked:
        raise AuthError("Refresh token has been revoked")
    if stored.expires_at.replace(tzinfo=stored.expires_at.tzinfo or timezone.utc) < utc_now():
        raise AuthError("Refresh token has expired")

    user = await user_repository.get(db, int(payload["sub"]))
    if user is None or not user.is_active:
        raise AuthError("User not found or deactivated")

    stored.revoked = True
    tokens = await issue_tokens(db, user)
    return tokens


async def get_user_from_token(db: AsyncSession, refresh_token: str) -> User | None:
    try:
        payload = decode_token(refresh_token)
    except PyJWTError:
        return None
    if payload.get("type") != "refresh":
        return None
    return await user_repository.get(db, int(payload["sub"]))


async def revoke_refresh(db: AsyncSession, refresh_token: str) -> None:
    try:
        payload = decode_token(refresh_token)
    except PyJWTError:
        return
    if payload.get("type") != "refresh":
        return
    jti = payload.get("jti")
    if not jti:
        return
    stored = await refresh_token_repository.get_by_jti(db, jti)
    if stored is not None:
        stored.revoked = True
        await db.commit()
