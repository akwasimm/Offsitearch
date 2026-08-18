"""Generate unique 6-digit passwords for all existing users in Supabase."""
import asyncio
import os
import sys
from pathlib import Path

project_root = Path(__file__).resolve().parent.parent.parent
backend_dir = Path(__file__).resolve().parent.parent

sys.path.insert(0, str(backend_dir))

from dotenv import load_dotenv

load_dotenv(project_root / ".env", override=False)

import asyncpg
from app.core.security import generate_numeric_password, hash_password


async def main():
    url = os.environ["DATABASE_URL"]
    url = url.replace("postgresql+asyncpg://", "postgresql://")
    conn = await asyncpg.connect(url)

    rows = await conn.fetch("SELECT id, name, email FROM users ORDER BY id")
    print(f"\nFound {len(rows)} users. Generating unique passwords...\n")

    passwords_used: set[str] = set()
    updates: list[tuple[str, int]] = []
    password_list: list[str] = []

    for row in rows:
        while True:
            pwd = generate_numeric_password()
            if pwd not in passwords_used:
                passwords_used.add(pwd)
                password_list.append(pwd)
                break
        pwd_hash = hash_password(pwd)
        updates.append((pwd_hash, row["id"]))

    for pwd_hash, uid in updates:
        await conn.execute("UPDATE users SET password_hash = $1 WHERE id = $2", pwd_hash, uid)

    print(f"Updated {len(updates)} users.\n")
    print(f"{'ID':<5} {'Name':<25} {'Login Email':<35} {'Password'}")
    print("-" * 75)
    for row, pwd in zip(rows, password_list):
        print(f"{row['id']:<5} {row['name']:<25} {row['email']:<35} {pwd}")

    await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
