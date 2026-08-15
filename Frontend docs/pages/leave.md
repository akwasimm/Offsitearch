# OFFSITE Studio ERP --- Leave Page Specification

**Document:** `leave.md`\
**Status:** Page-specific redesign specification\
**Page:** Leave\
**Route:** `/leaves`

------------------------------------------------------------------------

# 1. Purpose

Leave management should make it easy for studio employees to:

1.  Understand their available leave balances.
2.  See leave already taken.
3.  Apply for leave.
4.  Track approval status.
5.  Understand why a request was rejected.
6.  Review their leave history.

For administrators, the same module should support:

-   pending approvals
-   leave overview
-   employee leave records
-   approval/rejection workflows

The page should feel like a clean studio operations tool, not a generic
HR portal.

------------------------------------------------------------------------

# 2. Current Screenshot Assessment

The current page contains:

``` text
Page header
    ↓
My Leaves / Apply / Approvals
    ↓
Leave balance cards
    ↓
Leave history table
```

This is a strong base.

The main improvements should be:

-   clarify the difference between balance and history
-   improve balance visualization
-   make the Apply action more prominent
-   make approval status easier to understand
-   handle admin and employee workflows cleanly
-   remove unnecessary global-sidebar clutter through module grouping

------------------------------------------------------------------------

# 3. Navigation Rule

Leave should not necessarily remain an independent top-level sidebar
item forever.

It belongs naturally under a People/Team or Attendance-related module
depending on the final navigation architecture.

Preferred conceptual direction:

``` text
People ▾
    Employees
    Attendance
    Leaves
```

or, if the final product treats attendance/leave as one operational
module:

``` text
Attendance & Leave ▾
    Attendance
    Leaves
```

Choose one global hierarchy and use it consistently.

Do not duplicate Leave in multiple sidebar locations.

------------------------------------------------------------------------

# 4. Leave Module Navigation

The current:

``` text
My Leaves
Apply
Approvals
```

should remain inside the Leave module.

Recommended:

``` text
Leaves
├── My Leaves
├── Apply
└── Approvals
```

`Approvals` is visible only to users with the appropriate permission.

------------------------------------------------------------------------

# 5. Page Header

Employee version:

``` text
Leave

View your leave balance and request history.

                         [My Leaves] [Apply]
```

Admin version:

``` text
Leave

Manage leave requests and studio balances.

                         [Overview] [Approvals]
```

Do not show irrelevant actions to users without permission.

------------------------------------------------------------------------

# 6. Primary Action

For a normal employee, `Apply` should be the primary action.

Example:

``` text
[ Apply for Leave ]
```

This should visually stand out using the global primary action style.

------------------------------------------------------------------------

# 7. Leave Balance Cards

The current screenshot uses eight cards:

``` text
Casual Leave
Sick Leave
Earned Leave
Compensatory Off
Maternity Leave
Paternity Leave
Work From Home
Unpaid Leave
```

The concept of showing balances is useful.

However, eight equally weighted cards create a lot of visual repetition.

------------------------------------------------------------------------

# 8. Recommended Balance Hierarchy

Separate commonly used leave types from exceptional/special categories
where the data supports it.

Example:

``` text
YOUR BALANCE

Casual Leave       12 / 12
Sick Leave          8 / 8
Earned Leave       15 / 15
Comp Off            0 / 0
```

Secondary/special types may be displayed below or inside an expandable
section:

``` text
Other Leave Types
Maternity
Paternity
WFH
Unpaid
```

Do not hide a leave type if the user actually needs to act on it; the
hierarchy is about reducing visual noise, not removing functionality.

------------------------------------------------------------------------

# 9. Balance Card Anatomy

Recommended:

``` text
CASUAL LEAVE

12 days available
of 12 days

██████████████████
```

The current:

``` text
12.00 / 12.00
```

looks like accounting software.

For employees, a more human representation is preferable:

``` text
12 days available
```

The exact entitlement can remain secondary.

------------------------------------------------------------------------

# 10. Balance Meaning

The UI must clearly distinguish:

``` text
Entitled
Used
Available
Pending
```

Do not display:

``` text
12 / 12
```

without defining what the two numbers represent.

If the backend provides:

``` text
allocated = 12
used = 2
available = 10
```

show the actual business meaning.

------------------------------------------------------------------------

# 11. Recommended Balance Card

Example:

