# OFFSITE Studio ERP --- Attendance Page Specification

**Document:** `attendance.md`\
**Status:** Page-specific redesign specification\
**Page:** Attendance\
**Route:** `/attendance`

------------------------------------------------------------------------

# 1. Purpose

Attendance is one of the core reasons the studio is adopting OFFSITE.

The page must make daily attendance extremely fast while still giving
employees and administrators enough history to understand attendance
over time.

The primary questions are:

1.  Have I checked in today?
2.  What is my current attendance status?
3.  How many days have I been present/late/absent?
4.  What happened on a particular date?
5.  Can an administrator manage attendance efficiently?

This page should feel like a **studio operations tool**, not a generic
HR dashboard.

------------------------------------------------------------------------

# 2. Current Screenshot Assessment

The current page contains:

``` text
Page header
    ↓
My Attendance / Today / Calendar / Bulk Entry
    ↓
Today's summary
    ↓
Month totals
    ↓
Monthly calendar
```

The basic information architecture is strong.

The main opportunity is to make the hierarchy clearer and make the
experience more useful for both:

-   normal employees
-   studio administrators/owners

------------------------------------------------------------------------

# 3. Important Navigation Change

The current page exposes:

``` text
My Attendance
Today
Calendar
Bulk Entry
```

as four buttons in the page header.

Do not automatically turn all of these into separate sidebar entries.

They belong to the Attendance module.

Recommended:

``` text
Attendance ▾

    My Attendance
    Calendar
    Bulk Entry
```

The main Attendance page remains the primary destination.

------------------------------------------------------------------------

# 4. Attendance Module Structure

Conceptual navigation:

``` text
Attendance
├── My Attendance
├── Calendar
└── Bulk Entry
```

For an administrator, the Attendance module may additionally expose:

``` text
Team Attendance
```

if the backend/business requirements support it.

Do not add this as a separate top-level sidebar item.

------------------------------------------------------------------------

# 5. Role-Aware Page

Attendance needs role-aware behavior.

## Employee

Prioritize:

-   today's check-in/out
-   current status
-   personal monthly record
-   personal calendar

## Studio Admin / Owner

Prioritize:

-   today's studio attendance
-   team status
-   late/absent employees
-   bulk entry
-   attendance corrections
-   monthly overview

The same module can serve both roles without creating separate products.

------------------------------------------------------------------------

# 6. Page Header

Recommended:

``` text
Attendance

Track your daily attendance and monthly record.

                         [My Attendance] [Calendar] [Bulk Entry]
```

For admin users, the primary context may instead be:

``` text
Attendance

Monitor attendance across the studio.

                         [Today] [Calendar] [Bulk Entry]
```

The exact subtitle should adapt to the user role.

------------------------------------------------------------------------

# 7. Page Header Actions

The current button structure is reasonable.

Recommended hierarchy:

``` text
Primary:
My Attendance / Today

Secondary:
Calendar

Secondary:
Bulk Entry
```

Do not make every button visually primary.

------------------------------------------------------------------------

# 8. Today's Attendance Card

The current "TODAY" card is useful and should remain conceptually.

Current information:

``` text
Check-in
Check-out
Hours
Day complete
```

This should become the primary attendance action area.

------------------------------------------------------------------------

# 9. Employee Today's Card

Suggested structure:

``` text
TODAY
Saturday, 15 August

Check-in
09:21 AM

Check-out
—

Worked
7h 14m

[ Check Out ]
```

If the employee has not checked in:

``` text
TODAY

You haven't checked in yet.

[ Check In ]
```

------------------------------------------------------------------------

# 10. Attendance Action State

The primary action must reflect the actual state.

Possible states:

``` text
Not Checked In
    ↓
Checked In
    ↓
Checked Out
```

Example:

### Before check-in

``` text
[ Check In ]
```

### After check-in

``` text
Checked in at 09:21 AM

[ Check Out ]
```

### After checkout

``` text
09:21 AM — 06:04 PM
8h 43m

Day complete
```

