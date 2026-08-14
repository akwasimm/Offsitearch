# 🧰 Tech Stack

Chosen for an **architecture studio ERP**: pragmatic, proven, fast to build, and easy for a small team to maintain. All major components are production-proven in similar FastAPI + React ERP systems.

---

## 1. Backend — Python 3.12 + FastAPI

| Component | Choice | Version | Why |
|-----------|--------|---------|-----|
| Language | Python | 3.12 | Modern typing, match statements, fast; huge ecosystem |
| Web framework | FastAPI | 0.115+ | Async-native, auto OpenAPI docs, Pydantic v2 integration, high performance |
| ORM | SQLAlchemy | 2.0+ | Mature, supports async/sync, explicit control, standard for Python ERP backends |
| Migrations | Alembic | 1.13+ | Industry-standard schema versioning; non-destructive upgrades |
| Validation/settings | Pydantic | 2.x | Data contracts + `Settings` from env vars |
| PostgreSQL driver | psycopg | 3.1+ | Fast, modern, supports both sync and async |
| Auth | python-jose + passlib(bcrypt) | latest | JWT access/refresh tokens, bcrypt password hashing |
| File uploads | python-multipart + local storage | — | Handles multipart; swap to S3/MinIO later |
| PDF generation | ReportLab (or WeasyPrint) | — | Invoice/report PDFs without a browser engine |
| Excel export | openpyxl | — | `.xlsx` report exports |
| CSV | stdlib `csv` | — | Attendance bulk exports |
| HTTP client | httpx | 0.27+ | Tests + future integrations |
| Testing | pytest + httpx AsyncClient | — | Unit + integration test suite |
| Lint/format | ruff (lint + format) | latest | Fast, single tool; mypy optional later |
| Task queue (later) | Celery + Redis | — | Async reports, email reminders, notifications |

> **Async or sync?** FastAPI supports both. Recommendation: **sync SQLAlchemy + `ThreadPool`** for simplicity in a CRUD-heavy ERP, OR **async SQLAlchemy** if you want the async stack end-to-end. Both are supported by this architecture; pick one and stay consistent. Default in this project: **async (asyncpg) in prod templates, sync for simplicity is acceptable** — commit to one in Sprint 0.

### `requirements.txt` (starter)
```
fastapi==0.115.*
uvicorn[standard]==0.30.*
sqlalchemy[asyncio]==2.0.*
psycopg[binary]==3.1.*
alembic==1.13.*
pydantic==2.*
pydantic-settings==2.*
python-jose[cryptography]==3.3.*
passlib[bcrypt]==1.7.*
python-multipart==0.0.*
httpx==0.27.*
reportlab==4.*
openpyxl==3.1.*
pytest==8.*
ruff==0.*
```

---

## 2. Frontend — React 18 + TypeScript + Vite + Tailwind

| Component | Choice | Version | Why |
|-----------|--------|---------|-----|
| Framework | React | 18.x | Largest ecosystem; team familiarity |
| Language | TypeScript | 5.x | Catches contract bugs against the API |
| Build tool | Vite | 5.x | Instant HMR, fast prod builds, first-class React support |
| Styling | Tailwind CSS | 3.4+ | Utility-first, fast iteration, design-system friendly |
| UI primitives | shadcn/ui (Radix + Tailwind) | latest | Accessible, copy-in components; no bloat |
| Routing | React Router | 6.x | Standard SPA routing |
| Server state | TanStack Query | 5.x | Caching, retries, invalidation — kills boilerplate |
| Client state | Zustand | 4.x | Minimal global state (auth, UI toggles) |
| Forms | React Hook Form + Zod | latest | Fast forms, schema validation mirroring backend |
| HTTP | Axios | 1.x | Interceptors for token refresh, unified errors |
| Charts | Recharts | 2.x | React-native, declarative; covers dashboard needs |
| Tables | TanStack Table | 8.x | Sortable/filterable/paginated data grids |
| Date pickers | react-day-picker / date-fns | latest | Calendar views for attendance |
| Icons | lucide-react | latest | Consistent, lightweight |
| Drag & drop | @hello-pangea/dnd | latest | Kanban boards (tasks, projects) |

> **Plain CSS vs Tailwind?** The user asked for "react css" with Tailwind allowed — **Tailwind is recommended** for speed and consistency. If the client wants a hand-rolled CSS approach, keep the same component structure and swap Tailwind utilities for CSS modules. The design tokens (colors, spacing) in `styles/` stay identical either way.

---

## 3. Database — PostgreSQL 16

- Primary relational store. Everything (attendance, HR, projects, finance) is relational — Postgres is the right call.
- Extensions we can use: **`pg_trgm`** (fuzzy search on names), **`citext`** (case-insensitive emails), **`uuid-ossp`** (UUID PKs).
- Full schema: [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md).

---

## 4. Infrastructure — Docker & Compose

| Piece | Role |
|-------|------|
| `postgres:16-alpine` | Database container |
| Backend image (python:3.12-slim) | Runs Alembic migrations on start + uvicorn |
| Frontend image (node:22-alpine → nginx) | Dev: Vite HMR · Prod: static build behind Nginx |
| Named volumes | `pgdata` (DB), `uploads` (files), `node_modules` |
| Healthchecks | Backend waits for DB healthy; frontend waits for backend |

Full setup + commands: [DOCKER.md](./DOCKER.md)

---

## 5. Environment Variables (`.env.example`)

```ini
# ── Postgres ─────────────────────────────
POSTGRES_USER=studio
POSTGRES_PASSWORD=studio_dev_password
POSTGRES_DB=studio_erp
DATABASE_URL=postgresql+asyncpg://studio:studio_dev_password@db:5432/studio_erp

# ── Backend ─────────────────────────────
SECRET_KEY=change-me-in-production
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
ENVIRONMENT=development
DEBUG=true

# ── Frontend ────────────────────────────
VITE_API_BASE_URL=/api/v1
VITE_APP_NAME=StudioERP

# ── Ports ───────────────────────────────
BACKEND_PORT=8000
FRONTEND_PORT=5173
POSTGRES_PORT=5432
```

---

## 6. Versioning & Upgrade Policy

- Pin exact minor versions (`==`) in `requirements.txt` and `package.json` for reproducible builds.
- Alembic owns all schema changes — never `create_all()` in production.
- Renovate/Dependabot for dependency updates once in a git repo.
