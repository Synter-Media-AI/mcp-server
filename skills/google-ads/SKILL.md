---
name: google-ads
description: "Run GAQL readouts on live Google Ads campaigns to surface wasted search terms, negative keyword candidates, budget reallocation winners, and conversion health."
---

# Google Ads Daily Review

Run GAQL readouts on live Google Ads campaigns to surface wasted search terms, negative keyword candidates, budget reallocation winners, and conversion health.

## Synter MCP Tools Used

- `pull_google_ads_performance`
- `run_gaql_query`
- `audit_campaign_waste`
- `add_negative_keywords`
- `update_campaign_budget`
- `google_ads_manage_custom_goals`

## Execution Workflow

1. Pull complete-day campaign and search-term performance with `pull_google_ads_performance` and `run_gaql_query`.
2. Identify zero-conversion spend drains via `audit_campaign_waste` and group negative keyword candidates.
3. Present exact negative keywords and budget shifts for human approval before calling `add_negative_keywords` or `update_campaign_budget`.
4. Verify conversion tracking integrity via `get_pixel_health` and `ga4_get_conversions` before scaling bids.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
