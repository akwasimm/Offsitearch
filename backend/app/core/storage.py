import logging
from abc import ABC, abstractmethod
from pathlib import Path

from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageBackend(ABC):
    @abstractmethod
    async def upload(self, path: str, content: bytes, content_type: str = "application/octet-stream") -> str:
        """Upload file and return the storage path/key."""
        ...

    @abstractmethod
    async def download(self, path: str) -> bytes:
        """Download file content."""
        ...

    @abstractmethod
    async def delete(self, path: str) -> bool:
        """Delete a file. Returns True if deleted."""
        ...

    @abstractmethod
    async def exists(self, path: str) -> bool:
        """Check if file exists."""
        ...


class LocalStorage(StorageBackend):
    def __init__(self, base_dir: str | Path | None = None):
        self.base_dir = Path(base_dir or settings.upload_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)

    async def upload(self, path: str, content: bytes, content_type: str = "application/octet-stream") -> str:
        full_path = self.base_dir / path
        full_path.parent.mkdir(parents=True, exist_ok=True)
        full_path.write_bytes(content)
        return path

    async def download(self, path: str) -> bytes:
        full_path = self.base_dir / path
        return full_path.read_bytes()

    async def delete(self, path: str) -> bool:
        full_path = self.base_dir / path
        if full_path.exists():
            full_path.unlink()
            return True
        return False

    async def exists(self, path: str) -> bool:
        return (self.base_dir / path).exists()


class SupabaseStorage(StorageBackend):
    def __init__(self):
        from supabase import create_client

        self.client = create_client(settings.supabase_url, settings.supabase_key)
        self.bucket = settings.supabase_storage_bucket

    async def upload(self, path: str, content: bytes, content_type: str = "application/octet-stream") -> str:
        self.client.storage.from_(self.bucket).upload(path, content, {"content-type": content_type})
        return path

    async def download(self, path: str) -> bytes:
        return self.client.storage.from_(self.bucket).download(path)

    async def delete(self, path: str) -> bool:
        try:
            self.client.storage.from_(self.bucket).remove([path])
            return True
        except Exception:
            logger.exception("Failed to delete %s from Supabase", path)
            return False

    async def exists(self, path: str) -> bool:
        try:
            self.client.storage.from_(self.bucket).list(str(Path(path).parent))
            return True
        except Exception:
            return False


def get_storage() -> StorageBackend:
    """Return the appropriate storage backend based on config."""
    if settings.supabase_url and settings.supabase_key:
        return SupabaseStorage()
    return LocalStorage()
