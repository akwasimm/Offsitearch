# OFFSITE Studio ERP --- Layout System

**Document:** `03-LAYOUT-SYSTEM.md`\
**Status:** Draft --- global spatial and responsive layout rules\
**Parent:** `00-FRONTEND-MASTER.md`\
**Depends on:** `01-DESIGN-SYSTEM.md`, `02-UX-RULES.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines the spatial structure of the OFFSITE Studio ERP.

It answers:

-   How the application shell is arranged
-   How wide the sidebar is
-   How page content is constrained
-   How headers are structured
-   How grids behave
-   How cards are arranged
-   How detail pages are structured
-   How forms are structured
-   How layouts adapt to tablet and mobile

Page-specific specifications may override the arrangement for a
particular workflow, but they must remain consistent with these
foundations.

------------------------------------------------------------------------

# 2. Core Layout Philosophy

The layout should feel:

-   measured
-   spacious
-   aligned
-   structured
-   calm

The architecture identity comes partly from disciplined spatial
relationships.

Avoid filling every available pixel.

Whitespace is intentional.

------------------------------------------------------------------------

# 3. Application Shell

The authenticated application uses:

``` text
┌──────────────────────────────────────────────────────────────┐
│                        TOP BAR                               │
├───────────────────┬──────────────────────────────────────────┤
│                   │                                          │
│                   │                                          │
│     SIDEBAR       │              PAGE CONTENT                │
│                   │                                          │
│                   │                                          │
│                   │                                          │
└───────────────────┴──────────────────────────────────────────┘
```

The shell should remain stable while page content changes.

------------------------------------------------------------------------

# 4. Desktop Shell

Target desktop layout:

``` text
Sidebar: approximately 256px
Top bar: approximately 64–72px
```

The exact values may be adjusted during implementation if required by
the existing application, but the proportions should remain compact and
professional.

Do not create a sidebar that consumes a large percentage of the
viewport.

------------------------------------------------------------------------

# 5. Sidebar

## Default width

``` text
256px
```

Recommended range:

``` text
240px–272px
```

The sidebar should comfortably contain:

-   OFFSITE branding
-   navigation labels
-   icons
-   optional section labels
-   optional notification counts

without unnecessary width.

------------------------------------------------------------------------

# 6. Collapsed Sidebar

Desktop may support a collapsed sidebar.

Target width:

``` text
72px
```

When collapsed:

-   icons remain visible
-   tooltips may explain icon-only navigation
-   active state remains obvious
-   logo becomes a compact mark
-   labels are not clipped

Do not force icon-only navigation if it makes the product difficult to
understand.

------------------------------------------------------------------------

# 7. Mobile Navigation

On small screens:

-   sidebar becomes a drawer/sheet
-   content occupies the available viewport
-   navigation should be accessible through an obvious control

Do not keep a 256px permanent sidebar on mobile.

------------------------------------------------------------------------

# 8. Top Bar

Target height:

``` text
64px–72px
```

The top bar should remain visually quiet.

Possible contents:

``` text
Page / context
                         Search / Notifications / Profile
```

Not every page needs all of these elements.

Do not overload the top bar.

------------------------------------------------------------------------

# 9. Main Content Area

The main content area should:

-   expand to available width
-   preserve readable margins
-   avoid unnecessary maximum-width restrictions on data-heavy pages
-   use a maximum width when the content benefits from a more editorial
    layout

------------------------------------------------------------------------

# 10. Page Padding

Desktop default:

``` text
32px
```

Possible range:

``` text
24px–40px
```

depending on viewport and page density.

Tablet:

``` text
24px
```

Mobile:

``` text
16px
```

Avoid excessive edge-to-edge content on desktop.

------------------------------------------------------------------------

# 11. Content Width

Recommended desktop content behavior:

``` text
Sidebar
   ↓
Main content
   ↓
32px page padding
   ↓
