# OFFSITE Studio ERP --- States & Feedback System

**Document:** `08-STATES-AND-FEEDBACK.md`\
**Status:** Draft --- global system-state and user-feedback contract\
**Parent:** `00-FRONTEND-MASTER.md`\
**Depends on:** `01-DESIGN-SYSTEM.md`, `02-UX-RULES.md`,
`04-COMPONENT-SYSTEM.md`, `07-DATA-DISPLAY.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines how OFFSITE communicates system state to users.

The interface must never leave users wondering:

-   Is the page loading?
-   Did my action work?
-   Is there no data?
-   Did the request fail?
-   Do I have permission?
-   Did the server receive my changes?
-   Is something still processing?

The core principle is:

> **Every meaningful system state should be visible, understandable, and
> recoverable where possible.**

------------------------------------------------------------------------

# 2. State Categories

The frontend should intentionally support:

``` text
Initial
Loading
Refreshing
Populated
Empty
Submitting
Success
Validation Error
Request Error
Permission Denied
Unauthorized / Session Expired
Not Found
Offline / Network Failure
Partial Data
Processing
```

Not every component needs every state.

------------------------------------------------------------------------

# 3. Initial State

Initial state occurs before meaningful data has been loaded.

Do not display fake business values while waiting.

Bad:

``` text
Active Projects
0
```

when the actual value has not loaded.

Prefer:

``` text
Active Projects
[loading]
```

or an appropriate skeleton.

------------------------------------------------------------------------

# 4. Loading State

Loading should preserve the intended page structure.

Prefer skeletons for:

-   dashboard metrics
-   project cards
-   tables
-   detail sections
-   profile information

Example:

``` text
┌──────────────────────┐
│ ███████████          │
│ █████               │
│                     │
│ ███████████████     │
└──────────────────────┘
```

The skeleton should roughly match the final content shape.

------------------------------------------------------------------------

# 5. Loading Rules

Do:

-   preserve layout
-   indicate what is loading
-   keep already-loaded content visible where possible
-   use localized loading states for localized actions

Avoid:

-   blank screens
-   full-screen spinners for every request
-   replacing the entire page when only one component is loading
-   fake data

------------------------------------------------------------------------

# 6. Initial Page Loading

For a page with several independent sections:

Prefer:

``` text
Page shell loads
↓
Header appears
↓
Sections load independently
```

rather than:

``` text
Everything waits
↓
One spinner
↓
Entire page suddenly appears
```

This makes the application feel faster.

------------------------------------------------------------------------

# 7. Refreshing State

Refreshing is different from initial loading.

If existing data is already visible:

``` text
Existing data
+
subtle refresh indicator
```

Do not unnecessarily remove the current data.

Example:

``` text
Projects                         ↻

[existing project list]
```

------------------------------------------------------------------------

# 8. Button Loading

When a user submits an action:

``` text
[Save Project]
```

becomes:

``` text
[Saving...]
```

Rules:

-   prevent duplicate submission
-   preserve button dimensions
-   disable conflicting actions where necessary
-   restore normal state after response

------------------------------------------------------------------------

# 9. Success State

Success should confirm that the server has actually accepted the
operation.

Examples:

``` text
Project created successfully.
```

``` text
Attendance marked successfully.
```

``` text
Document uploaded successfully.
```

Use a toast for short confirmation.

Use persistent UI when the result needs further attention.

------------------------------------------------------------------------

# 10. Never Fake Success

Do not show:

``` text
Saved!
```

before the backend confirms success.

The frontend must not assume that:

``` text
request started = operation succeeded
```

------------------------------------------------------------------------

# 11. Optimistic UI

Optimistic updates may be used only when:

-   failure is easy to recover from
-   the interaction is simple
-   rollback is reliable
-   the product experience benefits materially

For important financial, attendance, permission or destructive
operations:

Prefer confirmed server state unless the architecture explicitly
supports safe optimistic behavior.

------------------------------------------------------------------------

# 12. Validation Error

Validation errors are user-correctable problems.

Example:

``` text
Project name *
[                    ]

