# 🗄️ Database Schema

PostgreSQL 16, managed with Alembic migrations. All timestamps stored in **UTC**. Primary keys are `BIGSERIAL` unless noted. All master-data tables support soft delete (`is_active BOOLEAN DEFAULT true`).

---

## 1. ERD Overview

```mermaid
erDiagram
    USERS ||--o{ ATTENDANCE : has
    USERS ||--o{ LEAVES : requests
    USERS ||--o{ TIMESHEETS : submits
    USERS ||--o{ TASKS : assigned
    USERS ||--o{ TASKS : assigns
    USERS }o--o{ DEPARTMENTS : belongs_to
    USERS ||--o{ NOTIFICATIONS : receives

    CLIENTS ||--o{ PROJECTS : commissions
    PROJECTS ||--o{ PROJECT_TEAM : has
    USERS ||--o{ PROJECT_TEAM : part_of
    PROJECTS ||--o{ PROJECT_PHASES : has
    PROJECTS ||--o{ TASKS : contains
    PROJECTS ||--o{ DOCUMENTS : owns
    PROJECTS ||--o{ INVOICES : bills
    PROJECTS ||--o{ EXPENSES : incurs
    PROJECTS ||--o{ SITE_VISITS : logs

    INVOICES ||--o{ INVOICE_ITEMS : contains
    TIMESHEETS ||--o{ TIMESHEET_ENTRIES : details
```

---

## 2. Enum Types

```sql
user_role        = 'super_admin','admin','project_lead','employee','intern','client'
employment_type  = 'full_time','part_time','contract','internship'
attendance_status= 'present','absent','late','half_day','work_from_home','on_leave'
attendance_method= 'web','manual','qr','gps','ip'
leave_type       = 'casual','sick','earned','compensatory','maternity','paternity','work_from_home','unpaid'
leave_status     = 'pending','approved','rejected','cancelled'
project_type     = 'residential','commercial','interior','institutional','landscape','urban_planning','renovation','mixed_use'
project_status   = 'draft','concept','design','under_review','in_construction','completed','on_hold','cancelled'
phase_status     = 'not_started','in_progress','completed','delayed'
task_status      = 'todo','in_progress','in_review','done'
task_priority    = 'low','medium','high','urgent'
timesheet_status = 'draft','submitted','approved','rejected'
invoice_status   = 'draft','sent','partial','paid','overdue','cancelled'
expense_status   = 'pending','approved','rejected'
client_type      = 'individual','company','developer','government'
vendor_category  = 'contractor','material_supplier','consultant','printing','photographer','other'
payment_method   = 'bank_transfer','upi','cash','cheque','card'
```

---

## 3. Tables

### 3.1 Users & HR

```sql
users (
  id               BIGSERIAL PK
  employee_id      VARCHAR(20) UNIQUE        -- e.g. ARC-2025-001
  email            CITEXT UNIQUE NOT NULL
  phone            VARCHAR(20)
  name             VARCHAR(120) NOT NULL
  password_hash    VARCHAR(255) NOT NULL
  role             user_role NOT NULL DEFAULT 'employee'
  department_id    BIGINT FK → departments.id
  designation      VARCHAR(120)
  reporting_to_id  BIGINT FK → users.id (nullable)
  date_of_joining  DATE
  date_of_birth    DATE
  gender           VARCHAR(10)
  blood_group      VARCHAR(5)
  address          TEXT
  emergency_contact_name VARCHAR(120)
  emergency_contact_phone VARCHAR(20)
  profile_photo    VARCHAR(255)
  skills           TEXT[]                     -- ['AutoCAD','Revit',...]
  employment_type  employment_type DEFAULT 'full_time'
  is_active        BOOLEAN DEFAULT true
  created_at, updated_at
)

departments (
  id          BIGSERIAL PK
  name        VARCHAR(120) UNIQUE NOT NULL
  head_id     BIGINT FK → users.id
  description TEXT
  is_active   BOOLEAN DEFAULT true
)

employee_documents (
  id          BIGSERIAL PK
  user_id     BIGINT FK → users.id
  doc_type    VARCHAR(40)   -- aadhaar, pan, resume, degree, offer_letter, portfolio
  file_path   VARCHAR(255)
  file_name   VARCHAR(255)
  uploaded_at TIMESTAMP
)

salary_components (
  id          BIGSERIAL PK
  user_id     BIGINT FK → users.id
  ctc_annual  NUMERIC(14,2)
  basic       NUMERIC(14,2)
  hra         NUMERIC(14,2)
  special     NUMERIC(14,2)
  pf          NUMERIC(14,2)
  bank_name   VARCHAR(120)
  account_no  VARCHAR(30)
  effective_from DATE
)
```

