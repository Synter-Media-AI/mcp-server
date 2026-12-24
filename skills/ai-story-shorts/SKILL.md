---
name: ai-story-shorts
description: "Transform true customer stories, founder lessons, and campaign turnarounds into 9:16 storyboarded video shorts using Synter Creative Storyboard and Remotion."
---

# AI Story Shorts

Transform true customer stories, founder lessons, and campaign turnarounds into 9:16 storyboarded video shorts using Synter Creative Storyboard and Remotion.

## Synter MCP Tools Used

- `create_creative_storyboard`
- `render_approved_storyboard`
- `create_social_clip`
- `create_remotion_video`
- `get_brand_guidelines`

## Execution Workflow

1. Extract a sharp 3-act narrative hook (tension, turning point, proof) from the user's story or case study.
2. Load brand colors and typography via `get_brand_guidelines`.
3. Build a shot-by-shot 9:16 storyboard with `create_creative_storyboard` and wait for visual approval.
4. Render the approved video via `render_approved_storyboard` or `create_remotion_video`.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
- **1-Second Flash Gate:** Pair every vertical short with a cover frame passing `thumbnail-flash-test` (`0-4` bold words, unmistakable focal subject, `>= 4.5:1` contrast, official logo composite).