Never show "Day complete" immediately after check-in.

------------------------------------------------------------------------

# 11. Current Screenshot Issue

The screenshot shows:

``` text
Check-in   09:21 am
Check-out  09:21 am
Hours      0.00 h
Day complete
```

This is logically inconsistent unless this is deliberately seeded test
data.

The production UI must derive these states from the actual attendance
record.

If checkout has not happened:

``` text
Check-out
—
```

and the day should not be marked complete.

------------------------------------------------------------------------

# 12. Today's Status

Use a clear semantic status.

Possible:

``` text
Present
Checked In
Checked Out
Late
On Leave
Absent
Work From Home
Half Day
```

The exact status model must follow the backend.

Do not infer status from arbitrary timestamps on the frontend.

------------------------------------------------------------------------

# 13. Status Banner

A small contextual status banner may appear inside the Today card.

Examples:

``` text
● Checked in
```

``` text
✓ Day complete
```

``` text
● Work from home
```

``` text
⚠ Late check-in
```

Keep it restrained.

------------------------------------------------------------------------

# 14. Check-In Interaction

Check-in should be a fast action.

Ideal flow:

``` text
Open Attendance
        ↓
See current status
        ↓
[Check In]
        ↓
Server confirms
        ↓
Checked in at 09:21 AM
```

Avoid unnecessary modal forms for a basic check-in unless the business
rules require location, note or other confirmation.

------------------------------------------------------------------------

# 15. Check-Out Interaction

Same principle:

``` text
[Check Out]
```

should require minimal friction.

After confirmation:

``` text
Check-out
06:02 PM

Worked
8h 41m

✓ Day complete
```

------------------------------------------------------------------------

# 16. Confirmation Requirements

Do not introduce a confirmation dialog for every simple check-in if the
business process does not require it.

If confirmation is needed:

``` text
Check in now?

Your attendance will be recorded at 09:21 AM.

[Cancel] [Check In]
```

Keep it concise.

------------------------------------------------------------------------

# 17. Month Totals

The current "MONTH TOTALS" card is useful.

It should remain visible but can be improved visually.

Current categories:

``` text
Present
Late
Half Day
Absent
Work From Home
On Leave
```

------------------------------------------------------------------------

# 18. Month Summary Layout

Recommended:

``` text
AUGUST 2026

Present       18
Late           2
Half Day       1
Absent         0
WFH            3
On Leave       1
```

Use compact rows rather than making every category a giant metric card.

------------------------------------------------------------------------

# 19. Summary Visual Hierarchy

The most important number should be:

``` text
Present
```

Secondary:

``` text
Late
Half Day
Absent
WFH
On Leave
```

Semantic colors may be used as small indicators.

Do not turn the entire text into different bright colors.

------------------------------------------------------------------------

# 20. Calendar

The monthly calendar is an important part of the page.

It should answer:

> "What happened on each day?"

The current large calendar structure is appropriate.

------------------------------------------------------------------------

# 21. Calendar Header

Recommended:

``` text
August 2026                         [←] [Today] [→]
```

The month/year should be prominent.

Navigation should be compact.

------------------------------------------------------------------------

# 22. Calendar Week Header

Use:

``` text
SUN  MON  TUE  WED  THU  FRI  SAT
```

Maintain consistent alignment.

------------------------------------------------------------------------

# 23. Calendar Day Cell

A day cell may contain:

``` text
15
● Present
```

or:

``` text
15
WFH
09:21 AM
```

The cell should not contain excessive information.

------------------------------------------------------------------------

# 24. Attendance Calendar Indicators

Use a restrained indicator system.

Possible:

``` text
Green   → Present
Orange  → Late
Red     → Absent
Blue    → WFH
Purple  → Leave
Neutral → Weekend / no attendance
```

These colors should follow the global semantic palette.

Do not introduce new colors outside the design system.

------------------------------------------------------------------------

# 25. Calendar Selected Day