``` text
CASUAL LEAVE

10 days
available

2 used · 12 allotted

██████████████░░
```

This is clearer than:

``` text
12.00 / 12.00
```

------------------------------------------------------------------------

# 12. Balance Progress

Progress bars should represent something meaningful.

Recommended:

``` text
used / entitled
```

or:

``` text
available / entitled
```

depending on the chosen visual model.

The label must make the meaning obvious.

Do not show a progress bar without knowing what it represents.

------------------------------------------------------------------------

# 13. Zero Balance

If available balance is zero:

``` text
0 days available
```

Use a restrained warning/neutral state.

Do not make every zero balance a bright red warning.

Zero is a valid business value.

------------------------------------------------------------------------

# 14. Unlimited / Non-Applicable Leave

If a leave type has no fixed balance:

Do not display:

``` text
0 / 0
```

as though the user has no leave.

Use a domain-specific representation such as:

``` text
As needed
```

or:

``` text
Not applicable
```

only if the backend/domain model supports that interpretation.

------------------------------------------------------------------------

# 15. Leave History

The history table is the main record view.

Current columns:

``` text
Type
From
To
Days
Reason
Status
Action
```

This is a good foundation.

------------------------------------------------------------------------

# 16. Date Formatting

Do not expose raw API dates such as:

``` text
2026-08-14
```

in normal UI.

Use:

``` text
14 Aug 2026
```

or a compact range:

``` text
14–16 Aug 2026
```

when appropriate.

------------------------------------------------------------------------

# 17. Leave Date Range

If start and end are the same:

``` text
14 Aug 2026
```

not:

``` text
14 Aug 2026 → 14 Aug 2026
```

If different:

``` text
14 Aug – 16 Aug 2026
```

------------------------------------------------------------------------

# 18. Days

Prefer:

``` text
1 day
2 days
0.5 day
```

rather than:

``` text
1.00
2.00
0.50
```

unless the business system explicitly requires decimal precision.

------------------------------------------------------------------------

# 19. Reason

If a reason exists:

``` text
Family function
```

If no reason exists:

``` text
—
```

Do not display:

``` text
no reason
```

as a red error unless the absence of a reason is actually invalid.

------------------------------------------------------------------------

# 20. Status

Statuses should be clear and semantic:

``` text
Pending
Approved
Rejected
Cancelled
```

Possible additional states:

``` text
Withdrawn
Partially Approved
```

only if supported by the backend.

------------------------------------------------------------------------

# 21. Status Badge

Use the global status badge system.

Suggested semantics:

``` text
Pending   → Warning
Approved  → Success
Rejected  → Danger
Cancelled → Neutral
```

Do not rely on color alone.

The text must always be present.

------------------------------------------------------------------------

# 22. Rejected Requests

The screenshot currently shows:

``` text
Rejected
no reason
```

This should be improved.

If a rejection reason exists:

``` text
Rejected

Reason:
Leave balance unavailable
```

If no reason exists:

``` text
Rejected
```

with no fake explanation.

Do not manufacture a rejection reason.

------------------------------------------------------------------------

# 23. Action Column

Actions should depend on status.

Examples:

### Pending

``` text
View
Cancel
```

if cancellation is allowed.

### Approved

``` text
View
```

### Rejected

``` text
View
Apply Again
```

only if the business workflow supports it.

Do not show actions that cannot be performed.

------------------------------------------------------------------------

# 24. Leave Detail

Clicking a leave record should open a detail view.

Possible content:

``` text
Casual Leave

14 Aug 2026
1 day

Reason
Family function

Status
Rejected

Reviewer
Studio Owner

Reviewed
14 Aug 2026

Rejection reason
Insufficient balance
```

The exact fields depend on backend data.

------------------------------------------------------------------------

# 25. Apply for Leave

The application workflow should be simple.

Suggested form:

``` text
Leave Type
[ Casual Leave        ]

From
[ 20 Aug 2026 ]

To
[ 22 Aug 2026 ]

Duration
3 days

Reason
[________________________]

              [Cancel] [Submit Request]
```

------------------------------------------------------------------------

# 26. Duration Calculation

The frontend may display the duration returned/calculated according to
the approved attendance/leave business rules.

Do not assume:

``` text
end date - start date + 1
```

is always correct.

The system may need to account for:

-   weekends
-   holidays
-   half-days
-   studio work calendar

The backend/domain service should remain the source of truth.