### 3.2 Attendance & Leave

```sql
attendance (
  id               BIGSERIAL PK
  user_id          BIGINT FK → users.id
  date             DATE NOT NULL
  check_in_time    TIMESTAMPTZ
  check_out_time   TIMESTAMPTZ
  status           attendance_status NOT NULL DEFAULT 'present'
  late_minutes     INT DEFAULT 0
  total_hours      NUMERIC(5,2) DEFAULT 0
  check_in_method  attendance_method DEFAULT 'web'
  check_in_location VARCHAR(255)   -- IP or GPS label
  notes            TEXT
  marked_by        BIGINT FK → users.id   -- admin for manual entry
  created_at, updated_at
  UNIQUE (user_id, date)                   -- idempotent check-in
)

leave_balance (
  id        BIGSERIAL PK
  user_id   BIGINT FK → users.id
  leave_type leave_type NOT NULL
  year      INT NOT NULL
  allocated NUMERIC(5,2) NOT NULL
  used      NUMERIC(5,2) DEFAULT 0
  remaining NUMERIC(5,2)
  UNIQUE (user_id, leave_type, year)
)

leaves (
  id              BIGSERIAL PK
  user_id         BIGINT FK → users.id
  leave_type      leave_type NOT NULL
  from_date       DATE NOT NULL
  to_date         DATE NOT NULL
  total_days      NUMERIC(5,2)
  half_day_first  BOOLEAN DEFAULT false
  half_day_second BOOLEAN DEFAULT false
  reason          TEXT
  attachment      VARCHAR(255)
  status          leave_status DEFAULT 'pending'
  approved_by     BIGINT FK → users.id
  approved_at     TIMESTAMPTZ
  rejection_reason TEXT
  created_at, updated_at
)

holidays (
  id             BIGSERIAL PK
  name           VARCHAR(120) NOT NULL
  date           DATE NOT NULL
  is_recurring   BOOLEAN DEFAULT false
  applicable_to  VARCHAR(40) DEFAULT 'all'
)
```

### 3.3 Projects

```sql
projects (
  id               BIGSERIAL PK
  project_code     VARCHAR(30) UNIQUE NOT NULL  -- ARC-2025-013
  name             VARCHAR(200) NOT NULL
  description      TEXT
  project_type     project_type NOT NULL
  category         VARCHAR(80)
  client_id        BIGINT FK → clients.id
  location         VARCHAR(255)
  plot_area        NUMERIC(12,2)
  built_up_area    NUMERIC(12,2)
  no_of_floors     VARCHAR(20)
  coordinates      VARCHAR(80)
  budget           NUMERIC(14,2)
  studio_fee       NUMERIC(14,2)
  fee_type         VARCHAR(20)     -- lump_sum | percent | hourly
  fee_percent      NUMERIC(5,2)
  start_date       DATE
  end_date         DATE
  status           project_status DEFAULT 'draft'
  project_lead_id  BIGINT FK → users.id
  priority         VARCHAR(10) DEFAULT 'medium'
  progress_pct     NUMERIC(5,2) DEFAULT 0
  is_active        BOOLEAN DEFAULT true
  created_at, updated_at
)

project_team (
  id         BIGSERIAL PK
  project_id BIGINT FK → projects.id
  user_id    BIGINT FK → users.id
  role       VARCHAR(80)   -- lead, architect, draftsman...
  UNIQUE (project_id, user_id)
)

project_phases (
  id            BIGSERIAL PK
  project_id    BIGINT FK → projects.id
  name          VARCHAR(150) NOT NULL   -- Concept, Schematic, Design Dev...
  order_index   INT NOT NULL
  start_date    DATE
  end_date      DATE
  status        phase_status DEFAULT 'not_started'
  completion_pct NUMERIC(5,2) DEFAULT 0
)

site_visits (
  id            BIGSERIAL PK
  project_id    BIGINT FK → projects.id
  visit_date    DATE NOT NULL
  start_time    TIME
  end_time      TIME
  visited_by    BIGINT[]     -- user ids
  purpose       TEXT
  observations  TEXT
  status        VARCHAR(20)  -- on_track | delayed | issues
  next_visit_date DATE
  report_path   VARCHAR(255)
  created_at, updated_at
)

site_visit_photos (
  id            BIGSERIAL PK
  site_visit_id BIGINT FK → site_visits.id
  file_path     VARCHAR(255)
  caption       TEXT
)
```

