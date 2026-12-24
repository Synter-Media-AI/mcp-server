---
name: canvas-landing-pages
description: "Build and publish brand-grounded landing pages on Canvas."
---

# Canvas Landing Pages

Canonical skill for creating and iterating on hosted landing pages inside **Synter Creative Canvas** (`HtmlArtifactRenderer`).

## Workflow

1. **Brand & Message Match Preflight:** Load verified workspace brand tokens, real product captures, and ad-to-page offer/headline alignment. Optionally benchmark page section structure via Mobbin (`search_sections`, read-only reference).
2. **Stage-1 Draft on Synter Canvas:** Author desktop + mobile HTML sections with real brand tokens, clear CTA hierarchy, and zero unverified claims/logos/testimonials. Render inside Synter Canvas via `create_landing_page` / `studio_edit_landing_page`.
3. **Visual QA & Tracking Verification:** Inspect rendered screenshots via Rubric v1 multimodal QA (legibility, WCAG contrast, restraint, strict brand isolation) and verify conversion pixels / form CRM destinations before publishing (`publish_landing_page`).
4. **Approval Gate:** Never publish a landing page or route paid traffic without explicit human approval on Synter Canvas.
