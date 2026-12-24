---
name: canvas-motion-hyperframes
description: "Render deterministic HTML/GSAP motion ads on Canvas."
---

# Canvas Motion (HyperFrames-First)

Canonical skill for all agent-authored motion graphics, launch films, explainers, and product videos inside **Synter Creative Canvas**.

## Engine Boundaries

- **Default Motion Engine (`HyperFrames`):** Author scenes in deterministic HTML/CSS/SVG + GSAP (`window.__timelines`), guided by the upstream `hyperframes`, `hyperframes-creative`, `hyperframes-animation`, and `motion-frames` skills.
- **Real Product First:** Capture real UI/websites with `npx hyperframes capture <url> --json` or Playwright. Never hand-draw synthetic UI wireframes in Python Pillow (`PIL.ImageDraw`).
- **FFmpeg (`video-engine`):** Strictly limited to media post-processing (clip trimming, aspect-ratio muxing, Whisper auto-captions, audio ducking, loudness check). Never use Pillow overlays for design.
- **Streaming TV & Multi-Shot Live-Action Commercials (`streaming-tv-video-ads`):** For CTV, StackAdapt (`CTV`, `In-Stream`, `Out-Stream`, `DOOH`), Vibe.co, YouTube, and TikTok commercials combining live-action cinema with HyperFrames kinetic packaging, follow **`streaming-tv-video-ads`** as the primary director/QA pipeline.
- **Veo / Gemini Omni / fal / HeyGen (`video-ads-mcp`):** Strictly limited to raw B-roll or talking-head plates composed inside HyperFrames scenes (subject to `synthetic-media-disclosure`).
- **Remotion (`apps/video`):** Maintenance/migration mode only for legacy parameterized templates; do not author new bespoke films in `BrandManifestoFilm.tsx`.

## Two-Stage Execution Loop

1. **Stage 1 (Required):** Complete `creative-storyboard-canvas` (`create_creative_storyboard`) and obtain explicit human approval on Synter Canvas before rendering final MP4s.
2. **Stage 2 (Deterministic Validation & Render):** Call `render_approved_storyboard` (or run `npx hyperframes check --json` -> `npx hyperframes render` -> `npx hyperframes snapshot --review`).
3. **Rubric v1 Multimodal Keyframe QA:** The contact sheet is scored server-side by `render_approved_storyboard` (Rubric v1, `ad_design_qa.evaluate_motion_contact_sheet`; an internal function, not a callable MCP tool). Hard-fails immediately on `text_ui_collision`, `house_brand_leak`, `sterile_empty_bookend`, or mean `< 4.5`. Never rely on legacy `cinema_critic.py` grayscale variance heuristics for visual approval.

## Handoff

Deliver approved MP4 + contact sheet onto Synter Canvas and route publishing through `creative-qa-publish`.
