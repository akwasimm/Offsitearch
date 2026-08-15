# OFFSITE Studio ERP --- Imagery System

**Document:** `06-IMAGERY.md`\
**Status:** Draft --- global imagery and visual asset contract\
**Parent:** `00-FRONTEND-MASTER.md`\
**Depends on:** `01-DESIGN-SYSTEM.md`, `03-LAYOUT-SYSTEM.md`,
`04-COMPONENT-SYSTEM.md`

------------------------------------------------------------------------

# 1. Purpose

This document defines how imagery is used throughout OFFSITE Studio ERP.

The purpose is not to make the ERP decorative.

The purpose is to use imagery where it strengthens the connection
between the software and the architecture studio's real work.

The central principle is:

> **Use imagery to provide context and identity, not decoration.**

------------------------------------------------------------------------

# 2. Imagery Philosophy

OFFSITE should visually recognize that its users work with:

-   buildings
-   interiors
-   spaces
-   materials
-   drawings
-   sites
-   construction
-   design concepts

However, the ERP remains operational software.

Therefore:

``` text
Architecture identity
        +
Functional clarity
        =
OFFSITE imagery language
```

Do not turn operational pages into an architecture portfolio.

------------------------------------------------------------------------

# 3. Imagery Priority

Preferred hierarchy:

1.  Real studio/client project imagery
2.  Real architectural renders
3.  Real site photographs
4.  Real drawings/document previews
5.  Approved generated placeholders
6.  Generic imagery only when explicitly justified

Real project material always takes precedence over generated imagery
when available and approved for use.

------------------------------------------------------------------------

# 4. Project Cover Images

Project covers are the most important imagery category.

Every project may have:

``` text
project_cover_image
```

The image should help a user recognize the project quickly.

Preferred content:

-   exterior render
-   completed building photograph
-   interior render
-   interior photograph
-   site photograph
-   architectural elevation
-   concept/massing visualization

------------------------------------------------------------------------

# 5. Project Cover Aspect Ratio

Primary project-card ratio:

``` text
16:9
```

Recommended source generation/upload target:

``` text
16:9
```

The UI should crop the source consistently rather than allowing every
card to have a different height.

------------------------------------------------------------------------

# 6. Project Cover Composition

Important project content should generally be placed near the visual
center.

Avoid:

-   critical architectural elements touching the crop edges
-   tiny buildings occupying only a small portion of the frame
-   excessive sky
-   excessive empty foreground
-   important text embedded into the image
-   logos generated inside the image

The UI owns the text.

The image should not need text to communicate the project name.

------------------------------------------------------------------------

# 7. Image Treatment

Default:

``` text
Natural image
+
consistent crop
+
no heavy filter
```

Possible subtle treatments:

-   slight dark overlay when text must appear over an image
-   subtle desaturation for supporting imagery
-   gentle contrast adjustment

Do not apply a heavy cinematic filter to every project.

The project image should remain believable.

------------------------------------------------------------------------

# 8. Project Card Image

Recommended structure:

``` text
┌───────────────────────────────┐
│                               │
│        PROJECT IMAGE          │
│                               │
├───────────────────────────────┤
│ Project type       Status     │
│                               │
│ Project name                  │
│ Client · metadata            │
│                               │
│ Progress                      │
│ ███████████░░░                │
└───────────────────────────────┘
```

The image should be visually important but should not dominate the card
to the point that project information becomes secondary.

------------------------------------------------------------------------

# 9. Project Detail Image

The project detail page may use a larger cover.

Possible structure:

``` text
Project identity
        ↓
Large project image
        ↓
Project summary
```

The detail image may use:

``` text
16:9
```

or a wider editorial crop depending on the page specification.

Do not use full-screen hero photography by default.

------------------------------------------------------------------------

# 10. Project Type Visual Language

Different project categories may have different imagery styles.

## Residential

Preferred:

-   homes
-   villas
-   apartments
-   residential interiors
-   landscape connected to the residence

Visual character:

-   warm
-   human
-   material-focused
-   believable

Avoid generic luxury mansion imagery unless the actual studio work is
luxury residential.

------------------------------------------------------------------------

## Commercial

Preferred:

-   offices
-   commercial buildings
-   retail
-   hospitality where applicable
-   urban architecture

Visual character:

-   structured
-   contemporary
-   professional
-   larger scale

------------------------------------------------------------------------

## Interior

Preferred:

-   interior spaces
-   material details
-   furniture
-   lighting
-   spatial composition

Visual character:

-   editorial
-   material-focused
-   controlled
-   realistic

------------------------------------------------------------------------

# 11. Generated Placeholder Strategy

When a real project image is unavailable, the system may use an
AI-generated placeholder.

Generated imagery should be treated as:

> **temporary visual identity, not fake project documentation.**

Never imply that an AI-generated placeholder is a real completed
project.

If appropriate, metadata can identify it internally as a placeholder.

------------------------------------------------------------------------

# 12. Generated Image Style

Generated project imagery should follow one consistent visual family.

Preferred characteristics:

-   realistic architectural visualization
-   restrained composition
-   contemporary architecture
-   believable materials
-   realistic lighting
-   physically plausible structures
-   professional architectural photography/render aesthetic
-   minimal human presence
-   no visible AI artifacts

Avoid:

-   impossible geometry
-   floating structures
-   warped windows
-   duplicated furniture
-   nonsensical staircases
-   distorted people
-   unreadable fake signage
-   excessive futuristic architecture
-   fantasy buildings
-   extreme HDR
-   oversaturated colors

------------------------------------------------------------------------

# 13. Generated Image Prompt Direction

The coding agent does not need to generate images itself unless
explicitly instructed.

When image-generation prompts are required, the visual direction should
resemble:

``` text
Contemporary architectural visualization,
editorial architecture photography,
realistic materials,
natural daylight,
restrained color palette,
precise architectural geometry,
professional architectural studio presentation,
high realism,
subtle shadows,
clean composition,
no text,
no logos,
no watermark.
```

This is a direction, not a mandatory literal prompt.

Page-specific generation prompts may refine it.

------------------------------------------------------------------------

# 14. Residential Placeholder Example

Conceptual prompt:

``` text
Contemporary residential architecture,
two-storey modern residence,
natural stone, concrete and warm timber,
large but believable glazing,
landscaped entrance,
soft natural daylight,
professional architectural visualization,
editorial architecture photography aesthetic,
restrained warm neutral palette,
realistic construction details,
no people,
no text,
no logos,
no watermark.
```

------------------------------------------------------------------------

# 15. Commercial Placeholder Example

Conceptual prompt:

``` text
Contemporary commercial architecture,
mid-scale urban office building,
concrete and glass facade,
realistic structural proportions,
landscaped public entrance,
soft daylight,
professional architectural visualization,
editorial architecture photography aesthetic,
restrained neutral palette,
realistic materials,
no text,
no logos,
no watermark.
```

------------------------------------------------------------------------

# 16. Interior Placeholder Example

Conceptual prompt:

``` text
Contemporary interior architecture,
refined commercial/residential interior,
natural stone, timber and textured plaster,
carefully composed furniture,
soft daylight,
realistic architectural photography,
material-focused composition,
restrained neutral palette,
high realism,
no people,
no text,
no logos,
no watermark.
```

------------------------------------------------------------------------

# 17. Image Consistency

Generated images shown together should feel like they belong to the same
studio.

Maintain consistency in:

-   lighting
-   realism
-   color restraint
-   architectural sophistication
-   camera perspective
-   material quality
-   visual density

Do not generate one project as a cinematic futuristic render and another
as a bright stock-photo-style mansion.

------------------------------------------------------------------------

# 18. Image Color Direction

Project imagery should work naturally with the OFFSITE interface.

Preferred broad palette:

-   stone
-   concrete
-   warm white
-   beige
-   timber
-   muted gray
-   restrained blue
-   natural greens

Images may contain other colors naturally.

Do not artificially recolor real project photography to match the UI.

------------------------------------------------------------------------

# 19. Do Not Force Brand Colors Into Images

The OFFSITE orange and navy are UI colors.

Do not instruct image generation to place orange/navy objects into every
project image.

The UI and imagery should complement each other rather than look
artificially branded.

------------------------------------------------------------------------

# 20. Site Visit Imagery

Site visits are inherently visual.

Site photographs may be displayed in:

-   site visit details
-   project activity
-   galleries
-   reports
-   project timelines

Site images should remain documentary.

Do not apply heavy filters.

------------------------------------------------------------------------

# 21. Site Photo Grid

Possible desktop layout:

``` text
┌───────────────┬───────────────┬───────────────┐
│               │               │               │
│    Photo      │    Photo      │    Photo      │
│               │               │               │
└───────────────┴───────────────┴───────────────┘
```

Mobile:

``` text
┌─────────────────┐
│      Photo      │
└─────────────────┘

┌─────────────────┐
│      Photo      │
└─────────────────┘
```

