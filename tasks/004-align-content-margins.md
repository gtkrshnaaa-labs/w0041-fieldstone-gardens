---
id: "004"
title: "Align header, footer, and section content margins"
type: "fix"
status: "in-progress"
created_at: "2026-12-17"
updated_at: "2026-12-17"
---

# [Fix] Align header, footer, and section content margins

## Description
The header and several full-bleed bands use different horizontal padding from the main content containers, so the brand, navigation, and call to action do not sit on the same left and right rails as section content. Normalise every page to one shared content grid at desktop and mobile widths.

## Acceptance Criteria
- [ ] Header, footer, content containers, and full-bleed bands share one desktop content edge
- [ ] Mobile header, footer, containers, and bands share a 20px side gutter
- [ ] Alignment verified across home and inner pages at 1440px and 390px
- [ ] Playwright and axe checks pass
- [ ] Verification evidence sealed at revision 3 100/100
- [ ] Pushed to devv and main
