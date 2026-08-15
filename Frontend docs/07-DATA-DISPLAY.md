# OFFSITE Studio ERP --- Data Display System

**Document:** `07-DATA-DISPLAY.md`\
**Status:** Draft --- global data presentation contract\
**Parent:** `00-FRONTEND-MASTER.md`\
**Depends on:** `01-DESIGN-SYSTEM.md`, `02-UX-RULES.md`,
`03-LAYOUT-SYSTEM.md`, `04-COMPONENT-SYSTEM.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines how business data should be displayed consistently
throughout OFFSITE Studio ERP.

The ERP will contain operational information across:

-   attendance
-   employees
-   projects
-   clients
-   documents
-   tasks
-   finance
-   reports
-   site visits

The same type of data must look the same everywhere.

------------------------------------------------------------------------

# 2. Core Principle

> **Formatting should help users understand data faster, not make the UI
> look clever.**

A user should not have to learn a different date, currency, percentage
or status format on every page.

------------------------------------------------------------------------

# 3. Locale Direction

The product is intended for an Indian architecture studio.

Default business display conventions should therefore follow:

``` text
Locale: en-IN
Currency: INR / ₹
```

Unless a specific record contains another currency, financial values
should be assumed to be INR at the presentation layer.

------------------------------------------------------------------------

# 4. Currency

## 4.1 Standard display

Prefer:

``` text
₹35,00,000
```

rather than:

``` text
INR 3500000
```

------------------------------------------------------------------------

## 4.2 Compact display

For dashboards where space is limited:

``` text
₹35L
₹8.5L
₹2.4Cr
```

Use compact notation only where it improves scanning.

Do not use compact notation in financial tables when exact values
matter.

------------------------------------------------------------------------

# 5. Currency Precision

Normal business amounts:

``` text
₹35,000
₹2,50,000
```

Do not show unnecessary decimals:

``` text
₹35,000.00
```

unless the financial context explicitly requires decimal precision.

------------------------------------------------------------------------

# 6. Negative Currency

Prefer:

``` text
−₹25,000
```

or a clearly negative financial representation.

Use semantic danger styling only when the negative value represents an
adverse state.

Do not assume every negative number is an error.

------------------------------------------------------------------------

# 7. Percentage

Default:

``` text
66.7%
```

Do not display excessive precision:

``` text
66.6666667%
```

Use:

``` text
0%
25%
66.7%
100%
```

depending on the precision required by the underlying data.

------------------------------------------------------------------------

# 8. Progress Percentages

Project/task progress should normally use:

``` text
66%
```

or:

``` text
66.7%
```

Choose one precision convention per component family.

Do not show false precision if the underlying progress calculation is
approximate.

------------------------------------------------------------------------

# 9. Duration

Use human-readable duration.

Examples:

``` text
8h 42m
7h 15m
45m
2h
```

Avoid:

``` text
8.7 hours
31200 seconds
```

for normal employee-facing UI.

------------------------------------------------------------------------

# 10. Attendance Duration

Attendance duration may display:

``` text
8h 42m
```

Example:

``` text
Check-in      09:14 AM
Check-out     06:02 PM
Worked        8h 48m
```

The exact work-duration calculation remains a backend/business rule.

The frontend only displays the returned value.

------------------------------------------------------------------------

# 11. Time

Default display:

``` text
09:30 AM
06:15 PM
```

Use a consistent 12-hour format for the general Indian studio UI unless
the product later explicitly adopts 24-hour time.

Avoid mixing:

``` text
09:30
6:15 PM
18:40
```

on the same page without a reason.

------------------------------------------------------------------------

# 12. Date

Preferred display:

``` text
15 Aug 2026
```

This is compact and readable.

Avoid ambiguous numeric dates such as:

``` text
08/15/26
15/08/26
```

unless a specific input control requires a numeric format.

------------------------------------------------------------------------

# 13. Date + Time

Preferred:

``` text
15 Aug 2026, 09:30 AM
```

Use a comma to separate date and time.

------------------------------------------------------------------------

# 14. Relative Dates

Relative dates may be useful for activity feeds.

Examples:

``` text
Today
Yesterday
2 days ago
```

However, important records should still expose the exact date somewhere
accessible.

Do not make a financial or legal record understandable only through
relative time.

------------------------------------------------------------------------

# 15. Date Range

Preferred:

``` text
01 Aug 2026 – 15 Aug 2026
```

or, when the year is obvious:

``` text
01–15 Aug 2026
```

Use the longer format when ambiguity is possible.

------------------------------------------------------------------------

# 16. Month / Year

Use:

``` text
August 2026
```

or:

``` text
Aug 2026
```

depending on available space.

------------------------------------------------------------------------

# 17. Project IDs

Project identifiers should be displayed exactly as defined by the
backend.

Example:

``` text
ARC-2026-004
```

Do not truncate important IDs in contexts where users may need to copy
them.

------------------------------------------------------------------------

# 18. Document Versions

If documents support versions, use a clear format:

``` text
v1
v2
v3
```

or the backend-defined version value.

Do not invent version numbers on the frontend.

------------------------------------------------------------------------

# 19. Document Names

Display meaningful filenames.

Example:

``` text
Ground Floor Plan — Rev B.pdf
```

Avoid visually truncating the beginning of filenames if the revision or
document type appears at the end.

Where truncation is necessary:

``` text
Ground Floor Plan — ... Rev B.pdf
```

or expose the complete name on hover/detail view.

------------------------------------------------------------------------

# 20. Employee Names

Use the person's actual display name returned by the system.

Preferred:

``` text
Wasim Akhter
```

Avoid:

``` text
WASIM AKHTER
```

unless a formal report specifically requires uppercase.

------------------------------------------------------------------------

# 21. Initials

For avatars or compact references:

``` text
WA
```

Use the first meaningful characters according to the person's display
name.

Keep the fallback consistent.

------------------------------------------------------------------------

# 22. Client Names

Use normal title/display case.

Example:

``` text
Sharma Family
```

Do not automatically transform user-entered names into uppercase or
lowercase.

------------------------------------------------------------------------

# 23. Project Names

Project names should preserve the studio's chosen display name.

Example:

``` text
Sharma Residence
```

Do not automatically add words such as:

``` text
Project
Residence Project
Architecture Project
```

unless they are actually part of the project name.

------------------------------------------------------------------------

# 24. Project Types

Project type should be displayed using consistent labels.

Current conceptual categories:

``` text
Residential
Commercial
Interior
```

Do not alternate between:

``` text
Residential
Residential Project
RES
Home
```

for the same category.

------------------------------------------------------------------------

# 25. Status Labels

Status labels should be human-readable.

Prefer:

``` text
Active
Pending
Completed
Overdue
Approved
Draft
On Leave
Present
Late
```

Avoid backend enum values such as:

``` text
PROJECT_ACTIVE
LEAVE_PENDING_APPROVAL
DOC_UPLOAD_COMPLETE
```

unless debugging/admin tooling explicitly requires them.

------------------------------------------------------------------------

# 26. Status Mapping

Frontend may map backend enum values to display labels.

Example:

``` text
Backend:
IN_PROGRESS

