# Design Audit and Credibility Refinement: w0041-fieldstone-gardens

## 1. Scope

This audit reviews the shipped visual system for the Landscape design and build site against real-world sector expectations. The 3D renders are treated as placeholder illustrations that clients will replace with real photography, so every image slot must remain neutral, photo-ready, and independent of decorative frame styling.

## 2. Credibility Findings

- Decorative plan ticks, layered framing marks, bright sand CTA bands, and some heavy uppercase labels pushed an already editorial studio towards an illustrated portfolio.
- Project rows and material swatches lacked the calm frame consistency needed to present real garden photography at architectural quality.
- Estimate and service components carried mixed radii and accent emphasis that diluted a disciplined studio voice.

## 3. Revised Art Direction

Architectural landscape studio: forest green, limestone paper, muted brass, Newsreader, Outfit, clean framed imagery, refined swatch tiles, hairline schedules and 4px controls.

## 4. Changes Applied

- Removed plan ticks and decorative frame marks; standardised project imagery on neutral stone-to-paper gradients ready for real garden photography.
- Refined type scale, spacing, buttons, cards, project detail, services, estimate, and journal components with hairline rules and soft ambient depth.
- Muted the CTA band to limestone, rebuilt swatch and material tiles with clean full-bleed chips, and calmed the footer accent treatment.

## 5. Photo-Ready Image Contract

All hero, card, journal, and detail image containers use restrained neutral gradients, consistent border radii, and `object-fit: contain` presentation. Replacing a Three.js PNG with real photography only requires updating the image file and, where appropriate, switching the object-fit treatment to `cover`.

## 6. Verification

- Playwright functional, accessibility, and responsive suite passes 10/10.
- Evidence package recaptured at revision 2 with fresh screenshots across desktop and mobile states.