Selected day should have a clear but subtle treatment.

Example:

``` text
┌─────────────┐
│ 15       ●  │
│             │
│ Present     │
│ 09:21 AM    │
└─────────────┘
```

The selected state should not become a giant colored block.

------------------------------------------------------------------------

# 26. Today's Date

Today should be identifiable independently of selection.

Possible:

-   subtle outline
-   small orange marker
-   stronger date text

Do not use multiple competing indicators.

------------------------------------------------------------------------

# 27. Calendar Interaction

Clicking a day may open:

-   day detail
-   attendance record
-   check-in/out times
-   status
-   notes if available

For an employee, this should remain personal.

For an admin, it may show the team attendance for that date.

------------------------------------------------------------------------

# 28. Calendar Hover

Desktop hover may reveal concise information.

Example:

``` text
15 Aug
Present
09:21 AM – 06:02 PM
8h 41m
```

Do not rely on hover alone for essential information.

------------------------------------------------------------------------

# 29. Weekends

Weekend styling should be subtle.

Do not make weekend columns dramatically different unless the studio has
a custom workweek.

The system should follow the studio's configured work calendar.

------------------------------------------------------------------------

# 30. Holidays

If holidays are supported, show them distinctly from absence.

Example:

``` text
15
Independence Day
Holiday
```

Do not count a holiday as absent.

------------------------------------------------------------------------

# 31. Work From Home

WFH should be visually distinguishable from Present.

Example:

``` text
● WFH
```

Do not treat WFH as absence.

The exact attendance calculation remains a backend/business rule.

------------------------------------------------------------------------

# 32. Leave

Leave should be visually distinct.

Example:

``` text
● On Leave
```

If the leave has a type:

``` text
Casual Leave
Sick Leave
```

the detail view can show it.

The calendar should remain compact.

------------------------------------------------------------------------

# 33. Late Attendance

Late should communicate:

``` text
Late · 09:21 AM
```

rather than only showing an orange dot.

If the studio has a configured check-in threshold, the frontend should
use the backend's resulting status.

Do not hard-code a "9:00 AM" rule in the page.

------------------------------------------------------------------------

# 34. Attendance Corrections

Employees may need a way to request correction where the business
workflow supports it.

Example:

``` text
Forgot to check out?

[Request Correction]
```

This should not directly modify attendance unless the user has
permission.

------------------------------------------------------------------------

# 35. Admin Attendance

For administrators, the Attendance module should support a team-oriented
view.

Possible:

``` text
Today's Attendance

Present     6
Late        1
On Leave    1
Absent      0
WFH         0
```

Then:

``` text
Employee          Status       Check-in
Amit              Present      09:02 AM
Rahul             Late         09:21 AM
Meera             On Leave     —
```

This may be implemented as a separate view inside Attendance.

------------------------------------------------------------------------

# 36. Bulk Entry

Bulk Entry should be treated as an administrative workflow.

It should allow an authorized user to record attendance for multiple
employees efficiently.

Possible layout:

``` text
Date: 15 Aug 2026

Employee        Status       Check-in    Check-out

Amit            Present      09:02       06:10
Rahul            Late         09:21       06:03
Meera            WFH          —           —

                         [Save Attendance]
```

Do not expose Bulk Entry to users without permission.

------------------------------------------------------------------------

# 37. Bulk Entry Safety

Because attendance is sensitive operational data:

-   show selected date clearly
-   validate records
-   prevent accidental overwrite where possible
-   show unsaved changes
-   confirm successful save
-   report partial failures

------------------------------------------------------------------------

# 38. Attendance Page Layout

Desktop preferred:

``` text
Page Header

┌───────────────────────┬────────────────────────────────────────┐
│ Today's Attendance    │                                        │
│                       │                                        │
│ Check-in              │            Monthly Calendar            │
│ Check-out             │                                        │
│ Hours                 │                                        │
│ Status                │                                        │
│                       │                                        │
└───────────────────────┴────────────────────────────────────────┘

┌───────────────────────┐
│ Month Summary         │
│                       │
│ Present               │
│ Late                  │
│ Half Day              │
│ Absent                │
│ WFH                   │
│ Leave                 │
└───────────────────────┘
```

