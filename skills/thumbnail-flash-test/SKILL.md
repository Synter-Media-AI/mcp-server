---
name: thumbnail-flash-test
description: "Run a blind 1-second thumbnail comprehension gate, 168px mobile read, and safe-zone QA."
---

# 1-Second Thumbnail Flash Test

Generation is cheap; judgement is scarce. Viewers scrolling YouTube, LinkedIn Live, X, or Meta feeds grant a thumbnail at most 1.0 second before reading the title. If a cold viewer cannot describe what the video or offer is about after a 1-second flash without the title, the thumbnail fails.

Use this skill to evaluate any YouTube, livestream, podcast, or paid social thumbnail before publishing. To design or re-render a thumbnail from scratch, pair with `thumbnail-studio`.

## Core Principle

Every thumbnail is graded as a **blind comprehension test**, not a desktop aesthetics review. Dense multi-sentence webinar flyers look clean at 100% zoom on a laptop and fail completely at 168x94px on a phone.

## Four-Step Execution Workflow

### Step 1: Blind Cold-Read Pass (Hide Title & Brief First)

Inspect the image **before** anchoring on the video title or creative brief.

1. Write a single blind premise sentence (`<= 12` words): *"After 1 second, what is this video about?"*
2. Count distinct visual clusters (subject/portrait, hero prop/proof graphic, text hook, badge/logo). Anything above **3 clusters** fails restraint.
3. Downsample mentally or visually to **168x94px** (YouTube mobile sidebar width) and **2.5px squint blur**. Transcribe only the words that stay unmistakably legible.

### Step 2: Title-Independent Concept Match & Complementarity

Now reveal the real video/livestream title and compare:

- Does the blind 1-second guess match the actual topic and stakes?
- Does the thumbnail **complement** the title (showing proof, tension, or outcome in `0-4` words) instead of repeating the full 10-word title verbatim?
- For live events and podcasts, can a viewer immediately identify the format and topic without reading a 40-word agenda paragraph?

### Step 3: Six Binary Pass/Fail Gates

Score every gate strictly as `PASS` or `FAIL` (no partial credit):

| Gate | Pass Requirement | Common Failure Mode |
|---|---|---|
| `concept_clarity_1s` | Blind 1-second premise guess matches the real topic without the title | Abstract stock graphics, vague metaphors, generic office scenes |
| `focal_restraint` | At most 3 visual elements: 1 dominant focal subject/proof, 1 contrast anchor, 1 short hook | 7+ pill badges, multi-column agendas, 45-word event flyer paragraphs |
| `hook_word_cap` | `0-4` display words (`>= 56px` at `1280x720` or `>= 72px` at `1600x900`), `>= 4.5:1` contrast | Small `12-16px` body copy, muted gray-on-cream headlines |
| `mobile_168px_legibility` | Primary silhouette and display hook read clearly at `168x94px` and under `2.5px` blur | Thin hairline typography, busy background textures, low luminance separation |
| `safe_zone_clearance` | Bottom-right `180x64px` clear for YouTube duration badge (`14:28`); top-left `300x60px` clear for LinkedIn Live date pill; center safe for feed crops | Headline or logo clipped by timestamp or `LIVE` date pill overlay |
| `brand_composite_integrity` | Official verified logo composited programmatically (`get_brand_guidelines`); zero AI-drawn logos, emojis, neon glows, or fake macOS window dots | Diffusion-hallucinated logos, garbled baked text, decorative traffic-light dots |

### Step 4: Prescriptive Fix or Ship Verdict

- Require **6/6 gates PASS** before marking a thumbnail `READY_TO_SHIP`.
- On any `FAIL`, emit concrete removal/reflow instructions:
  - Exact words to cut (bring display text down to `0-4` words).
  - Exact elements to remove (bring visual clusters down to `<= 3`).
  - Exact safe-zone shifts (move logos top-right, clear top-left `300x60px` and bottom-right `180x64px`).
- Route failed concepts to `load_skill("thumbnail-studio")` to re-render with `design_ad_creatives` or `document_authoring_render`, then re-run this 1-second gate.

## Interactive Lab & Companion Tools

- Run the interactive blind shutter test at `https://synterai.com/thumbnail-test` (`0.5s` / `1.0s` / `2.0s` flash, `168px` sidebar scaling, squint blur, safe-zone overlays, and A/B flash battle).
- Verify brand tokens and official logo files via `get_brand_guidelines`.
- Confirm final claims and reported scores via `angstrom_verify_output` before presenting results.
- Upload approved assets via `upload_library_image` (library only) or `upload_creative` (ad platforms), keeping live changes gated on human approval.

## Output Format

```markdown
### 1-Second Thumbnail Flash Audit
- **Blind 1s Read (title hidden):** "<= 12-word guess"
- **Title Match:** PASS / FAIL (complements vs repeats title)
- **Visual Clusters:** N / 3 max
- **Display Words Legible at 168px:** N / 4 max
- **Verdict:** PASS (6/6) or FAIL (X/6)

| Gate | Status | Finding |
|---|---|---|
| `concept_clarity_1s` | PASS/FAIL | ... |
| `focal_restraint` | PASS/FAIL | ... |
| `hook_word_cap` | PASS/FAIL | ... |
| `mobile_168px_legibility` | PASS/FAIL | ... |
| `safe_zone_clearance` | PASS/FAIL | ... |
| `brand_composite_integrity` | PASS/FAIL | ... |

**Required Cuts / Reflows:** (numbered concrete edits if FAIL)
```