Project name is required.
```

Rules:

-   show error near the field
-   explain what needs correction
-   preserve valid input
-   do not use technical API messages directly

------------------------------------------------------------------------

# 13. Form-Level Validation

If multiple fields fail:

``` text
Please review the highlighted fields.
```

Then identify each field's specific problem.

Do not force users to discover errors one at a time if several are
already known.

------------------------------------------------------------------------

# 14. Server Validation Error

If the backend rejects submitted data:

The frontend should translate the response into a useful message where
possible.

Example:

``` text
This project code is already in use.
```

not:

``` text
409 CONFLICT
```

------------------------------------------------------------------------

# 15. General Request Error

If a normal request fails:

``` text
We couldn't load projects.

[Retry]
```

The error should be concise.

Do not expose:

-   stack traces
-   SQL errors
-   internal URLs
-   implementation details

to normal users.

------------------------------------------------------------------------

# 16. Retry

Use Retry when the problem may be temporary.

Good examples:

-   failed API request
-   timeout
-   network interruption
-   failed image load
-   failed document preview

Example:

``` text
We couldn't load attendance.

[Retry]
```

Retry should actually repeat the relevant operation.

------------------------------------------------------------------------

# 17. Retry Protection

Avoid uncontrolled automatic retries.

A failed request should not produce a loop of:

``` text
request
→ fail
→ request
→ fail
→ request
→ fail
```

unless the networking layer explicitly manages bounded retries.

------------------------------------------------------------------------

# 18. Network Failure

When connectivity is unavailable:

``` text
Connection lost.

Check your internet connection and try again.
```

For forms, preserve user-entered information where technically possible.

Do not silently discard entered data.

------------------------------------------------------------------------

# 19. Offline State

If the application is not designed for offline operation:

Do not pretend it is.

Clearly communicate when an action requires a connection.

Example:

``` text
You're offline.

Changes cannot be saved until you're connected again.
```

------------------------------------------------------------------------

# 20. Permission Denied

When the user is authenticated but does not have permission:

``` text
You don't have permission to view this page.
```

If appropriate:

``` text
Return to Dashboard
```

Do not expose sensitive information in the explanation.

------------------------------------------------------------------------

# 21. Unauthorized / Session Expired

If the session has expired:

``` text
Your session has expired.

Please sign in again.
```

Where possible:

-   preserve intended destination
-   return user to it after successful authentication
-   never expose authentication tokens

------------------------------------------------------------------------

# 22. Not Found

For a missing record or invalid route:

``` text
We couldn't find that project.

[Back to Projects]
```

Do not show raw:

``` text
404
```

as the only explanation.

The technical status may exist visually as secondary information if
useful.

------------------------------------------------------------------------

# 23. Global 404

For unknown application routes:

``` text
Page not found.

The page you're looking for doesn't exist.

[Go to Dashboard]
```

Keep it consistent with OFFSITE's visual language.

------------------------------------------------------------------------

# 24. Server Error

For unexpected server-side failures:

``` text
Something went wrong.

We couldn't complete this request.

[Try Again]
```

Avoid exposing server implementation details.

------------------------------------------------------------------------

# 25. Partial Data

Sometimes one part of a page fails while other parts work.

Do not hide the entire page.

Example:

``` text
Dashboard

Attendance       ✓ loaded
Projects         ✓ loaded

Finance
────────────────────────
We couldn't load finance data.

[Retry]
```

The user should still be able to use the functioning parts.

------------------------------------------------------------------------

# 26. Empty State

Empty means:

> The request succeeded, but there is currently no data.

This is fundamentally different from an error.

Correct:

``` text
No projects yet.

[Create Project]
```

Incorrect:

``` text
No projects.
```

when the API actually failed.

------------------------------------------------------------------------

# 27. Empty vs Error

The frontend must distinguish:

``` text
200 + []
→ Empty

