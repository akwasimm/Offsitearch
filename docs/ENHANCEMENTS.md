# 💡 Enhancements — Beyond the Blueprint

The original blueprint is already comprehensive. These are **improvements and value-adds** that make the ERP more valuable to the client, prioritized by effort vs. impact. Most are intentionally cheap to add because the architecture (feature modules, service layer, settings-as-data) was built for them.

---

## 🟢 Phase: Build into the core (Sprint 0–6)

These are not optional extras — they should be default behavior because they solve real studio pain.

### 1. Smart Notifications & Reminders
- **What**: In-app + email. "3 employees haven't checked in by 10:00", "Project X deadline in 3 days with 2 pending tasks", "Invoice #12 overdue 15 days", "Leave request awaiting approval".
- **Why**: The studio's #1 operational problem is things slipping through the cracks.
- **How**: `notifications` table + a daily scheduled job (APScheduler in-app or Celery beat later) + email via SMTP (Mailcatcher in dev).
- **Effort**: Low–Medium · **Impact**: High

### 2. Project Type Templates
- **What**: "Residential Villa" template auto-creates all 6 phases with durations and standard deliverables; new projects start pre-structured.
- **Why**: Removes friction creating projects; ensures consistent process across the studio.
- **How**: `project_type_templates` table (phases + defaults) seeded in Sprint 3.
- **Effort**: Low · **Impact**: High

### 3. Studio Analytics (the "wow" dashboard)
- **What**: Answer questions the owner actually asks:
  - *Which project type is most profitable?*
  - *Which employee is most utilized?*
  - *What's our average project duration?*
  - *Projection of cash flow next quarter*
- **How**: A `GET /reports/studio-analytics` endpoint + dedicated dashboard tab with Recharts.
- **Effort**: Medium · **Impact**: Very High

### 4. Attendance edge cases done right
- **What**: Half-day thresholds, WFH days, comp-off earned from overtime weekends, "3 late = 1 leave deduction" configurable rule, holiday-aware working days.
- **Why**: This is the core module — correctness builds trust.
- **How**: All rules live in `settings` (JSONB) → service layer reads them; no hardcoding.
- **Effort**: Low–Medium · **Impact**: High

### 5. Site Visit Module (from blueprint §13)
- **What**: Log visits, photos with captions, action items, auto-generate PDF report, "next visit" reminders.
- **Why**: Studios run on site visits; these become billable evidence and project history.
- **Effort**: Medium · **Impact**: High

---

## 🟡 Phase: Fast-follow (after launch)

### 6. Client Portal (external login)
- **What**: Clients log in to view project progress, download approved/shared documents, view + pay invoices, leave feedback.
- **Why**: Massively improves client experience and reduces "where's my update?" calls.
- **How**: New `client` role (already in RBAC), `documents.access_level = 'client'`, share links with expiry + watermark.
- **Effort**: Medium–High · **Impact**: Very High

### 7. Mobile PWA
- **What**: Installable app from the same React build; GPS check-in from site, quick task updates, photo upload.
- **How**: `vite-plugin-pwa` + geolocation API. No separate React Native app needed initially.
- **Effort**: Low–Medium · **Impact**: High

### 8. Payslip email + bank export
- **What**: Auto-email payslips each payroll; export bank file format for bulk salary transfer.
- **Effort**: Low · **Impact**: Medium

### 9. Employee engagement
- **What**: Birthday/work-anniversary cards on dashboard, celebrations feed.
- **How**: Reuse notification engine.
- **Effort**: Low · **Impact**: Medium (morale + retention)

### 10. Resource planning view
- **What**: "Who's available next week?" — visual team allocation vs. project load; flag overallocation.
- **How**: Aggregates `timesheet_entries` + `tasks` by user over a date range.
- **Effort**: Medium · **Impact**: High (owners constantly juggle capacity)

---

## 🔵 Phase: Strategic (6–12 months)

### 11. Automated scheduled reports
- **What**: Weekly attendance summary email to admin, monthly project status digest, quarterly financial summary.
- **How**: Celery beat + existing report endpoints.
- **Effort**: Medium · **Impact**: High

### 12. Employee performance scorecard
- **What**: Utilization %, on-time task completion, attendance reliability → monthly score. Base for promotions/reviews.
- **Effort**: Medium · **Impact**: Medium

### 13. Multi-branch support
- **What**: Multiple office locations, per-branch attendance config + reporting.
- **How**: Add `branch_id` to users/attendance/projects; settings already per-group.
- **Effort**: Medium · **Impact**: Medium (scales with the studio)

### 14. Integrations
- **What**: Google Calendar (meetings), email sync, AutoCAD/Revit file preview thumbnails, GST billing exports.
- **Effort**: Varies · **Impact**: Medium

---

## Priority Matrix

| Quick win / Low effort | High effort |
|------------------------|-------------|
| Templates (#2), Notifications (#1), PWA (#7), Payslip email (#8) | Client portal (#6), Resource planning (#10), Scheduled reports (#11) |

| High impact | Lower impact |
|-------------|--------------|
| Analytics (#3), Client portal (#6), Notifications (#1) | Engagement (#9), Multi-branch (#13) |

**Recommendation for the client pitch**: lead with the **attendance module (their ask)**, then demo **smart notifications + project templates + studio analytics** — these three have the best effort-to-"wow" ratio and directly answer the questions a studio owner has every month.

---

## Suggested client pitch message (short version)

> "We're building your studio ERP with attendance as the core. On top of that you'll get project tracking, documents, invoicing and payroll. We'll also layer in smart reminders (so nobody misses a deadline or an unapproved leave), project templates (so every new project starts correctly structured), and a studio analytics dashboard that tells you which project types are actually profitable. Everything runs on your own local server in Docker — your data stays with you."
