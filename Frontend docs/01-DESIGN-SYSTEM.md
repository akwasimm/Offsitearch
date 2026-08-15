# OFFSITE Studio ERP --- Design System

**Document:** `01-DESIGN-SYSTEM.md`\
**Status:** Draft --- visual foundation\
**Parent:** `00-FRONTEND-MASTER.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines the reusable visual language for the OFFSITE
Studio ERP.

The goal is to ensure that every screen looks like part of the same
product.

Page-specific specifications may arrange these tokens differently, but
they must not casually redefine them.

------------------------------------------------------------------------

# 2. Design Principle

The visual system is based on:

> **Architectural precision + studio warmth + modern SaaS clarity.**

The interface should feel measured, calm, editorial and professional.

Visual design should never become more important than usability.

------------------------------------------------------------------------

# 3. Color System

## 3.1 Core palette

### Paper --- Application Background

``` text
Name: Paper
HEX: #F7F5F0
RGB: 247, 245, 240
```

Use for the main application background.

This is the primary visual connection to the client's existing
beige/cream identity.

------------------------------------------------------------------------

### Surface --- Primary Card

``` text
Name: Surface
HEX: #FFFFFF
RGB: 255, 255, 255
```

Use for:

-   cards
-   tables
-   forms
-   modals
-   drawers
-   elevated content

------------------------------------------------------------------------

### Surface Warm

``` text
Name: Surface Warm
HEX: #FBFAF7
RGB: 251, 250, 247
```

Use for:

-   secondary panels
-   subtle highlighted sections
-   grouped content
-   alternate rows where necessary

Do not use it everywhere. It exists to create subtle hierarchy.

------------------------------------------------------------------------

### Ink --- Primary Text

``` text
Name: Ink
HEX: #1D252B
RGB: 29, 37, 43
```

Use for:

-   page titles
-   major headings
-   important values
-   primary text

Avoid pure `#000000` for normal UI text.

------------------------------------------------------------------------

### Graphite --- Secondary Text

``` text
Name: Graphite
HEX: #4F5A61
RGB: 79, 90, 97
```

Use for:

-   descriptions
-   secondary labels
-   supporting information

------------------------------------------------------------------------

### Muted --- Tertiary Text

``` text
Name: Muted
HEX: #7B858A
RGB: 123, 133, 138
```

Use for:

-   metadata
-   timestamps
-   helper text
-   inactive secondary information

Do not use muted text for critical information.

------------------------------------------------------------------------

### Border

``` text
Name: Border
HEX: #E4E1DA
RGB: 228, 225, 218
```

Use for:

-   card borders
-   table separators
-   input borders
-   dividers

Borders should be quiet.

------------------------------------------------------------------------

# 4. Brand Colors

## 4.1 Studio Navy

``` text
Name: Studio Navy
HEX: #263B4D
```

Primary structural color.

Use for:

-   sidebar
-   selected navigation
-   strong dark surfaces
-   important structural elements
-   occasional high-emphasis headings

Do not use as the background of large content areas unless explicitly
specified.

------------------------------------------------------------------------

## 4.2 Studio Navy Dark

``` text
Name: Studio Navy Dark
HEX: #1D2D3A
```

Use for:

-   sidebar depth
-   hover/active dark states
-   high-contrast dark surfaces

------------------------------------------------------------------------

## 4.3 Studio Orange

``` text
Name: Studio Orange
HEX: #D9822B
```

This is the primary action accent.

Conceptually, it behaves like a designer's markup/highlight color.

Use for:

-   primary CTA
-   selected/high-priority action
-   important interaction
-   selected project emphasis
-   progress highlights where appropriate

Do not use orange as a decorative background everywhere.

------------------------------------------------------------------------

## 4.4 Studio Orange Dark

``` text
Name: Studio Orange Dark
HEX: #B9681E
```

Use for:

-   primary button hover
-   active orange controls
-   darker orange text where contrast requires it

------------------------------------------------------------------------

# 5. Semantic Colors

Semantic colors communicate system state, not branding.

## Success

``` text
Success:       #2F8F6B
Success Soft:  #EAF5F0
```

Examples:

-   Present
-   Paid
-   Completed
-   Approved
-   Healthy

------------------------------------------------------------------------

## Warning

``` text
Warning:       #C58A2A
Warning Soft:  #FBF3DF
```

Examples:

-   Pending
-   Approaching deadline
-   Late arrival
-   Requires attention

------------------------------------------------------------------------

## Danger

``` text
Danger:        #B95648
Danger Soft:   #F9ECE9
```

Examples:

-   Failed
-   Overdue
-   Rejected
-   Delete/destructive action