4xx / 5xx
→ Error

Network failure
→ Network Error
```

Do not show an empty state when data loading failed.

------------------------------------------------------------------------

# 28. Empty State by Context

Examples:

### Projects

``` text
No projects yet.

Create your first project to begin tracking
work across the studio.

[Create Project]
```

### Documents

``` text
No documents yet.

Upload a document to get started.

[Upload Document]
```

### Tasks

``` text
No tasks assigned.

You're currently clear.
```

The wording should reflect the user's context.

------------------------------------------------------------------------

# 29. Empty State Actions

Provide a primary action only when one logically exists.

Do not show:

``` text
[Create]
```

on a page where the current user has no permission to create records.

------------------------------------------------------------------------

# 30. Processing State

Some operations may take time:

-   document processing
-   report generation
-   file upload
-   data import
-   AI processing if introduced

Communicate:

``` text
Processing...
```

or a more specific message.

Do not show fake percentage progress unless actual progress is
available.

------------------------------------------------------------------------

# 31. Real vs Indeterminate Progress

### Real progress

If the system knows:

``` text
68%
```

show it.

### Indeterminate

If the system does not know:

``` text
Processing...
```

Do not invent:

``` text
73%
```

just because an animation looks better.

------------------------------------------------------------------------

# 32. Upload States

Recommended:

``` text
Selected
↓
Uploading
↓
Processing
↓
Complete
```

Failure:

``` text
Upload failed
[Retry]
```

The user should be able to identify which file failed when multiple
files are involved.

------------------------------------------------------------------------

# 33. File Upload Progress

If actual upload progress is available:

``` text
Floor Plan.pdf
██████████████░░░ 82%
```

If not:

``` text
Uploading...
```

Do not fake a progress percentage.

------------------------------------------------------------------------

# 34. Delete Flow

Recommended:

``` text
User selects Delete
↓
Confirmation dialog
↓
User confirms
↓
Button becomes "Deleting..."
↓
Server confirms
↓
Record disappears
↓
Success feedback
```

If deletion fails:

``` text
We couldn't delete this project.

[Retry]
```

The record should not disappear permanently from the UI unless the
backend confirms deletion.

------------------------------------------------------------------------

# 35. Bulk Action State

When multiple records are selected:

``` text
12 selected

[Export] [Assign] [Delete]
```

During processing:

``` text
Updating 12 records...
```

After completion:

``` text
12 records updated successfully.
```

If some fail:

``` text
9 records updated.
3 records could not be updated.

[View details]
```

Do not silently ignore partial failure.

------------------------------------------------------------------------

# 36. Permission-Based Empty State

If a user cannot create records, do not say:

``` text
No projects yet.