The calendar should occupy the majority of horizontal space.

------------------------------------------------------------------------

# 39. Desktop Width

Recommended:

``` text
Left column:
~30–32%

Calendar:
~68–70%
```

This preserves the calendar's usability.

Do not make the Today card so wide that the calendar becomes cramped.

------------------------------------------------------------------------

# 40. Tablet

Tablet may use:

``` text
Today's Attendance
Month Summary

Calendar
```

as stacked sections if necessary.

Alternatively:

``` text
Today + summary
```

can remain side-by-side above the calendar.

------------------------------------------------------------------------

# 41. Mobile

Mobile order:

``` text
Page Header
↓
Today's Attendance
↓
Primary Check In/Out action
↓
Month Summary
↓
Calendar
```

The calendar should be horizontally usable or replaced by a
mobile-friendly date list if the implementation requires it.

Do not shrink a seven-column calendar until text becomes unreadable.

------------------------------------------------------------------------

# 42. Mobile Calendar

Preferred options:

### Option A

Scrollable calendar with readable cells.

### Option B

Month calendar followed by selected-day detail.

### Option C

Compact calendar + attendance list.

The final choice should depend on implementation constraints.

The key requirement is readability.

------------------------------------------------------------------------

# 43. Attendance Data Density

This page can be denser than the Dashboard because users come here
specifically to work with attendance.

Still avoid:

-   giant tables
-   unnecessary cards
-   excessive decoration
-   multiple competing charts

------------------------------------------------------------------------

# 44. Visual Identity

Attendance is an operational page.

Therefore:

``` text
Architecture identity:
subtle

Operational clarity:
strong
```

Do not put architectural project imagery on this page.

------------------------------------------------------------------------

# 45. Background

Use the global warm neutral background.

A subtle architectural grid may be used, but it should be almost
invisible.

The attendance calendar itself provides enough visual structure.

------------------------------------------------------------------------

# 46. Card Styling

Use the global card system.

Avoid making every small area a separate floating card.

The calendar should feel like a single working surface.

------------------------------------------------------------------------

# 47. Current Screenshot --- Specific Improvements

The screenshot currently has:

``` text
Today's card
Month totals card
Large calendar
```

Keep this structure.

Improve:

1.  Make attendance action state truthful.
2.  Make status more prominent.
3.  Make month summary easier to scan.
4.  Make calendar day indicators more consistent.
5.  Make role-specific controls clearer.
6.  Reduce unnecessary visual competition between header buttons.
7.  Move secondary attendance views into the Attendance module
    navigation rather than the global sidebar.

------------------------------------------------------------------------

# 48. Current Sidebar Change

Do not retain this as the permanent global sidebar:

``` text
Attendance
Leaves
Employees
```

as three unrelated top-level concepts if the final navigation hierarchy
supports a People grouping.

Preferred conceptual direction:

``` text
People ▾
    Attendance
    Leaves
    Employees
```

This is subject to the final global navigation specification.

The important rule is:

> Related operational features belong under a meaningful parent module.

------------------------------------------------------------------------

# 49. Data Rules

All attendance values must come from the attendance domain/backend.

Do not:

-   calculate work hours from display strings
-   infer late status independently
-   infer absence from missing frontend records
-   hard-code office timings
-   treat WFH as Present without an approved business rule
-   treat holidays as absence

------------------------------------------------------------------------

# 50. Attendance Calculation Boundary

The backend should determine:

-   attendance status
-   worked hours
-   late status
-   half-day status
-   leave status
-   WFH status
-   holiday status

The frontend displays the result.

------------------------------------------------------------------------

# 51. Loading State

Recommended:

``` text
Today card → skeleton
Month summary → skeleton
Calendar → skeleton grid
```

