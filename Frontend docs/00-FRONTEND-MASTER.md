# OFFSITE Studio ERP --- Frontend Master Specification

**Document:** `00-FRONTEND-MASTER.md`\
**Status:** Draft --- foundational frontend contract\
**Product:** OFFSITE Studio ERP\
**Audience:** AI coding agent + frontend developer

------------------------------------------------------------------------

## 1. Product Context

OFFSITE Studio ERP is a web-based internal ERP for a small architecture
studio.

### Current business context

-   Studio size: approximately 8 people, including studio
    administration.
-   Primary business areas:
    -   Residential architecture
    -   Commercial architecture
    -   Interior design
-   Primary operational purpose for the first release: attendance and
    studio administration.
-   All internal studio roles may use the application.
-   Client portal is **not part of the current release**.
-   The product is web-only and must work across desktop, tablet, and
    mobile browsers.
-   The client has an existing website with a beige/cream, minimal
    visual style.
-   The client does not currently have a confirmed logo/brand system for
    the ERP.
-   The ERP may use a temporary logo/wordmark placeholder until the
    client provides final branding.

The existing functional blueprint contains a much larger ERP scope
including attendance, employees, projects, clients, documents, tasks,
timesheets, finance, vendors, site visits, reports, notices, meetings,
settings, and profile functionality. The frontend must therefore be
designed as a coherent system rather than a collection of unrelated
admin pages.

------------------------------------------------------------------------

# 2. Product Identity

## Core concept

> **OFFSITE Studio ERP is a digital studio workspace, not a generic
> business ERP.**

The interface should feel like software designed for an architecture and
design practice.

The visual identity should communicate:

-   precision
-   calmness
-   professionalism
-   spatial thinking
-   materiality
-   organization
-   modern architecture
-   understated confidence

It must **not** look like:

-   generic HR software
-   accounting software
-   a Bootstrap admin template
-   a consumer social application
-   an overly futuristic AI dashboard
-   an architecture portfolio pretending to be an ERP

The application is operational software. Usability always wins over
decoration.

------------------------------------------------------------------------

# 3. Design Philosophy

## Primary principle

**Precision of architectural drawing + warmth of a design studio +
clarity of modern SaaS.**

The interface should combine:

### Architectural precision

-   disciplined grid
-   consistent alignment
-   measured spacing
-   strong typography
-   clear hierarchy
-   restrained geometry

### Studio warmth

-   warm off-white surfaces
-   subtle material-inspired neutrals
-   photography where it provides useful context
-   restrained accent color
-   generous whitespace

### SaaS usability

-   predictable navigation
-   fast scanning
-   clear actions
-   reusable components
-   responsive layouts
-   strong feedback states

------------------------------------------------------------------------

# 4. Design Priority Hierarchy

When making a design decision, follow this order:

1.  **Usability**
2.  **Information hierarchy**
3.  **Consistency**
4.  **Accessibility**
5.  **Architecture-studio identity**
6.  **Visual polish**
7.  **Decoration**

If a visual effect makes the interface harder to use, remove the effect.

------------------------------------------------------------------------

# 5. Target Users

The application is internal and may be used by all studio members.

Primary user groups include:

-   Studio owner / principal
-   Studio administrator
-   Project leads
-   Architects / designers
-   Drafting / technical staff
-   Other studio employees

The first release is not designed around external clients.

### Important

Do not introduce client-facing UX patterns unless explicitly requested.

The current product should feel like an **internal studio workspace**.

------------------------------------------------------------------------

# 6. Brand Direction

## Existing brand reference

The client's current website uses:

-   beige / cream tones
-   minimal visual treatment
-   restrained presentation

The ERP should respect this direction while creating a more functional
digital system.

Do not blindly copy the existing website.

The ERP should be a **related product identity**, not a website clone.

------------------------------------------------------------------------

# 7. Logo / Brand Placeholder

Until the client supplies a final logo:

-   Use a simple `OFFSITE` wordmark.
-   Prefer a clean typographic treatment.
-   A minimal geometric studio mark may be used as a temporary
    placeholder.
-   Do not invent an elaborate architectural logo.
-   Do not permanently hard-code the placeholder into layouts.

The logo must be replaceable without redesigning the application shell.

Recommended structure:

``` text
[STUDIO MARK]
OFFSITE
Studio ERP
```

or, when space is limited:

``` text
OFFSITE
```

------------------------------------------------------------------------

# 8. Visual Personality

The application should feel:

  Attribute       Target
  --------------- -------------
  Minimal         High
  Professional    High
  Warm            Medium-high
  Technical       Medium-high
  Architectural   High
  Decorative      Low
  Playful         Low
  Corporate       Medium
  Luxury          Medium
  Futuristic      Low

The product should feel **quietly premium**, not flashy.

------------------------------------------------------------------------

# 9. Color Direction

The final color tokens will be documented in `01-DESIGN-SYSTEM.md`.

For the initial design direction, use a warm architectural palette.

### Base colors

``` text
Paper / Background:     #F7F5F0
Surface:                #FFFFFF
Surface Warm:           #FBFAF7
Ink:                    #1D252B
Graphite:               #4F5A61
Muted:                  #7B858A
Border:                 #E4E1DA
```

### Primary brand direction

``` text
Studio Navy:            #263B4D
```

Use the dark blue sparingly and intentionally.

### Accent

``` text
Studio Orange:          #D9822B
```

Orange should behave like an architectural markup/highlight color.

Do not flood the interface with orange.

### Supporting semantic colors

``` text
Success:                #2F8F6B
Warning:                #C58A2A
Danger:                 #B95648
Info:                   #477C9B
```

These values are provisional and will be refined during the
design-system phase.

------------------------------------------------------------------------

# 10. Color Usage Rules

## Background

Use the warm paper tone for the main application background.

Avoid pure white as the page background across the entire application.

## Cards / surfaces

Use white or slightly warm surfaces to create hierarchy.

## Dark surfaces

Use Studio Navy for:

-   sidebar
-   selected/high-emphasis navigation
-   occasional strong headers
-   selected controls where appropriate

## Orange

Use primarily for:

-   primary CTA
-   important action
-   selected project highlight
-   attention state where semantic warning is not intended

Do not use orange for:

-   every icon
-   every heading
-   decorative gradients
-   entire cards
-   large page backgrounds

------------------------------------------------------------------------

# 11. Architectural Visual Language

The architecture identity should come from **design language**, not
clichés.

Preferred visual motifs:

-   modular grids
-   alignment lines
-   subtle geometry
-   measured spacing
-   thin rules
-   editorial typography
-   material-inspired neutrals
-   architectural photography
-   project imagery
-   drawing/document previews

Avoid excessive:

-   blueprint backgrounds
-   building icons
-   roof/house icons
-   compass graphics
-   fake technical annotations
-   construction emojis
-   decorative floor-plan textures

Architecture should be felt through the system rather than shouted at
the user.

------------------------------------------------------------------------

# 12. Background Treatment

The application may use extremely subtle architectural grid geometry in
selected areas.

Example concept:

``` text
┼────────┼────────┼────────┼
│        │        │        │
│        │        │        │
├────────┼────────┼────────┤
│        │        │        │
│        │        │        │
└────────┴────────┴────────┘
```

Rules:

-   extremely low contrast
-   never interfere with text
-   never compete with cards
-   never appear behind dense data tables
-   avoid using it everywhere

The grid is a brand texture, not a wallpaper.

------------------------------------------------------------------------

# 13. Project Imagery Strategy

Project imagery is one of the main ways to differentiate OFFSITE ERP
from a generic ERP.

## Project covers

Projects should support a visual cover image.

Preferred sources:

1.  Real client/studio project image
2.  Real architectural render
3.  Site photograph
4.  Architectural drawing / elevation
5.  Approved AI-generated placeholder, only when real imagery is
    unavailable