Flexible content width
```

For visual/editorial pages:

``` text
max-width: approximately 1600px
```

For dense operational pages:

Allow content to use the available width.

Do not force a narrow `1200px` container onto a large attendance or
finance table.

------------------------------------------------------------------------

# 12. Page Header

Standard page header:

``` text
┌──────────────────────────────────────────────────────────────┐
│ PAGE TITLE                                      PRIMARY ACTION│
│ Short description / context                                  │
└──────────────────────────────────────────────────────────────┘
```

Recommended:

-   title on the left
-   primary action on the right
-   optional secondary actions grouped nearby

The page header should not become a toolbar containing 10 buttons.

------------------------------------------------------------------------

# 13. Page Header Spacing

Typical:

``` text
Title → description: 4px–8px
Header → controls/content: 20px–24px
```

The page header should visually separate identity from working content.

------------------------------------------------------------------------

# 14. Page Title Sizes

Use the typography tokens defined in `01-DESIGN-SYSTEM.md`.

Default:

``` text
Page title: 28px
```

Compact pages may use:

``` text
24px
```

Do not make normal page titles 40px--56px.

This is an ERP, not a landing page.

------------------------------------------------------------------------

# 15. Section Layout

A page may contain:

``` text
Page Header
↓
Summary / metrics
↓
Primary content
↓
Supporting content
```

Major sections should generally have:

``` text
24px–32px
```

vertical separation.

------------------------------------------------------------------------

# 16. Grid System

Use a flexible grid.

Conceptually:

``` text
4px base spacing
12-column desktop grid
```

The exact CSS grid implementation may differ.

The important principle is consistent alignment.

------------------------------------------------------------------------

# 17. Dashboard Grid

Dashboards may use:

``` text
4-column metric row
+
2-column content row
+
full-width or large content sections
```

Example:

``` text
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│ Metric │ │ Metric │ │ Metric │ │ Metric │
└────────┘ └────────┘ └────────┘ └────────┘

┌─────────────────────┐ ┌──────────────────┐
│                     │ │                  │
│   Primary chart     │ │  Attention       │
│                     │ │  / activity      │
└─────────────────────┘ └──────────────────┘
```

Exact dashboard structure will be specified in `pages/dashboard.md`.

Do not blindly use a 4-card row if the information hierarchy does not
justify it.

------------------------------------------------------------------------

# 18. Metric Cards

Desktop:

``` text
4 cards per row
```

when the viewport comfortably supports them.

Tablet:

``` text
2 cards per row
```

Mobile:

``` text
1–2 cards per row
```

depending on content importance.

Metric cards should not become so narrow that numbers wrap awkwardly.

------------------------------------------------------------------------

# 19. Project Grid

Project cards are visual and may use:

Desktop:

``` text
3 cards per row
```

or

``` text
2 cards per row
```

depending on card width and image treatment.

The current OFFSITE project interface should prefer enough width for:

-   project image
-   project name
-   client
-   progress
-   status
-   key metadata

Do not squeeze project cards merely to show more cards.

------------------------------------------------------------------------

# 20. Responsive Project Grid

Suggested:

``` text
Desktop: 2–3 columns
Tablet: 2 columns
Mobile: 1 column
```

Exact breakpoint behavior may vary according to card width.

------------------------------------------------------------------------

# 21. List Pages

Typical list-page layout:

``` text
Page Header
↓
Search + filters + view controls
↓
Dataset
↓
Pagination / controlled loading
```

Example:

``` text
PROJECTS

Projects across the studio.

[Search...] [Status] [Type]             [+ New Project]

[Grid / List / Board]

[Content]
```

------------------------------------------------------------------------

# 22. Filter Bar

Desktop:

``` text
Search | Common filters | Advanced filters | View controls
```

Mobile:

``` text
Search
[Filters]
[Sort]
```

Advanced filters should move into a drawer/sheet where necessary.

------------------------------------------------------------------------

# 23. Table Layout

A dense table should generally use the full available content width.

Recommended structure:

``` text
┌──────────────────────────────────────────────────────────────┐
│ Header                                                       │
├──────────────────────────────────────────────────────────────┤
│ Row                                                          │
├──────────────────────────────────────────────────────────────┤
│ Row                                                          │
└──────────────────────────────────────────────────────────────┘
```

Avoid excessive card wrapping around tables.

------------------------------------------------------------------------

# 24. Table Density

Default row height should support comfortable scanning.

Approximate:

``` text
44px–52px
```

Compact tables may be smaller where necessary.

Do not make rows extremely tall unless they contain:

-   avatars
-   multiple metadata lines
-   previews
-   actions

------------------------------------------------------------------------

# 25. Detail Page Layout

Standard detail page:

``` text
Breadcrumb / Back
        ↓