### 3.4 Clients

```sql
clients (
  id           BIGSERIAL PK
  name         VARCHAR(200) NOT NULL
  client_type  client_type DEFAULT 'individual'
  company_name VARCHAR(200)
  contact_person VARCHAR(120)
  phone        VARCHAR(20)
  phone_secondary VARCHAR(20)
  email        CITEXT
  address      TEXT
  gst_number   VARCHAR(20)
  pan_number   VARCHAR(20)
  source       VARCHAR(40)     -- referral | website | social | walk_in | other
  referred_by  BIGINT FK → clients.id
  budget_range VARCHAR(40)
  interest     VARCHAR(120)
  notes        TEXT
  is_active    BOOLEAN DEFAULT true
  created_at, updated_at
)

client_communications (
  id         BIGSERIAL PK
  client_id  BIGINT FK → clients.id
  user_id    BIGINT FK → users.id
  type       VARCHAR(20)      -- call | email | meeting | site_visit
  subject    VARCHAR(200)
  notes      TEXT
  occurred_at TIMESTAMPTZ
)
```

### 3.5 Documents

```sql
document_folders (
  id          BIGSERIAL PK
  parent_id   BIGINT FK → document_folders.id
  name        VARCHAR(200) NOT NULL
  project_id  BIGINT FK → projects.id (nullable; null = company-wide)
)

documents (
  id           BIGSERIAL PK
  name         VARCHAR(255) NOT NULL
  file_path    VARCHAR(255) NOT NULL
  file_type    VARCHAR(10)
  file_size    BIGINT
  folder_id    BIGINT FK → document_folders.id
  project_id   BIGINT FK → projects.id
  phase_id     BIGINT FK → project_phases.id
  uploaded_by  BIGINT FK → users.id
  version      INT DEFAULT 1
  description  TEXT
  tags         TEXT[]
  access_level VARCHAR(20) DEFAULT 'team'   -- team | client | public
  is_shared    BOOLEAN DEFAULT false
  shared_with_client BOOLEAN DEFAULT false
  created_at, updated_at
)

document_versions (
  id           BIGSERIAL PK
  document_id  BIGINT FK → documents.id
  version      INT NOT NULL
  file_path    VARCHAR(255)
  notes        VARCHAR(255)
  uploaded_by  BIGINT FK → users.id
  uploaded_at  TIMESTAMPTZ
)
```

### 3.6 Finance