The exact gallery behavior belongs to the relevant page specification.

------------------------------------------------------------------------

# 22. Document Preview Imagery

Documents may use previews where technically available.

Useful preview types:

-   PDF first page
-   drawing preview
-   floor plan
-   elevation
-   image
-   render
-   presentation cover

The preview should help recognition.

------------------------------------------------------------------------

# 23. Drawing Previews

Architectural drawings are important visual assets.

Possible:

``` text
Floor Plan
Elevation
Section
Detail
Presentation Board
```

Treat these as document content, not decorative backgrounds.

Maintain readable thumbnails.

------------------------------------------------------------------------

# 24. Document Thumbnail Fallbacks

If a preview cannot be generated:

``` text
[FILE TYPE]

PDF
DWG
XLSX
DOCX
```

Use a consistent file-type treatment.

Do not use random stock illustrations for file types.

------------------------------------------------------------------------

# 25. Employee Images

Employee photos are optional.

If provided:

-   use consistent crop
-   use circular or controlled rectangular treatment depending on
    component
-   preserve recognizability

If unavailable:

-   use initials
-   use a neutral generated avatar only if explicitly approved

Do not generate fake employee portraits without a legitimate product
reason.

------------------------------------------------------------------------

# 26. Client Images

Client images are optional.

Do not require an image to create a client.

Use initials/text fallback.

------------------------------------------------------------------------

# 27. Dashboard Imagery

Dashboard imagery should be limited.

Good:

-   small project thumbnails
-   compact project cover strip
-   recent site image
-   project visual summary

Bad:

-   full-screen architecture hero
-   multiple large decorative photos
-   portfolio carousel
-   random architecture photography unrelated to studio data

The dashboard is a command center, not a website homepage.

------------------------------------------------------------------------

# 28. Login Page Imagery

The login page may use a more expressive architectural visual.

Possible direction:

``` text
Minimal architectural image
+
warm paper interface
+
OFFSITE identity
```

The image should remain subtle.

Avoid generic "futuristic architecture" imagery.

------------------------------------------------------------------------

# 29. Empty-State Imagery

Empty states may use:

-   subtle architectural grid
-   geometric mark
-   minimal line illustration
-   project-related visual

Avoid large cartoon illustrations.

------------------------------------------------------------------------

# 30. Background Images

Background imagery is allowed only in selected contexts.

Good candidates:

-   login
-   project detail
-   selected project header
-   special empty state
-   dashboard visual accent

Bad candidates:

-   attendance tables
-   finance tables
-   settings
-   forms
-   dense reports

Background imagery must never interfere with readability.

------------------------------------------------------------------------

# 31. Architectural Grid Asset

A subtle architectural grid may be generated with CSS/SVG rather than
raster imagery.

Preferred approach:

``` text
CSS/SVG grid
```

because it:

-   scales perfectly
-   loads quickly
-   is easy to recolor
-   can remain extremely subtle
-   does not require image files

The grid should use the design-system border tone at very low visual
prominence.

------------------------------------------------------------------------

# 32. Geometry Assets

Optional geometric marks may be used.

Preferred:

-   rectangles
-   lines
-   simple intersections
-   modular forms
-   measured shapes

Avoid:

-   literal house icons
-   random building silhouettes
-   roofline logos
-   compass decorations
-   blueprint symbols everywhere

------------------------------------------------------------------------

# 33. Image Loading

Images must support:

-   lazy loading where appropriate
-   responsive sizing
-   optimized formats
-   placeholder state
-   error fallback

Do not load high-resolution originals into tiny cards.

------------------------------------------------------------------------

# 34. Image Error State

If an image fails:

Do not show a broken browser image icon.

Use:

``` text
Warm surface
+
subtle grid
+
image unavailable
```

or the appropriate component fallback.

------------------------------------------------------------------------

# 35. Image Upload Rules

When users upload project imagery:

Validate:

-   supported format
-   file size
-   dimensions where appropriate

Show:

-   upload progress
-   success
-   failure
-   retry

Preserve the current image until the new image is successfully uploaded
when practical.

------------------------------------------------------------------------

# 36. Image Replacement

Replacing a project image should not destroy the previous image before
the new image is confirmed.

Preferred flow:

``` text
Select new image
↓
Preview
↓
Upload
↓
Success
↓
Set as project cover
```

The exact workflow may be simplified depending on backend support.

------------------------------------------------------------------------

# 37. Image Cropping

Users should not be forced to upload perfectly cropped images.

