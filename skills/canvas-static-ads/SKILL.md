---
name: canvas-static-ads
description: "Design, score, and revise static and carousel ads on Canvas."
---

# Canvas Static Ads

Canonical skill for static display, social, and carousel ad creation inside **Synter Creative Canvas**.

## Mandatory Rules

1. **Editable Canvas Layers Only:** Route all static ads through `design_ad_creatives` / `document_authoring_apply` using `CreativeDesignDocument` vector, text, CTA, and logo layers over text-free backdrops (`photo_only: true`). Never bake headlines, CTAs, or synthetic UI into diffusion images.
2. **Two-Stage vs Fast One-Stage Gate:**
   - **New Brand Concept:** Start in `creative-storyboard-canvas` for visual direction sign-off first.
   - **Resize / Variant Sweep of Approved Concept:** Run the fast one-stage path directly via `design_ad_creatives` with identical verified headline, claims, and CTA (`set_consistency`).
3. **Strict Brand & Anti-Slop Enforcement:** Pass the Tier-1 anti-slop lint that `create_creative_storyboard` and Canvas writes run server-side (`services/ad_design_slop_linter.py`, not a callable MCP tool) (zero repeating grids, zero neon glow > 16px, zero fake macOS traffic lights, zero text scrims over photos, zero emoji bullets, <= 2 non-mono fonts, zero Synter house-brand leaks on customer workspaces).
4. **Rubric v1 Vision QA Gate:** Every rendered PNG must score across all 9 criteria (`claim_accuracy`, `legibility`, `type_handling`, `restraint`, `brand_fidelity`, `platform_spec`, `set_consistency`, `distinctiveness`, `policy`) with mean `>= 4.5`, min `>= 4.0`, and zero hard failures before approval.

## Handoff

Once all sizes pass Rubric v1, hand off to `creative-qa-publish` for human approval, `upload_creative`, and readback verification.