[Create Project]
```

if they have no create permission.

Instead:

``` text
No projects available.
```

or an appropriate read-only explanation.

------------------------------------------------------------------------

# 37. Disabled Controls

Disable controls when:

-   the action is genuinely unavailable
-   the reason is reasonably understandable
-   there is no better contextual alternative

Avoid disabling controls merely to enforce backend rules.

------------------------------------------------------------------------

# 38. Disabled vs Hidden

### Hide

Use when the user should not interact with or discover the action.

### Disable

Use when the action is relevant but temporarily unavailable.

Example:

``` text
Save
```

may be disabled while nothing has changed.

But a user without permission should not necessarily see an unusable
administrative action.

------------------------------------------------------------------------

# 39. Confirmation Feedback

After a confirmation:

``` text
Delete Project?
```

do not immediately show:

``` text
Project deleted.
```

The sequence must be:

``` text
Confirm
↓
Processing
↓
Server response
↓
Success / failure
```

------------------------------------------------------------------------

# 40. Toast Duration

Short-lived success messages should remain long enough to read.

Typical:

``` text
~3–5 seconds
```

Critical errors should generally persist until dismissed or resolved.

Exact timing may be implemented through the frontend notification
system.

------------------------------------------------------------------------

# 41. Toast Position

Use a consistent global position.

Recommended:

``` text
Top-right
```

or another globally approved location.

Do not place toasts randomly depending on the page.

------------------------------------------------------------------------

# 42. Toast Stacking

If multiple events occur:

-   stack them predictably
-   limit excessive accumulation
-   prioritize important messages

Do not allow 15 success toasts to cover the application.

------------------------------------------------------------------------

# 43. Error Message Language

Use plain language.

Bad:

``` text
Request failed due to unexpected upstream response.
```

Better:

``` text
We couldn't load the project.
```

When useful:

``` text
Please try again.
```

------------------------------------------------------------------------

# 44. Error Message Specificity

Be specific when the system knows what happened.

Bad:

``` text
Something went wrong.
```

Better:

``` text
This project code is already in use.
```

Use generic errors only when the underlying reason genuinely cannot be
safely communicated.

------------------------------------------------------------------------

# 45. Security and Errors

Never expose:

-   database errors
-   stack traces
-   internal hostnames
-   access tokens
-   secret keys
-   raw authorization details
-   sensitive API responses

Error UI is part of the security boundary.

------------------------------------------------------------------------

# 46. Session Expiry During Editing

If a user's session expires while editing:

Preferred behavior:

1.  detect authorization failure
2.  preserve entered data where practical
3.  tell the user their session expired
4.  authenticate again
5.  avoid silently losing their work

Exact behavior depends on the authentication architecture.

------------------------------------------------------------------------

# 47. Unsaved Changes

When navigating away from a form with meaningful changes:

``` text
You have unsaved changes.

Leave without saving?

[Stay] [Leave]
```

Do not warn when nothing changed.

------------------------------------------------------------------------

# 48. Save Success and Navigation

After successful creation/edit:

Use the workflow appropriate to the page.

Examples:

``` text
Create project
→ success
→ project detail
```

or:

``` text
Edit employee
→ success
→ remain on employee detail
```

The page specification should define the desired destination.

Do not invent navigation after every save.

------------------------------------------------------------------------

# 49. Refresh After Mutation

After a mutation, update the UI from the confirmed server result where
possible.

Avoid blindly reloading the entire application.

Prefer:

``` text
Mutation success
↓
Update affected data
```

rather than:

``` text
Mutation success
↓
window.location.reload()
```

unless a full reload is genuinely required.

------------------------------------------------------------------------

# 50. Stale Data

If data may have changed since it was loaded:

-   refresh when appropriate
-   communicate conflicts
-   do not silently overwrite newer server state

For important records, server truth takes precedence.

------------------------------------------------------------------------

# 51. Concurrent Editing

If multiple users can edit the same record, the frontend should not
assume exclusive ownership.

Where backend support exists, communicate:

``` text
This record was updated by another user.
```

and offer an appropriate resolution.

Do not invent conflict resolution rules.

------------------------------------------------------------------------

# 52. API Timeout

If a request takes unusually long:

``` text
This is taking longer than expected.
```

If safe:

``` text
[Try Again]
```

Do not show an error merely because a request has not completed
instantly.

------------------------------------------------------------------------

# 53. Slow Network UX

On slow connections:

-   preserve existing content
-   show localized loading
-   avoid layout shifts
-   disable only conflicting actions
-   provide feedback

The user should never interpret a slow request as an application crash.

------------------------------------------------------------------------

# 54. Skeleton Rules

Skeletons should:

-   match approximate content geometry
-   use restrained animation
-   disappear when content arrives
-   never contain fake text values

Avoid skeleton screens that are more visually elaborate than the actual
UI.

------------------------------------------------------------------------

# 55. Animation

Feedback animations should be subtle.

Good:

-   fade
-   short slide
-   progress transition
-   skeleton shimmer

Avoid:

-   bouncing errors
-   dramatic success animations
-   confetti
-   continuous motion

OFFSITE is professional operational software.

------------------------------------------------------------------------

# 56. Accessibility

State changes must not rely only on color.

Examples:

``` text
✓ Saved
⚠ Needs attention
✕ Failed
```

Important dynamic changes should be accessible to assistive technologies
where appropriate.

------------------------------------------------------------------------

# 57. Focus Management

When opening:

-   modal
-   drawer
-   dropdown

focus should move appropriately.

When closing:

-   restore focus to the triggering control where practical.

Do not leave keyboard users without a clear focus location.

------------------------------------------------------------------------

# 58. Form Error Focus

If a form submission fails because of validation:

-   focus the first invalid field where appropriate
-   ensure the error is visible
-   preserve all valid input

Do not force users to manually search the page for the first problem.

------------------------------------------------------------------------

# 59. Global Error Boundary

The frontend should have a controlled fallback for unexpected rendering
errors.

Example:

``` text
Something went wrong.