Where possible:

-   preview crop
-   preserve focal area
-   use consistent card aspect ratio

Do not stretch images.

------------------------------------------------------------------------

# 38. Image Accessibility

Decorative images:

``` text
alt=""
```

Meaningful project imagery:

``` text
alt="Sharma Residence exterior"
```

Do not generate verbose alt text.

Alt text should identify the useful subject.

------------------------------------------------------------------------

# 39. Image Privacy

Project imagery may contain:

-   private client spaces
-   addresses
-   people
-   construction information
-   sensitive documents

The system must respect the studio's access controls.

Do not expose project images through public URLs unless explicitly
intended.

------------------------------------------------------------------------

# 40. Image Performance

Recommended principles:

-   serve appropriately sized images
-   prefer modern formats where supported
-   lazy-load below-the-fold imagery
-   avoid duplicate image requests
-   use thumbnails for lists
-   load full-resolution imagery only when needed

------------------------------------------------------------------------

# 41. Image Asset Naming

Use semantic names.

Preferred:

``` text
sharma-residence-cover.webp
kaveri-gallery-cover.webp
skyline-tower-cover.webp
```

Avoid:

``` text
IMG_20260815_0932.jpg
final-final-2.png
image123.png
```

------------------------------------------------------------------------

# 42. Generated Asset Storage

Generated placeholders should be treated as normal project assets after
approval.

They should not require special UI logic just because they were
AI-generated.

The source/origin may be tracked in metadata if required.

------------------------------------------------------------------------

# 43. Copyright / Source Rule

For production imagery:

-   prefer client-owned images
-   prefer studio-owned renders
-   use properly licensed external imagery if required
-   do not download random architecture photographs from the internet
    for production use
-   generated imagery should follow the applicable platform's terms

The ERP should not depend on copyrighted stock imagery without
permission.

------------------------------------------------------------------------

# 44. Image Selection Rule

If a real project image is supplied later:

``` text
Real project image
        >
Generated placeholder
```

Do not force a generated image to remain because it matches the UI
better.

Authenticity wins.

------------------------------------------------------------------------

# 45. Visual Quality Rule

A bad generated image is worse than no image.

If an AI-generated placeholder looks obviously artificial:

Use the architectural grid fallback instead.

Do not ship visibly broken AI imagery just to fill a card.

------------------------------------------------------------------------

# 46. Image Density

Do not use imagery merely because a card has empty space.

Every image should answer one of:

-   What project is this?
-   What does this document contain?
-   What happened at this site?
-   What visual identity does this project have?

If it answers none, remove it.

------------------------------------------------------------------------

# 47. Page-Specific Image Overrides

A page specification may define:

-   image ratio
-   crop
-   placement
-   overlay
-   gallery behavior
-   image priority

But it should remain consistent with this global imagery system.

------------------------------------------------------------------------

# 48. AI Coding Agent Rules

The coding agent must:

1.  Read this imagery document before adding visual assets.
2.  Prefer real project assets when provided.
3.  Use generated placeholders only where approved.
4.  Never invent project-specific images without instruction.
5.  Never use random stock images to fill empty space.
6.  Never place decorative imagery on dense operational screens without
    approval.
7.  Use the correct aspect ratio.
8.  Optimize images for their rendered size.
9.  Provide meaningful alt text for meaningful images.
10. Provide fallbacks for missing/broken images.
11. Never expose private project imagery through unintended public URLs.
12. Keep image treatment consistent.
13. Do not add text/logos inside generated project images.
14. Do not introduce a new imagery style for a single page without
    approval.
15. Prefer CSS/SVG for simple architectural grids and geometry instead
    of raster images.
16. Treat poor generated imagery as a failure state, not acceptable
    filler.

------------------------------------------------------------------------

# 49. Approved Visual Direction Summary

The OFFSITE imagery system should feel:

``` text
Architectural
        +
Editorial
        +
Realistic
        +
Warm
        +
Restrained
```

Avoid:

``` text
Generic stock
+
AI fantasy architecture
+
Luxury cliché
+
Blueprint wallpaper
+
Decorative portfolio UI
```

------------------------------------------------------------------------

# 50. Imagery Approval Gate

Before implementing major image-driven pages, verify:

-   project cover style
-   generated placeholder style
-   image aspect ratios
-   crop behavior
-   project type imagery
-   site visit gallery
-   document previews
-   fallback treatment
-   grid/geometry assets
-   image performance
-   privacy behavior

------------------------------------------------------------------------

## End of Imagery System
