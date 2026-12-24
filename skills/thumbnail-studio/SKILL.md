---
name: thumbnail-studio
description: "Design brand-exact 16:9 YouTube, livestream, and ad thumbnails that pass the 1s test."
---

# Thumbnail Studio

Design high-contrast, brand-exact thumbnails engineered to pass the blind 1-second comprehension gate (`thumbnail-flash-test`) across YouTube, LinkedIn Live, Riverside broadcasts, X, and paid social video.

## Prerequisites & Brand Isolation

1. **Load Brand Tokens First:** Call `get_brand_guidelines` to resolve verified hex colors, typography, approved claims, `protected_names`, and official logo assets before drafting.
2. **House-Brand Isolation:** Keep customer tokens strictly isolated on customer workspaces. Use Synter Ceramic Light / Risograph Editorial tokens only on Synter's own properties.
3. **Verified Claims Only:** Never invent metrics, rankings, guarantees, or customer logos. Every numeric callout on a thumbnail must exist in verified workspace facts.

## Five High-CTR Thumbnail Archetypes

Always propose **3 distinct variants** testing different hooks and compositions:

1. **Before / After Split Proof:** Left muted slate status quo (`8 AD LOGINS`) vs right clean outcome card (`43+ PLATFORMS. 1 PROMPT.`). Best for tool demos and workflow launches.
2. **Expressive Subject + 3-Word Stakes Hook:** High-contrast portrait or focal subject (`>= 50%` canvas height) paired with a `2-4` word display hook. Best for founder commentary and video essays.
3. **Single Verified Metric / Receipt:** One oversized verified delta or outcome (`-70% CPA`) paired with a `2-3` word qualifier. Zero competing secondary metrics.
4. **Broadcast Duel (1-Second Livestream & Podcast Card):** Replaces dense 45-word webinar flyers. Large host and guest portrait frames (`>= 45%` height), crisp `3-4` word topic hook, official logos top-right, and top-left `300x60px` kept completely clear for the LinkedIn Live date pill.
5. **Technical Diagram / Tension Frame:** One clean schematic focal node or tight UI proof crop highlighting a single state (`PAUSED FOR APPROVAL`).

## Multi-Surface Export Matrix

| Surface | Dimensions | Safe-Zone Reservations | Notes |
|---|---|---|---|
| YouTube Video / Tutorial | `1280x720` or `1920x1080` (`16:9`, `< 2 MB`) | Bottom-right `180x64px` clear (`14:28` timestamp) | High contrast, `0-4` words |
| LinkedIn Live & Riverside | `1600x900` (`16:9`) | Top-left `300x60px` clear (`LIVE` date pill) + bottom-right clear | Place official logo top-right |
| Feed Link Card (X / LinkedIn / Meta) | `1200x627` | `48px` outer padding, center-weighted focal point | No tiny footer disclaimers |
| Square Companion (Instagram / Feed) | `1080x1080` | `64px` outer padding | Re-compose natively; never black letterbox bars |

## Composite-Only Logo & Rendering Workflow

1. **Never ask an image generator to draw logos or display text:** If generating a supporting background or editorial plate via `create_image_asset`, request clean text-free photography or illustration only.
2. **Render Editable Layouts:** Build finished thumbnails via `design_ad_creatives` (or inspect direct artboard edits with `document_authoring_render`), compositing pixel-exact official logos programmatically.
3. **Visual Anti-Slop Rules:** Zero emojis, zero em dashes, zero repeating CSS background grids, zero neon glow halos, and zero fake macOS window traffic-light dots.
4. **Mandatory 1-Second QA Gate:** Run `load_skill("thumbnail-flash-test")` on every rendered variant. Require **6/6 gates PASS** at `168x94px` mobile sidebar scale before presenting any thumbnail as ready.
5. **Human Approval Before Publishing:** Upload approved assets via `upload_library_image` (creative library) or `upload_creative` (ad platforms). Update live YouTube thumbnails via YouTube Studio or connected YouTube metadata update tooling only after explicit operator approval. Verify claims with `angstrom_verify_output`.

## Output Format

Return for each of the 3 proposed variants:
- Archetype name and target surface dimensions
- Display hook (`0-4` words) and complementary video title
- Safe-zone confirmation (top-left `300x60px` and bottom-right `180x64px` clear)
- Official logo asset used (programmatic composite confirmed)
- `thumbnail-flash-test` verdict (`PASS 6/6` or required edits)
