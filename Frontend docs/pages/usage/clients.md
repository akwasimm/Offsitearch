# OFFSITE Studio ERP — Clients User Guide

**File:** `usage/clients.md`\
**Routes:** `/clients` · `/clients/:id`\
**Sidebar:** Studio → Clients\
**Access:** All authenticated employees (management actions are lead-appropriate)

---

## 1. What this page is for

Clients is the studio's relationship hub: the directory of client companies and
individuals, plus a per-client workspace showing their projects, finances, and
the running communication log.

---

## 2. Routes & access

| Route         | Access | What it is                          |
|---------------|--------|-------------------------------------|
| `/clients`    | all    | Searchable directory + add client   |
| `/clients/:id`| all    | Client workspace (projects/finance) |

---

## 3. What it provides

### Clients list (`/clients`)
- **Search** by name/email; **client type filter** (Individual / Company / Developer / Government) with a live count chip and **Clear filters**.
- **Client cards** — type badge with its own tint, name, contact rows (email/phone shown only when present), project count.
- **States** — skeleton, empty, and error + **Retry**.
- **Pagination.**
- **Add Client modal** — name, type, email, phone, GST, address, notes.

### Client workspace (`/clients/:id`)
- **Summary cards** — total projects, total budget, total studio fee.
- **Projects table** — client's projects with status badge, progress, fee, and navigation to the project.
- **Communication log** — call/email/meeting/site-visit entries with user + date; **Log Communication** modal to add a new entry.
- **Details sidebar** — contact info, address, GST.
- **Finance summary** — invoiced / received / outstanding.

---

## 4. How to use it

1. **Find a client** — search by name/email or filter by type; click a card for the workspace.
2. **Add a client** — click **Add Client**, fill name/type/contact details, save.
3. **See what they're worth** — the summary cards and projects table answer "how many projects, how much fee".
4. **Log a conversation** — in the workspace click **Log Communication**, pick the type (call/email/meeting/site visit), add notes, save; the entry appears in the log with the current date/user.
5. **Review finances** — read the Invoiced / Received / Outstanding summary (backend-sourced).

---

## 5. What it can do

- Create and search clients with type-based visual distinction.
- Filter the directory and reset filters cleanly.
- Show a per-client workspace: projects, budget, fee, finance summary.
- Maintain a chronological communication log with typed entries.
- Hide optional contact rows (email/phone) when the data is missing.

---

## 6. What it cannot do

- **No editing a client** — after creation, name/type/contact cannot be updated in the UI.
- **No deactivation/archive** — clients cannot be marked inactive or removed.
- **No attachments** — you cannot attach files to a client or its communications.
- **No communication editing/deletion** — log entries are append-only.
- **No follow-up/task reminders** on the client workspace.

---

## 7. What it should have been doing (gaps)

- **Edit client details** — updating name/type/contact/GST is a base expectation the UI does not meet.
- **Communication attachments** — attaching drawings/PDFs to a log entry would match how studios actually work.
- **Contact follow-ups** — surfacing "last contacted 12 days ago" and actionable next steps is missing.
- **Inactive state** — archiving clients who are no longer active keeps the directory clean.
- **Per-client document linkage** — linking Documents module files to a client workspace.

---

## 8. Ground rules

- **Real client data only** — no dummy entries; empty directory shows an honest empty state.
- **Contact rows hidden when missing** — never render empty `—` lines for absent data.
- **Backend-sourced finance** — Invoiced/Received/Outstanding come from the API.
- **Permission-aware** — communication logging respects who is allowed to write.
- **Type colors are semantic** — Individual/Company/Developer/Government each have a stable tint.

---

## 9. Backend capabilities not used in the UI

- **`PATCH /clients/{client_id}`** — full edit: name, type, company, contacts, `phone_secondary`, GST, `pan_number`, `source`, `referred_by`, `budget_range`, `interest`, notes. The frontend helper `updateClient()` exists but **no page calls it** — the "can't edit a client" gap is purely UI.
- **`DELETE /clients/{client_id}`** — soft delete (`super_admin`); no frontend API function for it.
- **Create fields the modal omits** — `ClientCreate` supports `phone_secondary`, `pan_number`, `budget_range`, and `interest`; the Add Client modal collects a subset (name, type, company, contact person, phone, email, source, address, notes).
- **`ClientListItem.source`** — already returned in the list, not shown on cards.
- **Communication `subject`/`occurred_at`** — accepted and returned; the log UI captures a subject but does not back-date `occurred_at`.

## 10. How to get more out of it

**Direct (frontend-only):**
- Add Edit + Deactivate (soft-delete) actions to the client workspace (endpoints ready).
- Extend the Add modal with `phone_secondary`, `pan_number`, `budget_range`, `interest` so the directory can power lead filtering.
- Show `source` and `budget_range` chips on cards.
- Allow `occurred_at` on communication log entries for accurate history.

**Indirect:**
- The profile's `financial_summary` (invoiced/received/outstanding) is computed server-side from invoices — use it for a "Chase payment" call-to-action.
- `referred_by` links clients to each other — a "referral graph" for business development.
