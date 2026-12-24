---
name: creative-qa-publish
description: "Stage-2 Rubric v1 QA, compliance, and ad upload on Canvas."
---

# Creative QA & Publish

Canonical Stage-2 QA and platform publishing gate for all static, carousel, HyperFrames motion/video, audio, and landing page creatives produced on **Synter Creative Canvas**.

## Mandatory Gates (Fail-Closed)

1. **Unified Rubric v1 Multimodal QA (`ad_design_qa.py`):**
   - Static PNGs: `evaluate_asset`
   - Motion/Video contact sheets & HTML captures: `evaluate_motion_contact_sheet` (runs inside `render_approved_storyboard`; internal, not a callable MCP tool)
   - Pass bar: all 9 criteria scored, `mean >= 4.5`, `min >= 4.0`, zero hard failures (`claim failure`, `legibility failure`, `broken product/brand name`, `text_ui_collision`, `house_brand_leak`, `sterile_empty_bookend`).
   - Deprecated math-only checks (`cinema_critic.py` grayscale std-dev / centroid drift) NEVER grant visual approval.
2. **Compliance & Disclosure:** Enforce `ad-policy-compliance` and `synthetic-media-disclosure` (C2PA / platform disclosure flags for any AI-generated likeness, voice, or video plate).
3. **Human Approval Before Publish/Spend:** Never call `upload_creative`, `publish_landing_page`, or attach assets to live ad campaigns until the rendered output has explicit human approval on Synter Canvas.
4. **Upload & Readback Proof:** Upload via `upload_creative` using public HTTPS asset URLs and verify with `get_ad_readback` + `angstrom_verify_output`.
5. **1-Second Flash Comprehension Gate (`thumbnail-flash-test`):** Every video poster, YouTube thumbnail, LinkedIn Live banner, and static ad must pass blind 1-second comprehension (`0-4` bold words, `>= 4.5:1` contrast, `<= 14%` clutter, YouTube bottom-right `180x64` and LinkedIn top-left `300x60` safe zones clear, and programmatic official logo composite - never AI-drawn logos).