------------------------------------------------------------------------

# 27. Half-Day Leave

If supported:

``` text
Duration
○ Full Day
○ First Half
○ Second Half
```

The UI should only show this if the backend supports half-day leave.

------------------------------------------------------------------------

# 28. Leave Type Availability

When selecting a leave type, the user should be able to understand
availability.

Example:

``` text
Casual Leave
10 days available
```

This helps prevent failed submissions.

However, the server must still validate the final request.

------------------------------------------------------------------------

# 29. Insufficient Balance

If the selected leave type has insufficient balance:

``` text
Only 1 day of Casual Leave is available.
```

The user should be able to change dates/type.

Do not rely only on a generic submission error.

------------------------------------------------------------------------

# 30. Submission State

On submission:

``` text
[Submitting...]
```

Prevent duplicate requests.

After success:

``` text
Leave request submitted.
```

Then update the relevant history/balance from the confirmed backend
response.

------------------------------------------------------------------------

# 31. Approval Workflow

For authorized approvers:

``` text
Approvals

Pending
Approved
Rejected
```

The default view should prioritize pending requests.

------------------------------------------------------------------------

# 32. Approval Row

Suggested:

``` text
Employee
Leave
Dates
Days
Reason
Requested
Action
```

Example:

``` text
Rahul Sharma
Casual Leave
20–22 Aug
3 days
Family function
Today

[Approve] [Reject]
```

------------------------------------------------------------------------

# 33. Approval Detail

Before approval, the approver should have enough context:

``` text
Employee
Current balance
Leave type
Requested dates
Duration
Reason
Previous relevant requests
```

Do not overload the approval screen with unrelated employee information.

------------------------------------------------------------------------

# 34. Approve Action

Approve should be a clear positive action.

After server confirmation:

``` text
Leave request approved.
```

The request should leave the pending list or update to approved state.

------------------------------------------------------------------------

# 35. Reject Action

Reject should generally require a reason if the business workflow
requires accountability.

Example:

``` text
Reject Leave Request

Reason
[________________________]

[Cancel] [Reject Request]
```

Do not require a reason if the backend/business rules explicitly allow
rejection without one.

------------------------------------------------------------------------

# 36. Admin Balance Management

If admins can modify balances, keep that workflow away from normal
employee balance cards.

Possible:

``` text
Leave Settings
Employee Leave Balance
```

This belongs inside administration/settings or the People module rather
than the employee's normal Leave page.

------------------------------------------------------------------------

# 37. Leave Page Layout

Recommended desktop structure:

``` text
Page Header

Leave Balance
┌──────────┬──────────┬──────────┬──────────┐
│ Casual   │ Sick     │ Earned   │ Comp Off │
└──────────┴──────────┴──────────┴──────────┘

Other Leave Types
[compact / expandable]

Leave History
┌─────────────────────────────────────────────┐
│ Type │ Dates │ Days │ Reason │ Status │ ... │
└─────────────────────────────────────────────┘
```

------------------------------------------------------------------------

# 38. Balance Grid

Desktop:

``` text
4 columns
```

Tablet:

``` text
2 columns
```

Mobile:

``` text
1 column
```

If the product retains eight visible cards, use the same responsive
rules.

------------------------------------------------------------------------

# 39. History Table

Desktop should remain table-based.

Mobile should not simply squeeze seven columns into a tiny viewport.

Use:

``` text
Leave Request Card
```

or:

``` text
stacked row
```

Example:

``` text
Casual Leave
20–22 Aug 2026
3 days

Family function

Pending

[View]
```

------------------------------------------------------------------------

# 40. Filters

Once leave history grows, provide useful filters:

``` text
Leave Type
Status
Date Range
```

Do not add filters merely because tables traditionally have filters.

Start with the filters users actually need.

------------------------------------------------------------------------

# 41. Search

A search box is not necessary for a small personal leave history.

For admin approval lists with many employees, employee search may become
useful.

------------------------------------------------------------------------

# 42. Leave Page Visual Identity

Unlike Attendance, Leave can have a slightly softer visual tone.

Still use:

``` text
Warm cream
Deep navy
Muted gray
Orange primary action
Semantic status colors
```

Avoid making the page overly colorful.

------------------------------------------------------------------------

# 43. Architecture Identity

Do not use project photography on Leave.

Architecture identity should come through:

