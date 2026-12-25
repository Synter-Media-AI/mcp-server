---
name: pr-conversion-gate
description: "Pre-merge conversion and ad-message-match gate for pull requests touching landing pages, pricing, signup, checkout, UTMs, or analytics pixels via Synter MCP. Use before merging marketing or funnel PRs to prevent broken conversion tracking or headline mismatch with live ads; strictly read-only."
---

# PR Conversion & Message-Match Gate

Run a read-only pre-merge audit whenever a code change edits landing pages, pricing tiers, signup flows, checkout routes, or conversion tracking.

## Inputs & Prerequisites
1. List of changed files/routes in the PR (for example `/pricing`, `/signup`, checkout handlers, pixel scripts, or `llms.txt`).
2. Connected Synter MCP (`https://mcp.synterai.com`) in read-only mode.

## Workflow (Strictly Read-Only)

1. **Check Active Campaign Final URLs & Offers**
   - Call `list_campaigns` and `get_performance` across connected platforms to find live ads pointing to any route modified by the PR.
   - Verify updated page headlines, pricing copy, and CTAs still match active ad copy to protect Quality Score and conversion rate.

2. **Verify Conversion Event & UTM Continuity**
   - Call `diagnose_tracking` and `list_conversions` to confirm every conversion action and UTM parameter referenced by live campaigns remains emitted by the PR code.
   - Flag renamed event IDs, dropped query parameters (`gclid`, `fbclid`, `rdt_cid`, `utm_*`), or missing pixel triggers before merge.

3. **Report Structured PR Verdict**
   - Output `PASS`, `WARN`, or `BLOCK` citing exact live campaigns, conversion names, and routes checked from this run's tool outputs.

## Safety Gate
- Strictly read-only: never mutate ad accounts during a PR check.
