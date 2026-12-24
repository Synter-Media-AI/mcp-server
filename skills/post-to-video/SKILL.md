---
name: post-to-video
description: "Convert high-performing text posts and founder insights into animated Remotion motion-graphic videos sized for X, LinkedIn, and Reels."
---

# Post to Video

Convert high-performing text posts and founder insights into animated Remotion motion-graphic videos sized for X, LinkedIn, and Reels.

## Synter MCP Tools Used

- `create_remotion_video`
- `create_creative_storyboard`
- `get_brand_guidelines`
- `draft_organic_post`

## Execution Workflow

1. Distill the source post into 3-5 punchy visual beat cards (hook, tension, proof/chart, takeaway).
2. Load brand colors and font hierarchy via `get_brand_guidelines`.
3. Generate a storyboard (`create_creative_storyboard`) and render with `create_remotion_video`.
4. Stage the video post with `draft_organic_post` for human review.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
- **1-Second Flash Gate:** Verify the opening frame and video cover with `thumbnail-flash-test` (`0-4` bold words, `168px` legibility, clear safe zones, official logo composite).