```sql
invoices (
  id             BIGSERIAL PK
  invoice_number VARCHAR(30) UNIQUE NOT NULL  -- INV-2025-005
  client_id      BIGINT FK → clients.id
  project_id     BIGINT FK → projects.id
  phase_id       BIGINT FK → project_phases.id
  invoice_date   DATE NOT NULL
  due_date       DATE NOT NULL
  subtotal       NUMERIC(14,2)
  tax_amount     NUMERIC(14,2)
  total          NUMERIC(14,2)
  status         invoice_status DEFAULT 'draft'
  payment_date   DATE
  payment_method payment_method
  notes          TEXT
  terms          TEXT
  created_at, updated_at
)

invoice_items (
  id           BIGSERIAL PK
  invoice_id   BIGINT FK → invoices.id
  description  VARCHAR(255)
  quantity     NUMERIC(10,2)
  rate         NUMERIC(14,2)
  amount       NUMERIC(14,2)
)

expenses (
  id            BIGSERIAL PK
  category      VARCHAR(80) NOT NULL
  description   TEXT
  amount        NUMERIC(14,2) NOT NULL
  expense_date  DATE
  project_id    BIGINT FK → projects.id (nullable)
  paid_by       VARCHAR(80)
  receipt_path  VARCHAR(255)
  status        expense_status DEFAULT 'pending'
  approved_by   BIGINT FK → users.id
  created_at, updated_at
)

payroll_runs (
  id           BIGSERIAL PK
  month        INT NOT NULL
  year         INT NOT NULL
  status       VARCHAR(20) DEFAULT 'draft'   -- draft | processed
  processed_by BIGINT FK → users.id
  processed_at TIMESTAMPTZ
  UNIQUE (month, year)
)

payroll_entries (
  id            BIGSERIAL PK
  payroll_run_id BIGINT FK → payroll_runs.id
  user_id       BIGINT FK → users.id
  working_days  INT
  gross_salary  NUMERIC(14,2)
  deductions    NUMERIC(14,2)
  net_pay       NUMERIC(14,2)
  payslip_path  VARCHAR(255)
  UNIQUE (payroll_run_id, user_id)
)
```

### 3.7 Tasks & Timesheets

```sql
tasks (
  id              BIGSERIAL PK
  title           VARCHAR(255) NOT NULL
  description     TEXT
  project_id      BIGINT FK → projects.id
  phase_id        BIGINT FK → project_phases.id
  assigned_to     BIGINT FK → users.id
  assigned_by     BIGINT FK → users.id
  priority        task_priority DEFAULT 'medium'
  status          task_status DEFAULT 'todo'
  start_date      DATE
  due_date        DATE
  estimated_hours NUMERIC(6,2)
  actual_hours    NUMERIC(6,2)
  parent_task_id  BIGINT FK → tasks.id (subtasks)
  tags            TEXT[]
  created_at, updated_at
)

task_checklist (
  id        BIGSERIAL PK
  task_id   BIGINT FK → tasks.id
  text      VARCHAR(255)
  is_done   BOOLEAN DEFAULT false
)

timesheets (
  id         BIGSERIAL PK
  user_id    BIGINT FK → users.id
  week_start DATE NOT NULL
  status     timesheet_status DEFAULT 'draft'
  submitted_at TIMESTAMPTZ
  approved_by BIGINT FK → users.id
  approved_at TIMESTAMPTZ
  UNIQUE (user_id, week_start)
)

timesheet_entries (
  id           BIGSERIAL PK
  timesheet_id BIGINT FK → timesheets.id
  project_id   BIGINT FK → projects.id
  task_id      BIGINT FK → tasks.id
  date         DATE
  hours        NUMERIC(4,2)
  description  TEXT
)
```

### 3.8 Vendors & Procurement

```sql
vendors (
  id           BIGSERIAL PK
  name         VARCHAR(200) NOT NULL
  category     vendor_category NOT NULL
  contact_person VARCHAR(120)
  phone        VARCHAR(20)
  email        CITEXT
  address      TEXT
  gst_number   VARCHAR(20)
  bank_details TEXT
  rating       NUMERIC(2,1) DEFAULT 0
  notes        TEXT
  is_active    BOOLEAN DEFAULT true
  created_at, updated_at
)

vendor_projects (
  id         BIGSERIAL PK
  vendor_id  BIGINT FK → vendors.id
  project_id BIGINT FK → projects.id
)
```

### 3.9 Communication & System

