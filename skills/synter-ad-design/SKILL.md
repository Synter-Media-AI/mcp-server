---
name: synter-ad-design
description: "Draft, render, score, and iteratively revise multi-size raster ad creatives against Synter Rubric v1 nine-criterion visual QA standards. Use when the user asks to design display or social ad images, generate multi-size creative sets, critique ad legibility or contrast, or fix creative QA failures; do not use for video ad rendering or audio spot production."
---

# Synter Ad Design

Server-enforced raster ad design and iterative visual QA loop. Route multi-size ad creation and revision requests through `design_ad_creatives`, which drafts, renders, critiques, and revises every requested format against Rubric v1 before presenting assets to the user.

## Prerequisites & Inputs

- **Workspace Brand Snapshot:** Verified brand facts, colors, typography, real product imagery, logos, and `protected_names` from the workspace brand profile.
- **Creative Brief:** Target platform(s), required dimensions/aspect ratios, core offer, and CTA.
- **Verified Claims Only:** Caller-supplied copy is not proof. Every metric, price, ranking, guarantee, customer name, logo, or testimonial must already exist in verified workspace facts before rendering.

## Tool Routing

- **`design_ad_creatives` (Golden Path):** Default tool for creating or revising ad image sets across sizes. Defaults to **3 distinct creative variants (`variants=3`)** testing distinct hooks/layouts so the user has 3 options to choose from (unless another count is requested).
- **Structured Tables:** Default any creative copy matrix or spec table to Synter's native Table (`upsert_project_dataset` / `project_sheet_create`), never Google Sheets unless explicitly requested.
- **`create_image_asset`:** Use **only** to generate one-shot supporting background/illustration art, never as a substitute for finished ad layouts.
- **`document_authoring_render`:** After any direct artboard edit, call `document_authoring_render` immediately and inspect both the rendered image and its `qa` payload before making another edit.

## Rubric v1 Scoring Contract

Every raster ad is scored `1`-`5` across these nine exact criteria:

| Criterion | What it measures |
|---|---|
| `claim_accuracy` | Every metric, price, ranking, guarantee, testimonial, customer name, and logo is supported by verified workspace facts. |
| `legibility` | Text meets the per-format minimum (never below 11px at 1x) and WCAG contrast (4.5:1 body, 3:1 large text). |
| `type_handling` | Protected names are intact and line breaks avoid orphans and severely ragged lines. |
| `restraint` | One focal point, at most one motif, and no crowding or competing decoration. |
| `brand_fidelity` | Real brand assets, colors, type, and voice are used accurately. |
| `platform_spec` | Dimensions, copy limits, and 9:16 top 14%/bottom 20% safe zones are respected. |
| `set_consistency` | Headline, claims, eyebrow, stat, and CTA remain identical across sizes. |
| `distinctiveness` | Art direction is specific to the brand rather than generic stock or AI effects. |
| `policy` | Creative and proof comply with advertising policy, including endorsement rules. |

**Pass threshold:** `5` is exceptional, `4` is shippable, and `3` or below requires revision. Shipping requires all nine scores present, mean **≥4.5**, no score **<4**, and zero hard failures. Unsupported claims, failed legibility, and splitting a protected brand/product name across lines are **hard failures**. Incomplete or unavailable visual QA returns `needs_review`.

### Rubric v1 Failure Catalog

| Failure case | Criterion | Hard fail | Required fix |
|---|---|---:|---|
| Invented metric `10× ROAS` with no verified fact | `claim_accuracy` | Yes | Remove it or persist reliable proof in verified workspace facts. |
| `no fees` when fees exist | `claim_accuracy` | Yes | Replace with accurate verified fee language. |
| `Claude Code` split across lines | `type_handling` | Yes | Reflow or resize so the protected name stays on one line. |
| A one-word final-line orphan | `type_handling` | No | Reflow copy into balanced lines. |
| 9px text on a 300x250 ad | `legibility` | Yes | Increase text to at least the computed minimum (11px here). |
| Text contrast of 2.8:1 | `legibility` | Yes | Change foreground/background to meet 4.5:1 body or 3:1 large-text contrast. |
| Logo crowding the headline or CTA | `restraint` | No | Reduce/reposition the logo and restore clear spacing and hierarchy. |
| Two competing visual motifs | `restraint` | No | Keep one motif and one focal point. |
| CTA differs across sizes | `set_consistency` | No | Use the same verified CTA in every size. |
| TikTok text inside the bottom 20% safe zone | `platform_spec` | No | Move essential text above 80% of canvas height. |
| Generic stock imagery or generic AI slop | `distinctiveness` | No | Replace it with restrained, brand-specific art direction and real assets. |
| Unverified customer logos or testimonials | `claim_accuracy` | Yes | Remove them or add explicit verified proof/permission to workspace facts. |