------------------------------------------------------------------------

## Information

``` text
Info:          #477C9B
Info Soft:     #EAF2F6
```

Examples:

-   Informational status
-   Draft
-   System information

------------------------------------------------------------------------

# 6. Color Rules

## Rule 1 --- Color has meaning

Do not use semantic colors as decoration.

For example:

-   Green means healthy/successful.
-   Red means danger/problem.
-   Amber means attention.
-   Blue means information.

Do not use green merely because it looks attractive.

------------------------------------------------------------------------

## Rule 2 --- Do not create new colors per page

A page specification must use existing design tokens.

If a genuinely new semantic need appears:

1.  confirm it cannot use an existing token
2.  document the new token
3.  update this design system
4.  then implement it

------------------------------------------------------------------------

## Rule 3 --- Avoid rainbow dashboards

A dashboard should not contain six unrelated accent colors simply to
make cards visually different.

Hierarchy should come from:

-   size
-   spacing
-   typography
-   surface
-   position

not excessive color.

------------------------------------------------------------------------

# 7. Typography

## 7.1 Primary font

Use:

``` text
Inter
```

with a system fallback:

``` text
Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
```

Inter is selected because this is an operational application and
numerical/data readability matters more than decorative personality.

If the existing implementation already uses another high-quality
sans-serif and replacing it would create unnecessary work, preserve it
temporarily until the typography migration is explicitly approved.

------------------------------------------------------------------------

# 8. Type Scale

## Display

``` text
Font size: 32px
Line height: 40px
Weight: 600
```

Use sparingly.

------------------------------------------------------------------------

## Page Heading

``` text
Font size: 28px
Line height: 36px
Weight: 600
```

Primary page title.

------------------------------------------------------------------------

## Section Heading

``` text
Font size: 20px
Line height: 28px
Weight: 600
```

------------------------------------------------------------------------

## Card Heading

``` text
Font size: 16px
Line height: 24px
Weight: 600
```

------------------------------------------------------------------------

## Body

``` text
Font size: 14px
Line height: 20px
Weight: 400
```

This is the default UI text size.

------------------------------------------------------------------------

## Small / Metadata

``` text
Font size: 12px
Line height: 18px
Weight: 400
```

Use for:

-   timestamps
-   metadata
-   helper text
-   secondary labels

Do not use small text for essential information.

------------------------------------------------------------------------

## Labels

``` text
Font size: 12px
Line height: 16px
Weight: 500
```

------------------------------------------------------------------------

## Numeric Values

Important dashboard numbers may use:

``` text
20–28px
Weight: 600
```

depending on the component.

Numbers should be visually strong but not oversized.

------------------------------------------------------------------------

# 9. Typography Rules

### Do

-   Use weight to establish hierarchy.
-   Keep headings short.
-   Use consistent capitalization.
-   Allow numbers to have visual prominence.
-   Use sentence case for most UI text.

### Avoid

-   all-caps paragraphs
-   decorative fonts
-   excessive bold
-   very small body text
-   multiple font families

------------------------------------------------------------------------

# 10. Spacing System

Use a 4px base unit.

``` text
4px   — micro spacing
8px   — compact spacing
12px  — small spacing
16px  — standard spacing
20px  — medium spacing
24px  — section spacing
32px  — major section spacing
40px  — large separation
48px  — page-level separation
64px  — major layout separation
```

Prefer existing spacing tokens rather than arbitrary values.

------------------------------------------------------------------------

# 11. Spacing Principles

## Inside components

Usually:

``` text
8px / 12px / 16px
```

## Between related elements

Usually:

``` text
12px / 16px
```

## Between sections

Usually:

``` text
24px / 32px
```

## Between major page regions

Usually:

``` text
32px / 40px / 48px
```

Whitespace is part of the architecture identity.

Do not fill every available space.

------------------------------------------------------------------------

# 12. Border Radius

OFFSITE should use restrained rounding.

``` text
Small controls:        6px
Inputs:                6px
Cards:                 10px
Modals / drawers:      12px
Large visual panels:   12px
Pills / status badges: 999px
```

Avoid excessive rounded rectangles.

Do not use huge `24px–40px` radius values for normal ERP cards.

------------------------------------------------------------------------

# 13. Borders

Default border:

``` text
1px solid #E4E1DA
```

Borders should be visible enough to establish structure but quiet enough
to avoid visual noise.

Avoid heavy 2px borders unless the element specifically requires strong
emphasis.

------------------------------------------------------------------------

# 14. Shadows

OFFSITE should rely primarily on borders and surface contrast.

### Level 0

No shadow.

Used for:

-   normal page content
-   table rows
-   flat sections

### Level 1

Very subtle:

``` text
0 1px 3px rgba(29, 37, 43, 0.06)
```

Used for:

-   cards when needed
-   dropdowns
-   small floating elements

### Level 2

Subtle elevated surface:

``` text
0 8px 24px rgba(29, 37, 43, 0.10)
```

Used for:

-   modals
-   drawers
-   major overlays

Do not use large dramatic shadows.

------------------------------------------------------------------------

# 15. Buttons

## Primary

Use:

-   Studio Orange background
-   white text
-   6px radius
-   medium font weight

Example:

``` text
+ New Project
```

Primary buttons should be visually obvious without being oversized.

------------------------------------------------------------------------

## Secondary

Use:

-   white/surface background
-   border
-   Ink text

Example:

``` text
Export
```

------------------------------------------------------------------------

## Ghost

Use when the action is low emphasis.

Example:

``` text
View all →
```

------------------------------------------------------------------------

## Danger

Use Danger tokens.

Never use the primary orange for destructive actions.

------------------------------------------------------------------------

# 16. Inputs

Inputs should be:

-   simple
-   readable
-   consistent
-   clearly labeled
-   comfortably clickable

Default:

``` text
Height: approximately 40px
Radius: 6px
Border: 1px Border
Background: Surface
```

Focus state:

-   clear Studio Navy/Info outline
-   never rely on color alone

------------------------------------------------------------------------

# 17. Status Badges

Status badges are compact semantic indicators.

Example:

``` text
[ Design ]
[ Active ]
[ Pending ]
[ Paid ]
[ Overdue ]
```

Use:

-   muted semantic background
-   semantic text
-   pill radius

Do not create unique badge colors for every project type.

Project type and project status are different concepts.

------------------------------------------------------------------------

# 18. Icons

Use one consistent icon family throughout the application.

Recommended:

``` text
Lucide
```

Rules:

-   consistent stroke style
-   generally 16px--20px in normal controls
-   20px--24px in navigation where needed
-   icons support meaning; they do not replace clear labels for
    important actions

Avoid mixing multiple icon libraries.

Avoid decorative icons that add no information.

------------------------------------------------------------------------

# 19. Sidebar

The sidebar is a major brand surface.

Recommended direction:

``` text
Background: Studio Navy
Text: White / muted white
Active item: slightly lighter navy surface
Active indicator: Studio Orange
```

The sidebar should feel premium and stable.

Avoid bright orange backgrounds for entire navigation items.

------------------------------------------------------------------------

# 20. Navigation Typography

Primary navigation:

``` text
14px
Weight: 500
```

Section labels, if used:

``` text
11px–12px
Weight: 600
Uppercase or small-cap styling
Muted contrast
```

Do not over-segment the sidebar.

------------------------------------------------------------------------

# 21. Cards

Default:

``` text
Background: Surface
Border: 1px Border
Radius: 10px
Shadow: none or Level 1
```

Cards should have clear internal spacing.

Typical padding:

``` text
16px–24px
```

depending on card importance.

------------------------------------------------------------------------

# 22. Metric Cards

Metric cards should communicate:

``` text
LABEL
VALUE
CONTEXT / CHANGE
```

Example:

``` text
ACTIVE PROJECTS

12

+2 this month
```

Do not put large decorative icons or illustrations into every metric
card.

------------------------------------------------------------------------

# 23. Project Cards

Project cards are a special component.

They should support:

``` text
Project cover
Project type
Project name
Project code / metadata
Client
Status
Progress
Deadline
Optional financial summary
```

Preferred image ratio:

``` text
16:9
```

The project image should occupy a meaningful but controlled portion of
the card.

The project card should feel more visual than standard administrative
cards.

------------------------------------------------------------------------

# 24. Project Imagery

Preferred treatment:

``` text
16:9 image
↓
soft crop
↓
optional subtle overlay
↓
project metadata
```

Avoid placing too much text directly on top of the image.

The image should remain recognizable.

------------------------------------------------------------------------

# 25. Architectural Grid

The grid is an optional decorative system.

Recommended:

-   thin lines
-   low opacity
-   low contrast
-   large spacing

Possible use:

-   dashboard hero area
-   login
-   empty states
-   project headers
-   section separators

Do not use it behind:

-   dense tables
-   complex forms
-   finance dashboards
-   text-heavy screens

------------------------------------------------------------------------

# 26. Charts

Charts should use the design system rather than default chart-library
colors.

Recommended:

-   primary series: Studio Navy
-   highlight series: Studio Orange
-   supporting series: muted blue/graphite
-   semantic series: semantic colors only when meaning requires them