The client may replace placeholder imagery later.

## AI-generated placeholders

When real project images are unavailable, generated images should:

-   look architecturally believable
-   use restrained composition
-   avoid obvious AI artifacts
-   maintain a consistent visual family
-   avoid excessive luxury clichés
-   avoid impossible structures
-   avoid random text/logos
-   avoid people unless needed

## Image treatment

Prefer:

-   16:9 project covers
-   subtle crop
-   restrained overlay when text is placed over the image
-   consistent image height within the same component type

Do not use unrelated stock imagery merely to fill empty space.

------------------------------------------------------------------------

# 14. Where Imagery Should Be Used

### Strong use

-   Project cards
-   Project detail hero
-   Site visits
-   Document previews
-   Project-related dashboard elements
-   Empty states when genuinely useful

### Limited use

-   Employee profiles
-   Client profiles

### Avoid decorative imagery

-   Attendance
-   Finance
-   Payroll
-   Settings
-   Permissions
-   System administration
-   Dense reporting tables

The ERP should remain operational.

------------------------------------------------------------------------

# 15. Application Shell

The main application shell consists of:

``` text
┌──────────────────────────────────────────────────────┐
│                    TOP BAR                           │
├───────────────┬──────────────────────────────────────┤
│               │                                      │
│   SIDEBAR     │          PAGE CONTENT                │
│               │                                      │
│               │                                      │
└───────────────┴──────────────────────────────────────┘
```

The shell must remain consistent across all authenticated pages.

## Sidebar

The current sidebar concept is acceptable as a foundation.

It should be:

-   dark
-   calm
-   compact
-   easy to scan
-   consistent
-   collapsible where appropriate

The sidebar should not dominate the application.

## Top bar

The top bar should provide:

-   current page/context
-   notifications
-   user profile
-   relevant global actions where required

Do not fill the top bar with unnecessary controls.

------------------------------------------------------------------------

# 16. Page Structure

A normal application page should follow:

``` text
Page Header
    ↓
Context / description
    ↓
Primary action + filters
    ↓
Main content
    ↓
Supporting content
```

Example:

``` text
PROJECTS
Projects, phases and timelines across the studio.

[Search] [Filters]                         [+ New Project]

[Project content]
```

Every page does not need every section.

The hierarchy should follow the page's actual purpose.

------------------------------------------------------------------------

# 17. Primary Action Rule

Every major page should have a clear primary action where an action is
actually required.

Examples:

-   Projects → New Project
-   Employees → Add Employee
-   Documents → Upload
-   Invoices → Create Invoice
-   Attendance → Mark Attendance

Do not create multiple competing primary buttons.

Secondary actions should visually remain secondary.

------------------------------------------------------------------------

# 18. Information Density

OFFSITE is an ERP, so data density is necessary.

However:

> **Dense does not mean cramped.**

Use:

-   whitespace
-   grouping
-   hierarchy
-   progressive disclosure
-   tabs
-   drawers
-   detail pages
-   filters

to prevent information overload.

Do not solve information density by making text tiny.

------------------------------------------------------------------------

# 19. Cards

Cards should be used for:

-   metrics
-   project summaries
-   employee summaries
-   important alerts
-   grouped information

Cards should not wrap every individual piece of content.

Avoid:

``` text
card inside card inside card inside card
```

Use flat layouts where possible.

------------------------------------------------------------------------

# 20. Tables

Tables are appropriate for operational data such as:

-   attendance
-   invoices
-   employees
-   expenses
-   vendors
-   reports

Tables must prioritize:

1.  primary identifier
2.  important status
3.  important value
4.  useful secondary information
5.  actions

Do not put every possible field into the default table view.

Use detail views for secondary information.

------------------------------------------------------------------------

# 21. Project Experience

Projects are the main opportunity to express the architecture identity.

Project-related screens should be more visual than administrative
modules.

Preferred hierarchy:

``` text
Project identity
↓
Project image
↓
Status / phase
↓
Progress
↓
Deadline
↓
Team
↓
Budget / financial health
↓
Tasks / milestones
↓
Documents
```

Project detail pages may use:

-   cover image
-   phase timeline
-   milestone progression
-   project health
-   team avatars
-   recent documents
-   site images
-   financial summary

The project module should feel like a **studio workspace**, not a
generic CRM.

------------------------------------------------------------------------

# 22. Attendance Experience

Attendance is a primary business requirement and therefore must be
extremely easy to use.

The user should be able to understand immediately:

-   Am I checked in?
-   When did I check in?
-   How long have I worked?
-   What is my attendance status?
-   Do I need to take an action?

For admin:

-   Who is present?
-   Who is absent?
-   Who is late?
-   Who is on leave?
-   What needs attention?

Attendance should prioritize clarity over visual experimentation.

------------------------------------------------------------------------

# 23. Responsive Philosophy

The product is web-only but must work across devices.

### Desktop

Full ERP experience.

Use:

-   full sidebar
-   multi-column layouts
-   dense tables
-   dashboards
-   project boards
-   timelines

### Tablet

Maintain the full product but reduce density.

Possible changes:

-   collapsible sidebar
-   fewer columns
-   responsive cards
-   horizontally scrollable complex tables

### Mobile

Mobile is not simply a shrunken desktop.

Prioritize:

-   attendance
-   leave
-   tasks
-   notifications
-   basic project information
-   essential actions

Complex tables may become:

-   stacked cards
-   horizontal scroll containers
-   simplified lists

Do not destroy usability just to force every desktop feature into one
narrow column.

------------------------------------------------------------------------

# 24. Responsive Rule

No page may rely on:

-   fixed desktop-only widths
-   hover as the only interaction
-   tiny controls
-   horizontal overflow of the entire application
-   desktop-only navigation without an alternative

------------------------------------------------------------------------

# 25. Typography Direction

The final typography tokens will be defined in `01-DESIGN-SYSTEM.md`.

General direction:

-   modern sans-serif
-   highly legible
-   restrained
-   professional
-   strong numerical readability

Potential font families may include:

-   Inter
-   Geist
-   Manrope
-   IBM Plex Sans

Do not introduce decorative display fonts unless explicitly approved.

------------------------------------------------------------------------

# 26. Motion

Motion should be subtle and functional.

Use animation for:

-   opening/closing drawers
-   modals
-   dropdowns
-   navigation transitions
-   loading feedback
-   progress changes

Avoid:

-   large entrance animations
-   constant floating effects
-   decorative motion
-   excessive parallax

ERP users should feel that the application is fast.

------------------------------------------------------------------------

# 27. States

Every meaningful interactive page should account for:

-   loading
-   empty
-   populated
-   error
-   permission denied
-   success
-   validation error
-   network failure where relevant

Do not design only the happy path.

------------------------------------------------------------------------

# 28. Empty States

Empty states should be useful.

Bad:

``` text
No data.
```

Better:

``` text
No projects yet.

Create your first project to start tracking
phases, tasks and documents.

[Create Project]
```

Do not overuse illustrations.

A simple typographic or geometric treatment is preferred.

------------------------------------------------------------------------

# 29. Error Handling

Errors must:

-   explain what happened when possible
-   tell the user what they can do
-   avoid technical jargon
-   preserve entered data where possible

Example:

``` text
We couldn't load the projects.

Please try again.

[Retry]
```

Never expose raw stack traces to normal users.

------------------------------------------------------------------------

# 30. Accessibility

The frontend must:

-   maintain readable contrast
-   provide visible focus states
-   support keyboard navigation where practical
-   not rely on color alone for statuses
-   provide labels for controls
-   provide meaningful form validation
-   maintain touch-friendly controls on mobile

Status examples should combine color + text/icon:

``` text
● Present
● Late
● On Leave
```

not color alone.

------------------------------------------------------------------------

# 31. Data Formatting

The product should use consistent Indian business formatting.

Examples:

``` text
₹35,00,000
₹8.5L
66.7%
8h 42m
15 Aug 2026
ARC-2026-004
```

Exact formatting rules will be formalized in `07-DATA-DISPLAY.md`.

Do not invent inconsistent formatting page by page.

------------------------------------------------------------------------

# 32. Permissions

Frontend visibility must follow the authenticated user's role.

However:

> **Frontend permissions are UX, not security.**

Backend authorization remains authoritative.

Never assume that hiding a button protects an API.

------------------------------------------------------------------------

# 33. Component Reuse

Before creating a new component, the coding agent must check whether an
existing component can be reused.

Preferred:

``` text
ProjectCard
MetricCard
StatusBadge
DataTable
PageHeader
FilterBar
Modal
Drawer
```

Avoid creating near-duplicates such as:

``` text
ProjectCard
ProjectSummaryCard
ProjectOverviewCard
ProjectMiniCard
ProjectCompactCard
```

unless their differences are genuinely required.

------------------------------------------------------------------------

# 34. AI Coding Agent Rules

The coding agent must follow these rules:

1.  Read this document before making frontend-wide design decisions.
2.  Read the design-system document before introducing colors,
    typography, spacing, radius, shadows or new visual patterns.
3.  Read the relevant page specification before modifying a page.
4.  Never invent major UX behavior when the specification is unclear.
5.  Reuse existing components whenever possible.
6.  Do not introduce arbitrary colors.
7.  Do not introduce arbitrary typography.
8.  Do not introduce a new component pattern without checking the
    component system.
9.  Preserve existing business functionality unless explicitly
    instructed otherwise.
10. Do not modify backend contracts merely to simplify frontend
    implementation without explicit approval.
11. Backend authorization remains authoritative.
12. Do not replace working functionality purely for visual novelty.
13. Do not add decorative elements that reduce information clarity.
14. Do not add client-facing functionality unless explicitly requested.
15. Do not turn the ERP into a portfolio website.
16. Do not use gradients, glassmorphism, excessive shadows, neon colors,
    or decorative effects unless explicitly approved.
17. If a requirement conflicts with this master specification, the
    explicit newer page specification wins.
18. If a page specification conflicts with a newer user instruction, the
    newer user instruction wins.
19. Keep the UI visually consistent across all modules.
20. Update documentation when an approved new global design pattern is
    introduced.

------------------------------------------------------------------------

# 35. What the Product Should Feel Like

When a studio employee opens OFFSITE, the reaction should be:

> "This feels like software built for our studio."

Not:

> "This looks like an HR system."

Not:

> "This looks like an accounting dashboard."

Not:

> "This is an architecture portfolio."

The desired feeling is:

**Calm. Precise. Organized. Professional. Architectural. Fast.**

------------------------------------------------------------------------

# 36. What We Will Define Next

This master document is intentionally not the final implementation
specification.

Next documents:

``` text
01-DESIGN-SYSTEM.md
02-UX-RULES.md
03-LAYOUT-SYSTEM.md
04-COMPONENT-SYSTEM.md
05-NAVIGATION.md
06-IMAGERY.md
07-DATA-DISPLAY.md
08-STATES-AND-FEEDBACK.md
09-ACCESSIBILITY.md
10-RESPONSIVE-RULES.md
11-ROLES-AND-PERMISSIONS-UI.md
AI-CODING-RULES.md
```

After these global rules are approved, page-specific specifications will
be created under:

``` text
pages/
```

Each page specification will define its exact layout, components,
content hierarchy, interactions, responsive behavior, states, imagery,
and restrictions.

------------------------------------------------------------------------

# 37. Source of Truth Hierarchy

When documents disagree, use this priority:

``` text
1. Latest explicit user/client requirement
2. Latest approved page specification
3. Global design system
4. UX rules
5. Master frontend specification
6. Existing implementation
7. AI agent assumptions
```

The AI agent must **never treat its own assumptions as requirements**.

------------------------------------------------------------------------

## End of Master Specification