Entity Header
        ↓
Summary / key metrics
        ↓
Tabs or sections
        ↓
Primary detail content
```

Example:

``` text
← Projects

SHARMA RESIDENCE
Residential · ARC-2026-001

[Project Cover]

[Progress] [Phase] [Deadline] [Budget]

Overview | Tasks | Documents | Team | Finance

[Content]
```

------------------------------------------------------------------------

# 26. Detail Page Width

Use wider layouts for project and document detail.

Typical:

``` text
Main content: 65–75%
Secondary panel: 25–35%
```

where a side panel is useful.

Example:

``` text
┌────────────────────────────────┬─────────────────┐
│                                │                 │
│ Main detail                    │ Summary         │
│                                │ / actions       │
│                                │                 │
└────────────────────────────────┴─────────────────┘
```

Do not force a two-column layout if the content needs full width.

------------------------------------------------------------------------

# 27. Project Detail Layout

Project detail is a special visual page.

Suggested:

``` text
Project header
        ↓
Large project cover / visual identity
        ↓
Project summary
        ↓
Phase / progress
        ↓
Primary project information
        ↓
Tasks / milestones
        ↓
Documents / activity
```

A possible structure:

``` text
┌───────────────────────────────────────────────────────┐
│ Project identity                                      │
├───────────────────────────────────────────────────────┤
│                                                       │
│               PROJECT COVER                           │
│                                                       │
├───────────────────────────────────────────────────────┤
│ Progress | Phase | Deadline | Budget                  │
├──────────────────────────────────┬────────────────────┤
│ Project content                  │ Project health     │
│                                  │ Team               │
├──────────────────────────────────┴────────────────────┤
│ Tasks / milestones                                    │
├───────────────────────────────────────────────────────┤
│ Recent documents                                      │
└───────────────────────────────────────────────────────┘
```

The exact structure belongs in the project-detail page specification.

------------------------------------------------------------------------

# 28. Forms

Forms should use a readable maximum width rather than stretching every
field across the screen.

Typical:

``` text
600px–900px
```

depending on complexity.

Complex forms may use:

``` text
2-column grid
```

Example:

``` text
Project name          Project code
Client                Project type
Start date            Expected completion
```

------------------------------------------------------------------------

# 29. Form Grid

Desktop:

``` text
2 columns
```

when fields are independent.

Use:

``` text
1 column
```

for fields requiring more horizontal space:

-   description
-   address
-   notes
-   comments
-   long text
-   document descriptions

Mobile:

``` text
1 column
```

------------------------------------------------------------------------

# 30. Form Sections

Complex forms should be divided:

``` text
Project Information
────────────────────

Client
Timeline
────────────────────

Financial Information
────────────────────

Team
────────────────────

