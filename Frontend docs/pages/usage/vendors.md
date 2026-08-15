# OFFSITE Studio ERP — Vendors User Guide

**File:** `usage/vendors.md`\
**Routes:** `/vendors`\
**Sidebar:** Operations → Vendors\
**Access:** `admin` only

---

## 1. What this page is for

Vendors keeps the studio's supplier and contractor book: who they are, how they
rate, what they are linked to, and their contact/bank details — so procurement
stays in one place.

---

## 2. Routes & access

| Route    | Access  | What it is                        |
|----------|---------|-----------------------------------|
| `/vendors` | `admin`| Supplier directory + profiles     |

---

## 3. What it provides

- **Category chips** — vendor categories with live counts (e.g. Contractor, Material Supplier, Furniture, Electrical); click to filter.
- **Search** by name/contact/GST.
- **Cards** — vendor icon, name, star rating (out of 5), category badge, phone/contact, GST, linked-project count, and an **Inactive** tag for disabled vendors.
- **Add / Edit Vendor modal** — name, category, contact person, phone, email, GST, address, bank details, rating, notes, and linked projects.
- **Vendor profile modal** — full details (contact, GST, address, bank, notes), the list of linked projects, and **Deactivate / Activate**.

---

## 4. How to use it

1. **Find a vendor** — click a category chip or use search.
2. **Add a vendor** — click **Add Vendor**, fill name/category/contact/GST/bank, set a rating, link projects, save.
3. **Review a vendor** — open the profile for full details and their linked projects.
4. **Update a vendor** — use **Edit** to change contact, rating, notes, or links.
5. **Deactivate** — open the profile and **Deactivate** when a vendor is no longer used; the card gains an Inactive tag. **Activate** restores them.

---

## 5. What it can do

- Create, edit, and view vendor records (contact, GST, address, bank).
- Rate vendors 1–5 stars and show the rating on cards.
- Filter by category with live counts and search the book.
- Link vendors to projects and see that linkage on the card and profile.
- Deactivate (soft-disable) and reactivate a vendor.

---

## 6. What it cannot do

- **No hard delete** — vendors are deactivated, never removed (correct data-safety behavior).
- **No pagination** — the full vendor list is fetched and rendered at once.
- **No invoice/P.O. linkage here** — procurement documents belong to Finance.
- **No vendor documents/attachments** — no file uploads per vendor.
- **No contact/activity history** — only the current details are stored.

---

## 7. What it should have been doing (gaps)

- **Pagination / search result limits** — with many suppliers, the page should page rather than render all.
- **Invoice & P.O. linkage** — surfacing "paid ₹X for Y" per vendor from Finance would make this a procurement hub.
- **Vendor documents** — uploading GST certificates, agreements, or BOQs per vendor.
- **Activity log** — tracking when contact details were changed and by whom.
- **Deactivate confirmation** — the disable action should be confirmed with an explicit warning.

---

## 8. Ground rules

- **Admin-only surface** — procurement data is not visible to regular employees.
- **Soft delete only** — deactivate, never destroy, records.
- **Real vendor data** — no seeded suppliers; empty state is honest.
- **Backend is the source of truth** for linked projects and status.
- **Rating is user-entered** — it reflects studio experience, not an automated score.

---

## 9. Backend capabilities not used in the UI

- **`rating` filter** — `GET /vendors` accepts a `rating` query param, but the frontend `getVendors()` only passes `category` + `search`.
- **`DELETE /vendors/{id}`** — soft delete (`super_admin`) is implemented and **is** used by the page for the deactivate action.
- **`bank_details` / `notes`** — stored and returned; shown only inside the profile modal, not on cards.
- **Category breadth** — backend `VendorCategory` includes `consultant`, `photographer`, `printing`, `material_supplier`, `contractor`, `other`; the UI's category chips should cover all of them.

## 10. How to get more out of it

**Direct (frontend-only):**
- Add a "min rating" filter (backend-ready) so procurement can find the best suppliers.
- Show `bank_details` presence and `notes` hints on cards so admins don't have to open each profile.

**Indirect (cross-module):**
- Expenses have `subcontract`/`material` categories and a `project_id` — link vendors ↔ expenses to show "spent with this vendor".
- Combined with invoices, a vendor could show total engagement (orders + payments), the seed of a procurement view with no new tables.