Please refresh the page or return to the dashboard.

[Refresh] [Dashboard]
```

Do not expose the JavaScript error stack to normal users.

------------------------------------------------------------------------

# 60. Recovery Principle

Every recoverable error should provide a recovery path.

Examples:

``` text
Load failed       → Retry
Upload failed     → Retry
Session expired   → Sign in
Not found         → Go back
Permission denied → Return to dashboard
```

If no recovery action exists, explain the next reasonable step.

------------------------------------------------------------------------

# 61. State Consistency

A record should not visually show:

``` text
Saved
```

while the request is still processing.

Nor:

``` text
Deleted
```

when deletion failed.

The UI must reflect confirmed state.

------------------------------------------------------------------------

# 62. State Priority

When multiple states conflict, prioritize:

``` text
Critical error
↓
Permission/authentication
↓
Processing
↓
Normal data
↓
Secondary feedback
```

Do not allow a success toast to obscure a critical error.

------------------------------------------------------------------------

# 63. AI Coding Agent Rules

The coding agent must:

1.  Never fake loading data.
2.  Never fake progress.
3.  Never fake success.
4.  Distinguish empty from error.
5.  Preserve valid user input after recoverable errors.
6.  Prevent duplicate submissions.
7.  Provide retry where appropriate.
8.  Avoid exposing technical errors to normal users.
9.  Respect backend-confirmed state.
10. Handle partial failures explicitly.
11. Implement responsive state behavior.
12. Maintain accessible focus and status communication.
13. Reuse global feedback components.
14. Avoid creating page-specific error/toast systems.
15. Never silently swallow API failures.
16. Never use a successful-looking UI state when the server rejected the
    operation.
17. Do not invent business recovery behavior where the backend contract
    is unclear.

------------------------------------------------------------------------

# 64. State Matrix

  Situation              UI response                 Recovery
  ---------------------- --------------------------- --------------------------
  Initial load           Skeleton                    Automatic
  Refresh                Existing data + indicator   Automatic
  Empty                  Empty state                 Relevant CTA
  Validation error       Field errors                Correct + resubmit
  API failure            Error state                 Retry
  Network failure        Connection message          Retry
  Unauthorized           Session message             Sign in
  Forbidden              Permission state            Back/dashboard
  Not found              Not-found state             Back/list
  Upload processing      Progress/processing         Wait/cancel if supported
  Upload failure         Error                       Retry
  Save processing        Button loading              Wait
  Save success           Toast/state update          Continue
  Delete processing      Confirmation + loading      Wait
  Delete success         Remove/update record        Continue
  Partial bulk failure   Summary                     Review/retry failed

------------------------------------------------------------------------

# 65. Approval Gate

Before page-specific implementation, verify:

-   loading
-   skeletons
-   empty states
-   validation
-   request errors
-   retry
-   permission denied
-   session expiry
-   not found
-   upload states
-   processing states
-   mutation feedback
-   destructive actions
-   partial failures
-   accessibility
-   global error handling

------------------------------------------------------------------------

## End of States & Feedback System