Documents
```

Each section should have enough separation to establish hierarchy.

------------------------------------------------------------------------

# 31. Form Actions

Desktop:

``` text
[Cancel] [Save]
```

Mobile:

Use a layout that keeps the primary action accessible without consuming
excessive space.

For long forms, consider a sticky action area where appropriate.

------------------------------------------------------------------------

# 32. Two-Column Application Layout

Use two-column layouts when:

-   primary content + supporting summary
-   form + preview
-   document + metadata
-   project content + health/team summary

Do not use two columns simply because the viewport is wide.

------------------------------------------------------------------------

# 33. Three-Column Layout

Use sparingly.

Suitable for:

-   dashboard cards
-   small summaries
-   project cards
-   compact analytical content

Avoid three-column layouts for dense forms.

------------------------------------------------------------------------

# 34. Kanban Layout

Project/task boards should use:

``` text
Horizontal columns
```

with:

-   fixed minimum column width
-   horizontal scrolling if necessary
-   visible column titles
-   count/status
-   draggable cards where supported

Do not compress five columns into unreadable narrow strips.

------------------------------------------------------------------------

# 35. Timeline / Gantt Layout

Timeline pages require horizontal space.

Desktop:

-   full-width timeline
-   fixed entity label column
-   horizontally scrollable timeline area

Tablet/mobile:

-   controlled horizontal scrolling
-   simplified labels
-   alternate list representation if needed

Do not force a full Gantt chart into a tiny mobile viewport.

------------------------------------------------------------------------

# 36. Document Manager Layout

Desktop may use:

``` text
Folders / filters
+
File grid or list
+
Preview/details panel
```

Example:

``` text
┌──────────────┬──────────────────────────────┬──────────────┐
│ Navigation   │ Files                        │ Preview      │
│              │                              │              │
│ Projects     │ [File] [File] [File]         │ Document     │
│ Categories   │ [File] [File] [File]         │ preview      │
└──────────────┴──────────────────────────────┴──────────────┘
```

The exact pattern depends on the document page specification.

------------------------------------------------------------------------

# 37. Attendance Layout

Attendance should prioritize quick scanning.

Desktop:

``` text
Page header
↓
Date / filters
↓
Summary metrics
↓
Attendance table
```

Example:

``` text
[Date] [Department] [Status]

24 Employees
20 Present
2 Late
2 On Leave

[Attendance Table]
```

Mobile should prioritize employee status and quick actions.

------------------------------------------------------------------------

# 38. Finance Layout

Finance pages should use:

``` text
Summary metrics
↓
Filters
↓
Data table
↓
Detail / actions
```

Avoid oversized charts at the top if the user primarily needs
transaction information.

------------------------------------------------------------------------

# 39. Reports Layout

Reports may use a flexible grid:

``` text
Report header
↓
Date/filter controls
↓
Key metrics
↓
Charts
↓
Detailed data
```

Reports should support scanning first and detailed investigation second.

------------------------------------------------------------------------

# 40. Settings Layout

Settings should use a more compact information architecture.

Possible structure:

``` text
Settings navigation
        ↓
Selected setting
        ↓
Form/content
```

Avoid huge cards for simple settings.

------------------------------------------------------------------------

# 41. Modal Layout

Desktop:

``` text
Width:
400px–560px
```

depending on complexity.

Large forms should not be forced into a modal.

------------------------------------------------------------------------

# 42. Drawer Layout

Desktop:

``` text
Width:
360px–520px
```

depending on content.

Mobile:

``` text
Full width
```

or near-full width.

------------------------------------------------------------------------

# 43. Sticky Elements

Use sticky positioning where it genuinely improves workflow.

Good examples:

-   table headers
-   form action bars
-   project detail tabs
-   mobile filter/action bars

Avoid making half the page sticky.

------------------------------------------------------------------------

# 44. Scroll Philosophy

The application should generally have:

-   one primary page scroll
-   localized horizontal scroll where required
-   controlled internal scroll for large overlays

Avoid nested vertical scrolling unless the workflow requires it.

Nested scroll areas can be difficult on touch devices.

------------------------------------------------------------------------

# 45. Responsive Breakpoints

Use a small number of meaningful breakpoints.

Suggested conceptual breakpoints:

``` text
Mobile:
< 640px

Tablet:
640px–1023px

Desktop:
1024px–1279px

Large desktop:
1280px+
```

Exact framework breakpoints may follow the project's existing CSS
framework.

Do not create dozens of custom breakpoints.

------------------------------------------------------------------------

# 46. Mobile Page Padding

Recommended:

``` text
16px
```

Use 12px only for very dense components.

Do not make mobile content touch the viewport edge unless the component
is intentionally full-bleed.

------------------------------------------------------------------------

# 47. Tablet Layout

Tablet should usually:

-   collapse or reduce the sidebar
-   use 2-column grids where practical
-   simplify tables
-   retain most desktop functionality
-   increase touch target comfort

Do not treat tablet as a broken desktop.

------------------------------------------------------------------------

# 48. Mobile Layout

Mobile should prioritize:

``` text
Task
↓
Action
↓
Important information
↓
Secondary information
```

Less important information can move behind:

-   expansion
-   tabs
-   drawers
-   detail views

------------------------------------------------------------------------

# 49. Mobile Navigation

Possible structure:

``` text
Top bar
[Menu] OFFSITE                         [Profile]

