# OFFSITE Studio ERP — Documents User Guide

**File:** `usage/documents.md`\
**Routes:** `/documents`\
**Sidebar:** Studio → Documents\
**Access:** All employees; share links = `project_lead` and above; delete = `admin`

---

## 1. What this page is for

Documents is the studio's versioned file store: upload, organize into folders,
attach to projects, tag for discovery, and share selected files with outside
collaborators through short-lived links — no login required on their side.

---

## 2. Routes & access

| Route        | Access | What it is                        |
|--------------|--------|-----------------------------------|
| `/documents` | all    | File manager (folders + files)    |

Role gates inside the page:

- Upload / versioning / folder creation — all employees.
- **Share links** — `project_lead` and above.
- **Delete** — `admin`.

---

## 3. What it provides

- **Folder tree sidebar** — All Documents plus nested folders; active folder is highlighted (navy active state).
- **Project filter + search** — narrow by project or find by name/tag.
- **Clear filters + count chip** — reset and see the current result count.
- **Files table** — name (with description + size), type, version, uploader, **access badges** (access level + client-shared tag), tags, and action buttons (Edit metadata / Download / Versions / Delete with confirmation).
- **Upload modal** — file, folder destination, project link, **phase** (populated from the selected project), description, tags.
- **New Folder modal.**
- **Edit metadata modal** — rename, description, tags, access level (private/team/client/public), and shared-with-client toggle, wired to `PATCH /documents/{id}`.
- **Delete confirmation** — destructive removal is confirmed before it runs (admin).
- **Document detail modal** — description, tags, **version history** list with **Upload new version**, and (lead+) **Copy share link** (7-day, no login).
- **States** — skeleton rows, error + **Retry**, and an honest empty state.

---

## 4. How to use it

1. **Upload** — click **Upload**, choose the file, pick a folder + project link (+ optional phase), add description/tags, save.
2. **Organize** — create a folder with **New Folder**, then upload into it or use the folder tree to browse.
3. **Find a file** — search by name/tag or filter by project; use **Clear filters** to reset.
4. **Edit a file** — click the pencil to rename it, rewrite its description/tags, or change its access level / client-sharing.
5. **Version a file** — open the detail, click **Upload new version**; the history grows and the version number bumps.
6. **Share (lead+)** — open the file, click **Copy share link**; send it to the client — valid 7 days, no login needed.
7. **Delete (admin)** — click delete and confirm; the file and its history are removed.

---

## 5. What it can do

- Upload, version, download, and delete files (delete confirmed).
- Organize files into folders and link them to projects (+ phases).
- Tag files and search by name or tag.
- Show version history with uploader per version.
- Rename files and edit their metadata (description, tags, access level, client-sharing).
- Share files with non-login 7-day links (lead+).
- Filter the store by project and folder.

---

## 6. What it cannot do

- **No move** — a file's folder cannot be changed after upload (rename is supported, move is not).
- **No bulk actions** — delete, move, or tag are per-file only.
- **No preview** — files are downloaded, not previewed in the browser.
- **No comments/approvals** — no review workflow on a document.
- **No pagination** — the store pulls a large batch (`page_size` 100) and renders all of it.
- **No folder breadcrumbs** — the path is implied by the sidebar selection only.

---

## 7. What it should have been doing (gaps)

- **Move between folders** — renaming is now possible; relocating a file to another folder is not.
- **Folder breadcrumbs** — showing "Project Documents / Structural / Drawings" as a breadcrumb would make navigation obvious.
- **Bulk utilities** — selecting several files to tag, move, or delete at once.
- **In-browser preview** — at least for images/PDFs, before requiring download.
- **Per-user access control** — the access level is per-file and editable now, but there is no per-user/team-role matrix.

---

## 8. Ground rules

- **Versioning is append-only** — the frontend never rewrites history; each upload is a new version.
- **Share links expire** — the 7-day limit is honored on the backend; the UI only copies the link.
- **Permission-aware** — delete is admin-only, share is lead-gated.
- **Real files only** — no fake rows; skeleton/error/empty states are explicit.
- **Design consistency** — warm cream base, navy sidebar active state, orange primary upload action.

---

## 9. Backend capabilities not used in the UI

- **Folder tree by project** — `GET /documents/tree?project_id=` is supported; the UI always loads the global tree.
- **`GET /documents?folder_id`** — used; `move` between folders is not exposed by the backend PATCH (name/description/tags/access only).

## 10. How to get more out of it

**Direct (frontend-only):**
- Add an "Edit metadata" action (rename, description, tags, access level, shared-with-client) wired to `PATCH /documents/{id}` — **done** (table pencil + modal).
- Add a phase picker to the Upload modal — **done**.
- Surface `access_level` + `shared_with_client` badges in the table; add a delete confirmation — **done**.

**Indirect (cross-module):**
- Phase-linked documents + the Projects phase detail = a per-phase drawing registry on the project page.
- `shared_with_client` can drive a "what the client has seen" audit view.
