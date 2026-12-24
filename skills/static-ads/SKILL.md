---
name: static-ads
description: "Audit brand guidelines and competitor creatives, propose 5 distinct visual ad concepts, and generate production-ready 1:1 and 4:5 static ad assets."
---

# Static Ads

Audit brand guidelines and competitor creatives, propose 5 distinct visual ad concepts, and generate production-ready 1:1 and 4:5 static ad assets.

## Synter MCP Tools Used

- `get_brand_guidelines`
- `get_public_ad_library`
- `design_ad_creatives`
- `create_ad_copy`
- `upload_creative`

## Execution Workflow

1. Load the target brand's palette, logo rules, and voice via `get_brand_guidelines` (strictly isolate customer brand tokens).
2. Inspect existing and competitor static ads with `get_public_ad_library` to avoid repetitive layouts.
3. Generate 5 distinct visual hypotheses (social proof, comparison table, metric callout, pain-point meme, product UI).
4. Produce assets via `design_ad_creatives` and pair with compliant copy (`create_ad_copy`).

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
- **1-Second Flash Gate:** Verify every static concept with `thumbnail-flash-test` (`0-4` bold words, `>= 4.5:1` contrast, `<= 14%` clutter, official logo composited programmatically).
