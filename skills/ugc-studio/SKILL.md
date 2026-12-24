---
name: ugc-studio
description: "Test 3-5 spoken hooks across identical body proof points to find winning thumb-stop rates without blowing production budgets."
---

# UGC Studio

Test 3-5 spoken hooks across identical body proof points to find winning thumb-stop rates without blowing production budgets.

## Synter MCP Tools Used

- `create_ad_copy`
- `create_creative_storyboard`
- `render_approved_storyboard`
- `test_creatives`
- `get_brand_guidelines`

## Execution Workflow

1. Write 4 distinct 3-second opening hooks paired with 1 proven problem-solution-CTA body.
2. Verify ad policy compliance (no fabricated testimonials or unverified medical/income claims).
3. Stage storyboard variants via `create_creative_storyboard` and render approved cuts.
4. Launch A/B creative tests paused by default and track 3-second hold and CPA via `test_creatives`.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
