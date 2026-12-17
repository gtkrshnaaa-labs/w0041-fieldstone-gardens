# Product Requirements Document: Fieldstone Gardens

- Repository: `w0041-fieldstone-gardens`
- Sector: Landscape design and garden construction
- Concept: Landscape design-build studio with project portfolio, services, garden estimate builder, and journal
- Owner: gtkrshnaaa
- Status: Implemented (v1)
- Design direction: Architectural landscape studio with forest green, limestone paper, muted brass, Newsreader, and Outfit

## 1. Product Summary
Fieldstone Gardens is a design stock landscape design-build studio site. It presents six filterable projects with detail pages, four service notes, three journal articles, and a garden estimate builder that calculates an indicative range and saves a site-visit request.

## 2. Goals
- Present six built projects filterable by garden type with location, year, size, and full case detail.
- Explain design, build, planting, and aftercare services with clear phases.
- Let visitors estimate a garden budget from type, size, finish level, and scope elements, with a live range, timeline, validation, and saved confirmation.
- Deliver a grounded, architectural landscape identity that feels crafted by a real design-build studio.

## 3. Non-Goals
- No user accounts, payment processing, or backend service in v1.
- No third-party booking, CRM, or analytics integrations.

## 4. Target Audience
Homeowners and small businesses in the West Country planning a courtyard, terrace, family garden, or meadow and looking for one studio to design and build it.

## 5. Brand and Visual Direction
A refined design-build portfolio with clean framed imagery, hairline schedules, quiet material swatch tiles, soft ambient card shadows, and restrained 4px controls. Editorial serif headlines, calmer CTA surfaces, and photography-first project framing replace decorative plan ticks and bright accent bands. This repository ships a bespoke `src/styles/site.css` with no shared template stylesheet.

## 6. Routes and Information Architecture
| Route | Purpose |
| --- | --- |
| `index.html` | Home with forest hero, studio statement, selected projects, services preview, material palette, journal teaser, and CTA |
| `pages/projects.html` | Project index with type filters and six projects |
| `pages/projects/<slug>.html` | Six project detail pages with brief, design, materials, and outcome |
| `pages/services.html` | Four service rows, five-phase process, and material palette |
| `pages/estimate.html` | Garden estimate builder with live range and saved confirmation |
| `pages/journal.html` | Journal index with three articles |
| `pages/journal/<slug>.html` | Three journal articles with prose, pull quote, and related card |

## 7. Key Interactions
- Project index with type filter chips (Courtyard, Family garden, Meadow, Terrace), result count, and empty-safe reset.
- Six project detail pages with brief, design response, materials list, outcome quote, and next-project link.
- Garden estimate builder with garden type, size slider, finish level, scope checkboxes, live range and timeline, validation, and localStorage persistence.
- URL type preset support from project and service links into the estimate builder.
- Services page with four service rows, five-phase process, and material palette.
- Three journal articles with pull quotes and related links, plus six Three.js garden vignette renders.

## 8. Technical Constraints
- Static HTML, bespoke CSS, and classic deferred JavaScript.
- Works from `file://` and from an unprivileged nginx container with dynamic 50% host resource caps.
- Pinned dependencies: `@axe-core/playwright` 4.14.1, `@playwright/test` 1.65.2, `three` 0.187.0.
- Local state is stored in localStorage with a site-specific key prefix.

## 9. Accessibility and Performance
- Semantic landmarks, skip link, visible focus rings, keyboard-operable controls, live status regions, and zero automated axe violations.
- Bespoke Three.js scene renders are screenshotted through headless Chromium and optimized to 720px PNG assets.

## 10. Implementation Status
All routes, interaction models, Three.js visuals, automated tests, and sealed verification evidence are implemented in v1. Verification package: `tests/verifications/tasks/task-002-fieldstone-gardens/VERIFICATION.md`.