Avoid 10-color pie charts.

Prefer:

-   line charts
-   bar charts
-   progress indicators
-   compact trend visualizations

Use charts only when they improve decision-making.

------------------------------------------------------------------------

# 27. Tables

Default:

-   white surface
-   subtle borders
-   readable row height
-   strong header hierarchy
-   restrained hover state

Do not create heavy boxed cells around every field.

Preferred:

``` text
Header
────────────────────────────
Row
────────────────────────────
Row
────────────────────────────
Row
```

rather than:

``` text
┌────┬────┬────┬────┐
│    │    │    │    │
├────┼────┼────┼────┤
```

unless a grid structure is genuinely useful.

------------------------------------------------------------------------

# 28. Tabs

Tabs should be simple.

Active tab:

-   Ink text
-   stronger weight
-   subtle Studio Orange indicator or border

Inactive tabs:

-   Graphite/Muted

Avoid large pill-style tabs unless the page specification specifically
requires them.

------------------------------------------------------------------------

# 29. Modals and Drawers

Use drawers when users need contextual editing without losing the
current page.

Use modals for:

-   confirmations
-   focused actions
-   short forms
-   destructive actions

Use full-page forms when the task is complex.

Do not turn every interaction into a modal.

------------------------------------------------------------------------

# 30. Project Image Fallback

If a project has no image:

Do not show a broken image.

Use a designed fallback:

``` text
Warm paper background
+
subtle architectural grid
+
small geometric mark
+
PROJECT
```

The fallback must look intentional.

------------------------------------------------------------------------

# 31. Image Overlay

If text must sit over an image:

-   use a subtle dark/neutral gradient only where necessary
-   maintain text contrast
-   do not use heavy black overlays
-   avoid placing multiple controls over the image

Images should not become dark rectangles just to support text.

------------------------------------------------------------------------

# 32. Design System Anti-Patterns

The following are explicitly discouraged:

-   glassmorphism
-   neon gradients
-   excessive blur
-   giant shadows
-   huge rounded cards
-   excessive pill buttons
-   rainbow dashboards
-   excessive orange
-   random illustration packs
-   inconsistent icon sets
-   multiple unrelated fonts
-   blueprint wallpaper
-   architectural clichés everywhere
-   decorative charts
-   fake 3D effects
-   animation for animation's sake

------------------------------------------------------------------------

# 33. CSS Token Direction

The implementation should expose the design system through centralized
tokens.

Example conceptual structure:

``` css
:root {
  --color-paper: #F7F5F0;
  --color-surface: #FFFFFF;
  --color-surface-warm: #FBFAF7;

  --color-ink: #1D252B;
  --color-graphite: #4F5A61;
  --color-muted: #7B858A;
  --color-border: #E4E1DA;

  --color-studio-navy: #263B4D;
  --color-studio-navy-dark: #1D2D3A;

  --color-studio-orange: #D9822B;
  --color-studio-orange-dark: #B9681E;

  --color-success: #2F8F6B;
  --color-warning: #C58A2A;
  --color-danger: #B95648;
  --color-info: #477C9B;
}
```

The exact implementation may differ depending on the frontend stack.

------------------------------------------------------------------------

# 34. Design Token Rule

Components must consume tokens rather than hard-coded visual values
wherever practical.

Bad:

``` css
color: #263B4D;
```

inside dozens of unrelated components.

Preferred:

``` css
color: var(--color-studio-navy);
```

or the equivalent token system used by the project.

This makes future client branding changes much easier.

------------------------------------------------------------------------

# 35. Brand Replacement Requirement

The client may later provide:

-   final logo
-   brand colors
-   project photography
-   official fonts

The application must therefore make branding replaceable.

Avoid scattering brand-specific values across components.

The ideal future operation is:

``` text
Replace logo
+
update theme tokens
+
replace imagery
=
OFFSITE official brand
```

without rewriting the application.

------------------------------------------------------------------------

# 36. Current Visual Target

The target is approximately:

``` text
Warm paper background
        +
White functional surfaces
        +
Deep architectural navy
        +
Small orange highlights
        +
Quiet borders
        +
Strong typography
        +
Architectural project imagery
        +
Subtle grid geometry
```

This should feel closer to a **professional architecture studio
workspace** than a generic ERP.

------------------------------------------------------------------------

# 37. Approval Gate

Before implementing page-specific designs, review:

-   palette
-   typography
-   spacing
-   radius
-   sidebar
-   buttons
-   cards
-   imagery
-   project cards
-   grid treatment

Once approved, these become the baseline for all page specifications.

------------------------------------------------------------------------

## End of Design System