UI:
In Progress
```

This mapping must not change the actual backend state.

------------------------------------------------------------------------

# 27. Status Color

Use semantic colors according to `01-DESIGN-SYSTEM.md`.

Examples:

``` text
Success → Completed / Paid / Present
Warning → Pending / Late / Attention
Danger  → Overdue / Failed / Rejected
Info    → Draft / Informational
Neutral → Inactive / Archived
```

Do not use color alone.

------------------------------------------------------------------------

# 28. Missing Data

Missing information should never be silently replaced with misleading
values.

Prefer:

``` text
—
```

for unavailable non-critical values.

Example:

``` text
Budget       —
Client       —
Completion   —
```

Do not show:

``` text
₹0
0%
01 Jan 1970
Unknown
```

unless those are genuinely stored values.

------------------------------------------------------------------------

# 29. Null vs Zero

These are different.

``` text
null / unavailable → —
zero                → 0
```

Example:

``` text
Expenses: —
```

means no value is available.

``` text
Expenses: ₹0
```

means the actual value is zero.

The frontend must preserve this distinction.

------------------------------------------------------------------------

# 30. Missing Text

For missing optional text:

``` text
Not provided
```

may be used when the user benefits from understanding why the field is
empty.

Use `—` for compact data displays.

Do not use both randomly.

------------------------------------------------------------------------

# 31. Boolean Values

Avoid exposing:

``` text
true
false
```

to normal users.

Prefer:

``` text
Yes
No
Enabled
Disabled
Available
Unavailable
```

depending on context.

------------------------------------------------------------------------

# 32. Counts

Counts should use simple whole numbers.

Examples:

``` text
8 employees
12 projects
3 pending requests
```

Avoid unnecessary decimal formatting.

------------------------------------------------------------------------

# 33. Zero Counts

Zero should be meaningful.

Example:

``` text
0 pending
```

Do not hide a valid zero merely because it is visually less interesting.

------------------------------------------------------------------------

# 34. Large Counts

Use Indian-style grouping where exact values are displayed.

Example:

``` text
1,25,000
```

rather than:

``` text
125,000
```

when following Indian locale formatting.

------------------------------------------------------------------------

# 35. File Sizes

Use human-readable units.

Examples:

``` text
2.4 MB
840 KB
12.8 MB
```

Do not expose raw bytes in normal UI.

------------------------------------------------------------------------

# 36. Number Formatting

General numbers should use Indian grouping where appropriate.

Examples:

``` text
1,000
10,000
1,00,000
10,00,000
```

Do not mix Indian and Western grouping on the same product.

------------------------------------------------------------------------

# 37. Decimal Values

Show only the precision that has business meaning.

Example:

``` text
8.5
```

rather than:

``` text
8.500000
```

For measurements, preserve the precision required by the domain.

Do not arbitrarily round architectural measurements.

------------------------------------------------------------------------

# 38. Measurements

If the system displays dimensions or quantities, the frontend should
respect the backend's unit.

Possible examples:

``` text
1,250 sq ft
116.1 m²
12.5 m
```

Do not silently convert units unless the product explicitly supports
unit conversion.

------------------------------------------------------------------------

# 39. Area

Architecture-related area values may use:

``` text
1,850 sq ft
```

or:

``` text
171.9 m²
```

The unit should always be visible when ambiguity is possible.

Do not display:

``` text
1,850
```

without context.

------------------------------------------------------------------------

# 40. Phone Numbers

Phone numbers should remain readable.

Prefer consistent local/international formatting according to the stored
country.

Do not aggressively reformat user-entered numbers if doing so risks
changing the actual value.

------------------------------------------------------------------------

# 41. Email Addresses

Emails should display normally.

If space is limited:

-   truncate visually
-   preserve the complete value in detail/tooltip/copy interaction

Do not alter the actual email string.

------------------------------------------------------------------------

# 42. URLs

Do not display long raw URLs in normal UI.

Prefer:

``` text
Website
Open link
View document
```

where the destination is clear.

------------------------------------------------------------------------

# 43. IDs and Copy Actions

Long identifiers should support copying.

Example:

``` text
Document ID
DOC-2026-000184      [Copy]
```

The copy action should provide short feedback:

``` text
Copied
```

------------------------------------------------------------------------

# 44. Tables --- Data Priority

A table should prioritize:

1.  Primary identifier
2.  Status
3.  Key value
4.  Important metadata
5.  Actions

Do not expose every backend field by default.

------------------------------------------------------------------------

# 45. Tables --- Alignment

General rule:

``` text
Text → left
Numbers → right
Dates → left or centered depending on table
Status → left/center depending on density
Actions → right
```

Consistency matters more than rigidly following one alignment rule.

------------------------------------------------------------------------

# 46. Numeric Alignment

Columns containing amounts or numerical measurements should generally
align consistently.

Example:

``` text
Budget
₹2,50,000
₹8,75,000
₹12,00,000
```

This improves scanning.

------------------------------------------------------------------------

# 47. Table Empty Values

Use:

``` text
—
```

rather than empty cells where the absence itself could be confusing.

------------------------------------------------------------------------

# 48. Sorting Indicators

Sortable headers should clearly communicate:

``` text
Name ↑
Name ↓
```

or an equivalent accessible visual indicator.

Do not rely solely on subtle icon changes that users cannot easily
understand.

------------------------------------------------------------------------

# 49. Truncation

Truncate only when necessary.

Good candidates:

-   long filenames
-   long descriptions
-   long project names in compact cards

Never truncate:

-   critical warnings
-   status
-   important amounts
-   action labels
-   information users must compare

------------------------------------------------------------------------

# 50. Tooltips for Truncated Data

When a value is truncated:

-   allow access to the complete value
-   use tooltip, popover, copy action or detail view where appropriate

Do not make users guess what `Sharma Reside...` means.

------------------------------------------------------------------------

# 51. Dashboard Data

Dashboard metrics should use the most useful representation for
scanning.

Example:

``` text
ACTIVE PROJECTS
12
```

not:

``` text
Active Projects Count: 12.000
```

------------------------------------------------------------------------

# 52. Dashboard Trend Data

Trend values should make direction clear.

Example:

``` text
+12.4%
vs last month
```

Use semantic color only if the direction has a meaningful
positive/negative interpretation.

For some metrics, a decrease may be good.

Do not assume:

``` text
green = increase
red = decrease
```

without understanding the metric.

------------------------------------------------------------------------

# 53. Finance Display

Finance data should prioritize exactness.

Example:

``` text
Invoice
INV-2026-104