Main content

Bottom navigation may be considered only
if frequent mobile actions justify it.
```

Do not add a bottom navigation bar by default.

------------------------------------------------------------------------

# 50. Responsive Card Behavior

Cards should:

-   resize naturally
-   maintain readable internal padding
-   avoid text clipping
-   stack content when necessary

Do not simply scale cards down until everything becomes tiny.

------------------------------------------------------------------------

# 51. Responsive Typography

Do not dramatically reduce text sizes to fit mobile.

Instead:

-   reduce heading sizes moderately
-   maintain body readability
-   adjust spacing
-   restructure layouts

------------------------------------------------------------------------

# 52. Full-Bleed Visuals

Project imagery may become full-bleed in selected mobile detail pages.

For example:

``` text
[Full-width project cover]

Project name
metadata
```

This is appropriate for visual project pages.

Do not make every image full-bleed.

------------------------------------------------------------------------

# 53. Alignment

Use consistent alignment lines.

Examples:

``` text
Page title
↓
filter bar
↓
table
```

should share a common left edge where practical.

The visual system should feel measured.

------------------------------------------------------------------------

# 54. Content Priority

When a layout becomes too narrow:

Remove/restructure information in this order:

1.  decorative elements
2.  secondary metadata
3.  secondary actions
4.  less-important columns
5.  non-critical charts

Never sacrifice:

-   primary action
-   entity identity
-   status
-   critical warnings
-   essential data

------------------------------------------------------------------------

# 55. Architecture-Specific Layout Principle

Architecture-related pages may use more visual space.

Administrative pages should remain compact.

This creates a useful rhythm:

``` text
Project / Documents
→ visual / editorial

Attendance / Finance / Settings
→ structured / operational
```

The entire ERP should not look like a portfolio.

------------------------------------------------------------------------

# 56. Layout Anti-Patterns

Do not use:

-   giant hero sections on normal ERP pages
-   excessive empty space that hides useful information
-   narrow content containers for data-heavy screens
-   cramped tables
-   permanent horizontal page scrolling
-   nested scroll containers without a clear reason
-   excessive dashboard cards
-   three-column forms
-   oversized page titles
-   arbitrary element positioning
-   absolute positioning for core layout structure

Use CSS grid/flexbox and normal document flow for structural layout.

------------------------------------------------------------------------

# 57. AI Coding Agent Layout Rules

The coding agent must:

1.  Read this layout document before restructuring a page.
2.  Preserve the application shell unless a page specification
    explicitly changes it.
3.  Reuse standard page-header patterns.
4.  Reuse standard spacing tokens.
5.  Avoid arbitrary pixel values when a design token exists.
6.  Avoid absolute positioning for primary layout.
7.  Avoid introducing custom breakpoints unnecessarily.
8.  Test layouts at desktop, tablet and mobile widths.
9.  Ensure tables have an intentional mobile strategy.
10. Ensure project cards have sufficient width for readable information.
11. Do not force every page into a dashboard-style card grid.
12. Use full-width layouts when data density requires them.
13. Do not introduce nested scroll areas without a clear interaction
    reason.
14. Keep visual/project pages more spacious than operational pages.
15. Document any approved new global layout pattern before applying it
    broadly.

------------------------------------------------------------------------

# 58. Layout Approval Gate

Before page-specific implementation, verify:

-   application shell
-   sidebar
-   top bar
-   page padding
-   page headers
-   content width
-   grid behavior
-   card grids
-   table layouts
-   forms
-   detail pages
-   responsive breakpoints
-   mobile navigation
-   project visual layouts

Once approved, page-specific files can use these patterns without
redefining the foundation.

------------------------------------------------------------------------

## End of Layout System
