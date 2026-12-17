# Fieldstone Gardens

Built and maintained by [gtkrshnaaa](https://github.com/gtkrshnaaa).

Design stock landscape design and build studio site with filterable projects, service notes, a garden estimate builder, and journal articles.

The product requirements live in [docs/prd.md](docs/prd.md). The site renders directly from `file://` with no build step and ships with an unprivileged nginx container and Playwright coverage.

## Design Direction

Grounded landscape editoral with forest green, limestone, warm sand, brass rules, Newsreader serif headlines, and plan-drawing details. A measured, architectural portfolio: Newsreader headlines with italic accents, hairline brass and ink rules, numbered project index rows, material swatches, plan ticks, and a deep forest palette against limestone paper. All visual styling lives in a single bespoke `src/styles/site.css`.

## Features

- Project index with type filter chips (Courtyard, Family garden, Meadow, Terrace), result count, and empty-safe reset.
- Six project detail pages with brief, design response, materials list, outcome quote, and next-project link.
- Garden estimate builder with garden type, size slider, finish level, scope checkboxes, live range and timeline, validation, and localStorage persistence.
- URL type preset support from project and service links into the estimate builder.
- Services page with four service rows, five-phase process, and material palette.
- Three journal articles with pull quotes and related links, plus six Three.js garden vignette renders.

- Bespoke Three.js scene renders captured through headless Chromium and optimized to 720px PNGs.
- Accessibility: skip link, keyboard focus states, live status regions, and automated axe checks.

## Pages

| Route | Purpose |
| --- | --- |
| `index.html` | Home with forest hero, studio statement, selected projects, services preview, material palette, journal teaser, and CTA |
| `pages/projects.html` | Project index with type filters and six projects |
| `pages/projects/<slug>.html` | Six project detail pages with brief, design, materials, and outcome |
| `pages/services.html` | Four service rows, five-phase process, and material palette |
| `pages/estimate.html` | Garden estimate builder with live range and saved confirmation |
| `pages/journal.html` | Journal index with three articles |
| `pages/journal/<slug>.html` | Three journal articles with prose, pull quote, and related card |

## Local Preview

Open `index.html` directly in a browser, or serve over HTTP:

```bash
python3 -m http.server 4350 --bind 127.0.0.1
```

## Container Deployment

```bash
./scripts/sh/deploy.sh
```

Published on `http://127.0.0.1:4350` by default. Override with `HOST_PORT=4450 ./scripts/sh/deploy.sh`. Other commands: `./scripts/sh/redeploy.sh` and `./scripts/sh/teardown.sh`.

## Automated Tests

```bash
npm ci --ignore-scripts --no-audit --no-fund
npx playwright install chromium
npx playwright test --config tests/playwright.config.js
```

## Three.js Visual Renders

```bash
npm run render:visuals
```

The renderer is at `scripts/tools/render-visuals.js` with scene builders in `scripts/tools/renderer.js`. Visual metadata lives in `src/data/visuals.data.js`.

## Architecture

```text
w0041-fieldstone-gardens/
├── index.html
├── pages/
├── assets/images/visuals/
├── src/
│   ├── styles/site.css
│   ├── data/visuals.data.js
│   └── main.js
├── scripts/sh/, scripts/tools/
├── docker/
├── tests/
├── docs/prd.md
├── tasks/
├── package.json, package-lock.json
├── LICENSE
└── README.md
```