Amount
₹2,50,000

Paid
₹1,00,000

Outstanding
₹1,50,000
```

Compact notation such as `₹2.5L` should be avoided in detailed financial
tables.

------------------------------------------------------------------------

# 54. Attendance Display

Attendance may use:

``` text
Present
09:14 AM
8h 42m
```

instead of raw timestamps and durations.

The UI should make daily status obvious.

------------------------------------------------------------------------

# 55. Activity Feed

Activity entries should be concise.

Example:

``` text
09:42 AM
Rahul uploaded Floor Plan v3
```

The timestamp may be relative when useful:

``` text
12 min ago
```

but the exact time should remain accessible.

------------------------------------------------------------------------

# 56. Relative Activity Dates

For recent activity:

``` text
Just now
12 min ago
2h ago
Yesterday
```

For older activity:

``` text
15 Aug 2026
```

Avoid overly precise relative text such as:

``` text
2 months, 4 days, 7 hours ago
```

------------------------------------------------------------------------

# 57. Report Data

Reports may require more precision than dashboards.

A dashboard may show:

``` text
₹8.5L
```

while a report table should show:

``` text
₹8,50,000
```

The same underlying value is being represented differently for context.

------------------------------------------------------------------------

# 58. Data Export

Exported data should use:

-   exact values
-   stable column names
-   unambiguous dates
-   backend-supported precision

The UI's compact display format should not corrupt exported data.

------------------------------------------------------------------------

# 59. Display vs Storage

The frontend display format must not change the underlying data.

Example:

``` text
Stored:
3500000

