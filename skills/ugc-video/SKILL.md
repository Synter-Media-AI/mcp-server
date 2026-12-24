---
name: ugc-video
description: "Convert a founder or customer script into a tight, natural 9:16 video ad storyboard with clean captions and B-roll pacing."
---

# UGC Video

Convert a founder or customer script into a tight, natural 9:16 video ad storyboard with clean captions and B-roll pacing.

## Synter MCP Tools Used

- `create_creative_storyboard`
- `render_approved_storyboard`
- `create_social_clip`
- `get_brand_guidelines`

## Execution Workflow

1. Refine the script to natural spoken cadence (130-150 words/minute, zero AI cliches).
2. Structure visual cuts every 2-3 seconds with product UI B-roll and high-contrast captions.
3. Stage storyboard (`create_creative_storyboard`) and render only after approval (`render_approved_storyboard`).

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
- **1-Second Flash Gate:** Select or render a poster frame passing `thumbnail-flash-test` (`0-4` bold words, clear focal subject, `>= 4.5:1` contrast, safe zones clear).
