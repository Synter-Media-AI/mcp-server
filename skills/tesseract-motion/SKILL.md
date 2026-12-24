---
name: tesseract-motion
description: "Generate crisp, deterministic HTML/Remotion motion graphics for product launches, feature tours, and paid social video hooks."
---

# Motion Graphics Studio

Generate crisp, deterministic HTML/Remotion motion graphics for product launches, feature tours, and paid social video hooks.

## Synter MCP Tools Used

- `create_remotion_video`
- `create_creative_storyboard`
- `render_approved_storyboard`
- `get_brand_guidelines`

## Execution Workflow

1. Define aspect ratio (16:9, 1:1, or 9:16), duration (15-30s), and key UI beats.
2. Anchor visual tokens to `get_brand_guidelines`.
3. Stage motion scenes with `create_creative_storyboard` and render via `create_remotion_video`.
4. Inspect rendered frames before exporting or attaching to campaigns.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
