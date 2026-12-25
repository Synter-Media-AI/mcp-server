---
name: ship-to-ads-loop
description: "Turns a newly built or deployed landing page, pricing page, or product launch into a conversion-verified paid acquisition campaign using Synter MCP. Use right after deploying a web app or landing page to audit tracking pixels, llms.txt discoverability, and ad message match, then stage a paused dry-run launch plan; do not launch live spend without explicit approval."
---

# Ship-to-Ads Workflow Loop

Insert paid acquisition and tracking verification directly after shipping a product, feature, or landing page.

## Inputs & Prerequisites
1. Target live URL (landing page, pricing page, or signup route) and primary conversion goal (signup, demo, checkout).
2. Connected Synter MCP (`https://mcp.synterai.com` via OAuth or `SYNTER_API_KEY`).

## Workflow (Read-Only & Dry-Run First)

1. **Audit Page Readiness & Tracking Coverage**
   - Call `benchmark_landing_page` on the shipped URL to check conversion structure, offer clarity, and message match.
   - Call `diagnose_tracking` and `get_pixel_health` across connected accounts to confirm active pixels, CAPI hooks, and UTM preservation before buying traffic.
   - Call `audit_llm_crawler_readiness` to verify `/llms.txt` and structured schema markup for AI search citations.

2. **Benchmark Competitor Hooks & Angles**
   - Call `get_public_ad_library` for top category competitors to identify active creative hooks and positioning gaps.

3. **Stage a Paused Launch Preview (`dry_run: true`)**
   - Call `create_campaign_plan` or `create_campaign_for_audience` with `dry_run: true` and `status: "PAUSED"` across recommended channels (Google Search, Meta, LinkedIn, Reddit).
   - Present exact projected daily budget, targeting, ad copy, and tracking verification status to the user.

## Safety Gate
- Never enable a live campaign or spend budget without explicit user approval of the dry-run preview.