## Step-by-Step Execution Loop

1. **Load brand context:** Pull the workspace brand snapshot, `protected_names`, and approved logo/product assets.
2. **Verify claims:** Strip or ask the user to substantiate any unverified number, price, guarantee, logo, or quote before rendering.
3. **Render synchronized set:** Call `design_ad_creatives` (or `document_authoring_render` after direct artboard edits) with identical headline, eyebrow, stat, claims, and CTA across every size.
4. **Inspect `qa` output:** Check `status`, `hard_failures`, every criterion score, `issues`, and `fix_hint` values.
5. **Revise and re-render:** Reflow line breaks, enlarge text (≥11px at 1x), raise contrast (≥4.5:1 body / ≥3:1 large), clear 9:16 safe zones (top 14%, bottom 20%), or simplify to a single motif until `status` is approved (mean **≥4.5**, no score **<4**).
6. **Deliver verified set:** Present only QA-approved assets as finished or launch-ready.

## Safety Gates & Error Recovery

- **Never Bypass `needs_review`:** Never label a `needs_review` asset as finished, approved, launch-ready, or safe to upload.
- **Visual QA Unavailable:** If the vision scorer times out or QA is incomplete, retry the render/evaluation rather than shipping unscored images.
- **Persistent Hard Failure on Compact Sizes (e.g. `300x250`, `320x50`):** Shorten headline copy across the entire set (preserving `set_consistency`) so compact banners keep ≥11px type without splitting `protected_names`.

## Output Contract & Concrete Example

Return the approved multi-size asset previews/IDs, exact shared copy (`headline`, `cta`), and Rubric v1 QA summary confirming mean **≥4.5** and no score **<4**.

**Example - Fixing a `needs_review` Display + Stories Set:**
- **Input:** `300x250` and `1080x1920` ads with headline `"Get 10× ROAS with Claude Code today"`.
- **QA Verdict:** `status: "needs_review"` - `claim_accuracy` hard fail (`10× ROAS` unverified), `type_handling` hard fail (`Claude Code` split across lines on `300x250`), `platform_spec` issue (CTA at `y=1650` inside bottom 20% of `1080x1920`).
- **Resolution:** Replace unverified claim with verified workspace copy `"Automate cross-platform builds with Claude Code"`, tighten container width/font scale so `Claude Code` stays on one line ≥12px, lift CTA above `80%` canvas height on `1080x1920`, re-render via `design_ad_creatives`, and confirm all 9 scores ≥4 with mean 4.7 before presenting.

## 1-Second Flash Comprehension Gate (`thumbnail-flash-test`)

Before marking any display, social, or video-companion creative launch-ready, run the **1-Second Flash Gate** (`thumbnail-flash-test` / `thumbnail-studio`):
- **Title-blind comprehension:** A viewer must grasp the single core offer in `< 1000ms` without reading accompanying ad copy or headlines.
- **0-4 word hook cap:** Keep primary display hooks to 0-4 bold words; never pack paragraphs or dense tables onto an ad graphic.
- **Mobile 168px legibility & contrast:** Maintain `>= 4.5:1` figure-ground luminance contrast and `<= 14%` edge clutter density.
- **Composite-only official brand logo:** Never let an image generator draw or approximate a logo; programmatically composite the verified official logo asset from `brand_guidelines` (`apps/web/public/brand/synter-logo-light.png` or `synter-logo-dark.png` for Synter house ads).