If one section loads slower, the others may appear first.

------------------------------------------------------------------------

# 52. Empty State

For a new employee with no attendance history:

``` text
No attendance records yet.

Your attendance history will appear here
after your first check-in.
```

The Today action should still be available.

------------------------------------------------------------------------

# 53. Error State

For calendar failure:

``` text
Couldn't load attendance history.

[Retry]
```

Do not remove the Today action if today's status is still available.

------------------------------------------------------------------------

# 54. Check-In Error

Example:

``` text
Couldn't record your check-in.

Please try again.
```

If the backend gives a safe, meaningful reason, show it.

Do not show raw API errors.

------------------------------------------------------------------------

# 55. Permission Error

For employee trying to access bulk entry:

``` text
You don't have permission to manage attendance.
```

Provide:

``` text
[Back to My Attendance]
```

if appropriate.

------------------------------------------------------------------------

# 56. Success Feedback

After check-in:

``` text
Checked in successfully at 09:21 AM.
```

After check-out:

``` text
Checked out successfully at 06:02 PM.
```

The Today card should update immediately from the confirmed response.

------------------------------------------------------------------------

# 57. Attendance Correction Success

Example:

``` text
Correction request submitted.
```

The UI should not mark the attendance as corrected until the backend
confirms the correction.

------------------------------------------------------------------------

# 58. Accessibility

Ensure:

-   check-in/out button has clear accessible name
-   status is not communicated through color alone
-   calendar dates are keyboard accessible where interactive
-   selected date has accessible state
-   screen readers can identify attendance status
-   error messages are associated with relevant controls

------------------------------------------------------------------------

# 59. Performance

Attendance is frequently accessed.

Avoid loading unnecessary historical data.

Prefer:

``` text
Current day
+
requested month
```

rather than loading the employee's entire attendance history every time.

------------------------------------------------------------------------

# 60. Component Reuse

Use:

``` text
PageHeader
Button
StatusBadge
Card
Calendar
Skeleton
EmptyState
ErrorState
Toast
Modal / ConfirmationDialog
```

Do not create separate versions of these components solely for
Attendance.

------------------------------------------------------------------------

# 61. Possible Attendance-Specific Components

If repeated across the module:

``` text
AttendanceTodayCard
AttendanceSummary
AttendanceCalendar
AttendanceDayDetail
AttendanceTable
BulkAttendanceEditor
```

These should compose global components.

------------------------------------------------------------------------

# 62. Explicitly Do Not Build

Unless separately requested:

-   attendance gamification
-   employee leaderboard
-   attendance streak badges
-   motivational quotes
-   giant attendance charts
-   location maps
-   biometric UI
-   face recognition
-   GPS tracking UI
-   random office photography

The page should remain professional and focused.

------------------------------------------------------------------------

# 63. Acceptance Criteria

The Attendance page is complete when:

-   today's attendance state is truthful
-   check-in/out is obvious
-   current status is clear
-   month summary is readable
-   calendar is usable
-   WFH/leave/late/absent are distinguishable
-   admin and employee workflows are separated appropriately
-   bulk entry is permission-controlled
-   no attendance logic is invented in the frontend
-   loading/empty/error states exist
-   mobile layout is usable
-   no architecture imagery distracts from the workflow
-   Attendance subviews are kept inside the Attendance module

------------------------------------------------------------------------

# 64. AI Coding Agent Instruction

**Treat the screenshot as the current prototype, not as an exact visual
implementation requirement.**

Read all global documents before changing the page.

Preserve the useful information architecture:

``` text
Today
Month Summary
Calendar
```

but redesign the presentation according to this specification.

Do not simply reproduce the screenshot pixel-for-pixel.

Do not invent attendance business rules.

If backend behavior is unclear:

1.  inspect the existing attendance API/domain model;
2.  preserve the backend's source of truth;
3.  avoid guessing;
4.  document unresolved UI assumptions.

------------------------------------------------------------------------

## End of Attendance Page Specification