```sql
notices (
  id          BIGSERIAL PK
  title       VARCHAR(200) NOT NULL
  content     TEXT
  posted_by   BIGINT FK → users.id
  target      VARCHAR(40) DEFAULT 'all'   -- all | department | specific
  target_department_id BIGINT FK → departments.id
  is_pinned   BOOLEAN DEFAULT false
  expires_at  TIMESTAMPTZ
  created_at, updated_at
)

notifications (
  id         BIGSERIAL PK
  user_id    BIGINT FK → users.id
  type       VARCHAR(40)   -- leave_request | task_assigned | deadline | invoice | notice
  title      VARCHAR(200)
  message    TEXT
  is_read    BOOLEAN DEFAULT false
  link       VARCHAR(255)
  created_at TIMESTAMPTZ
)

meetings (
  id         BIGSERIAL PK
  title      VARCHAR(200)
  meeting_type VARCHAR(20)  -- internal | client
  project_id BIGINT FK → projects.id
  client_id  BIGINT FK → clients.id
  scheduled_at TIMESTAMPTZ
  duration_min INT
  attendees  BIGINT[]
  notes      TEXT
  created_at, updated_at
)

settings (
  id        BIGSERIAL PK
  group     VARCHAR(60) NOT NULL   -- attendance | leave | company | finance
  key       VARCHAR(120) NOT NULL
  value     JSONB NOT NULL
  UNIQUE (group, key)
)

audit_log (
  id         BIGSERIAL PK
  user_id    BIGINT FK → users.id
  action     VARCHAR(20)   -- create | update | delete
  module     VARCHAR(60)
  record_id  BIGINT
  old_values JSONB
  new_values JSONB
  ip_address INET
  created_at TIMESTAMPTZ
)
```

---

## 4. Indexes (critical ones)

```sql
CREATE INDEX idx_attendance_user_date ON attendance(user_id, date DESC);
CREATE INDEX idx_attendance_date        ON attendance(date);
CREATE INDEX idx_attendance_status_date ON attendance(status, date);
CREATE INDEX idx_leaves_user_status     ON leaves(user_id, status);
CREATE INDEX idx_leaves_dates           ON leaves(from_date, to_date);
CREATE INDEX idx_projects_status        ON projects(status);
CREATE INDEX idx_projects_client        ON projects(client_id);
CREATE INDEX idx_tasks_project          ON tasks(project_id);
CREATE INDEX idx_tasks_assignee_status  ON tasks(assigned_to, status);
CREATE INDEX idx_tasks_due              ON tasks(due_date) WHERE status <> 'done';
CREATE INDEX idx_timesheets_user_week   ON timesheets(user_id, week_start);
CREATE INDEX idx_invoices_status_due    ON invoices(status, due_date);
CREATE INDEX idx_documents_project      ON documents(project_id);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);

-- Fuzzy search on names/emails (enable pg_trgm)
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX trgm_users_name  ON users  USING GIN (name gin_trgm_ops);
CREATE INDEX trgm_clients_name ON clients USING GIN (name gin_trgm_ops);
```

---

## 5. Migration Workflow (Alembic)

```bash
# Create a migration after changing models
alembic revision --autogenerate -m "add client_communications table"

# Apply
alembic upgrade head

# Rollback one step
alembic downgrade -1

# In Docker
docker compose exec backend alembic upgrade head
```

**Golden rules**
- Never edit applied migrations — create a new one.
- Code review every autogenerated migration (autogenerate misses renames & some type changes).
- Seed/reference data lives in `app/seeds/` and runs idempotently at startup (dev only) or via a management command.

---

## 6. Seed Data (Sprint 0)

- Roles and permissions dictionary
- Default departments (Design, Technical/Drafting, Visualization, Project Management, Site, Business Development, Admin/Finance, Interns)
- Leave policy defaults (casual 12, sick 8, earned 15, etc.)
- Attendance settings defaults (9:00–18:00, 15-min grace, etc.)
- One `super_admin` demo user (prompt to change password on first login)
