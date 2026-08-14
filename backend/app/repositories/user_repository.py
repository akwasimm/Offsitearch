from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import RefreshToken, User


class UserRepository:
    async def get_by_email(self, db: AsyncSession, email: str) -> User | None:
        result = await db.execute(select(User).where(User.email == email.lower()))
        return result.scalar_one_or_none()

    async def get(self, db: AsyncSession, user_id: int) -> User | None:
        return await db.get(User, user_id)


class RefreshTokenRepository:
    async def get_by_jti(self, db: AsyncSession, jti: str) -> RefreshToken | None:
        result = await db.execute(select(RefreshToken).where(RefreshToken.jti == jti))
        return result.scalar_one_or_none()


user_repository = UserRepository()
refresh_token_repository = RefreshTokenRepository()