Display:
₹35,00,000
```

The display layer formats the value.

It does not convert the stored value into a string for business
calculations.

------------------------------------------------------------------------

# 60. API Values

Do not assume a backend value's meaning based only on its field name.

For example:

``` text
amount
```

could represent:

-   total
-   paid
-   outstanding
-   unit amount

Use the approved API contract/business specification.

------------------------------------------------------------------------

# 61. Precision Rule

The frontend should not invent precision.

If the backend provides:

``` text
66.666666
```

the UI may display:

``` text
66.7%
```

but calculations should use the underlying value.

------------------------------------------------------------------------

# 62. Data Privacy in Display

Do not unnecessarily expose:

-   private employee information
-   financial information
-   client contact details
-   sensitive documents

The page's permission rules determine what is visible.

Formatting must not accidentally reveal hidden information through:

-   autocomplete
-   tooltips
-   browser titles
-   notifications
-   table exports

------------------------------------------------------------------------

# 63. Copyable Data

Good candidates for copy interactions:

-   project IDs
-   invoice IDs
-   document IDs
-   email addresses
-   phone numbers
-   reference numbers

Provide lightweight feedback.

------------------------------------------------------------------------

# 64. Sorting and Formatting

Sorting should operate on actual values, not formatted display strings.

Example:

``` text
₹9,00,000
₹12,00,000
```

must sort numerically, not alphabetically.

Dates must sort chronologically.

Percentages must sort by numerical value.

------------------------------------------------------------------------

# 65. Filtering and Formatting

Filters should use underlying values.

Example:

``` text
Status = ACTIVE
```

may display:

``` text
Active
```

The display label should not become the database query value.

------------------------------------------------------------------------

# 66. Data Display Anti-Patterns

Avoid:

-   raw database enum names
-   raw booleans
-   raw timestamps
-   excessive decimal precision
-   ambiguous dates
-   mixed currencies without labels
-   mixing Indian and Western number grouping
-   replacing null with zero
-   hiding meaningful zero values
-   inconsistent status labels
-   inconsistent capitalization
-   random truncation
-   fake values for visual completeness

------------------------------------------------------------------------

# 67. AI Coding Agent Rules

The coding agent must:

1.  Use established formatting utilities where available.
2.  Prefer locale-aware formatting rather than manually inserting
    separators.
3.  Use `en-IN` conventions for Indian business data.
4.  Keep currency formatting consistent.
5.  Distinguish null from zero.
6.  Never invent missing business data.
7.  Never change stored values to match display formatting.
8.  Sort/filter using underlying data types.
9.  Preserve backend-defined IDs.
10. Use human-readable status labels.
11. Keep precision appropriate to the context.
12. Ensure table columns have consistent alignment.
13. Provide access to full truncated values.
14. Avoid exposing raw technical values to normal users.
15. Do not invent calculations in the presentation layer.
16. When the business meaning of a field is unclear, consult the
    API/domain specification rather than guessing.

------------------------------------------------------------------------

# 68. Formatting Utilities

The frontend should ideally centralize formatting.

Conceptual utilities:

``` text
formatCurrency()
formatCompactCurrency()
formatNumber()
formatPercentage()
formatDate()
formatDateTime()
formatTime()
formatDuration()
formatFileSize()
formatStatus()
formatProjectId()
```

Do not implement slightly different versions of these functions inside
individual pages.

------------------------------------------------------------------------

# 69. Example Formatting Contract

Conceptual:

``` text
3500000
→ ₹35,00,000

850000
→ ₹8,50,000

0.667
→ 66.7%

2026-08-15
→ 15 Aug 2026

09:30:00
→ 09:30 AM

522 minutes
→ 8h 42m

null
→ —
```

Exact transformation must follow the actual API data types.

------------------------------------------------------------------------

# 70. Approval Gate

Before page-specific implementation, verify:

-   currency
-   dates
-   time
-   percentages
-   durations
-   IDs
-   statuses
-   missing values
-   table alignment
-   compact vs exact financial values
-   activity timestamps
-   formatting utilities

------------------------------------------------------------------------

## End of Data Display System