-   typography
-   spacing
-   warm materials palette
-   restrained geometry

Leave is a people/operations workflow.

------------------------------------------------------------------------

# 44. Background

Use the global neutral background.

Optional:

``` text
very subtle architectural line/grid
```

Do not use large images.

------------------------------------------------------------------------

# 45. Empty State

If there are no leave requests:

``` text
No leave requests yet.

Your submitted leave requests will appear here.

[Apply for Leave]
```

For an admin approval queue:

``` text
No pending approvals.

You're all caught up.
```

------------------------------------------------------------------------

# 46. No Balance Data

If leave balances are still being configured:

``` text
Leave balances are not available yet.

Please contact your studio administrator.
```

Do not show:

``` text
0 / 0
```

because that implies an actual zero entitlement.

------------------------------------------------------------------------

# 47. Loading State

Balance cards:

``` text
Skeleton
```

History:

``` text
Table row skeletons
```

Do not show fake balances while loading.

------------------------------------------------------------------------

# 48. Error State

If balances fail:

``` text
Couldn't load leave balances.

[Retry]
```

If history fails:

``` text
Couldn't load leave history.

[Retry]
```

One failed section should not unnecessarily hide the other.

------------------------------------------------------------------------

# 49. Permission State

Employee:

``` text
My Leaves
Apply
```

Admin:

``` text
Overview
Approvals
```

Users should only see actions permitted by their role.

Do not rely solely on hiding buttons; the backend remains authoritative.

------------------------------------------------------------------------

# 50. Data Rules

The frontend must not invent:

-   leave entitlement
-   available balance
-   duration
-   approval status
-   reviewer
-   rejection reason
-   holiday/weekend rules

All business calculations should come from the appropriate domain/API
layer.

------------------------------------------------------------------------

# 51. Current Screenshot --- Specific Issues

The screenshot currently has:

``` text
12.00 / 12.00
8.00 / 8.00
15.00 / 15.00
```

This is visually precise but semantically unclear.

It also has:

``` text
2026-08-14
```

which should use the global human-readable date format.

The rejected request:

``` text
Rejected
no reason
```

should not display a red "no reason" message unless missing reason is
itself an error.

The eight-card grid is functional but can be made less repetitive
through stronger hierarchy.

------------------------------------------------------------------------

# 52. Component Reuse

Use:

``` text
PageHeader
BalanceCard
StatusBadge
DataTable
Button
Modal / Drawer
FormField
Select
DatePicker
EmptyState
ErrorState
Skeleton
Toast
```

Reuse global components instead of creating Leave-specific copies.

------------------------------------------------------------------------

# 53. Possible Leave-Specific Components

``` text
LeaveBalanceGrid
LeaveBalanceCard
LeaveHistoryTable
LeaveRequestForm
LeaveDetail
ApprovalQueue
ApprovalDetail
```

These should compose global components.

------------------------------------------------------------------------

# 54. Explicitly Do Not Build

Unless separately requested:

-   leave gamification
-   leave streaks
-   decorative HR illustrations
-   random vacation stock photos
-   employee leave leaderboard
-   fake leave analytics
-   complex leave charts
-   automatic frontend leave calculations that bypass domain rules

------------------------------------------------------------------------

# 55. Acceptance Criteria

The Leave page is complete when:

-   balance meaning is clear
-   available/used/entitled values are distinguishable
-   Apply for Leave is obvious
-   leave history is readable
-   dates use consistent formatting
-   statuses are clear
-   rejection reasons are truthful
-   admin approvals are permission-controlled
-   employee and admin workflows are appropriately separated
-   mobile history is usable
-   loading/empty/error states exist
-   no business rules are invented in the frontend
-   related Leave navigation remains inside its parent module
-   the visual treatment remains professional and restrained

------------------------------------------------------------------------

# 56. AI Coding Agent Instruction

Treat the supplied screenshot as the current prototype/reference.

Do not reproduce it blindly.

Preserve the useful structure:

``` text
Leave balances
+
Leave history
+
Apply
+
Approvals
```

Then implement the hierarchy and behavior described in this document.

Before making assumptions about leave calculations, inspect the existing
backend/domain/API contract.

If the backend does not yet define something:

-   do not invent production business rules;
-   use a clearly marked UI placeholder only where necessary;
-   keep the implementation easy to adapt once the rule is finalized.

------------------------------------------------------------------------

## End of Leave Page Specification
