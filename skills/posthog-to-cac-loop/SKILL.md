---
name: posthog-to-cac-loop
description: "Reconciles PostHog product analytics, GA4 conversions, and billing events against cross-channel ad spend via Synter MCP to diagnose CAC spikes, zero-conversion spend, and funnel leaks. Use when investigating signup or checkout drop-offs alongside paid traffic; do not modify live bids or pause campaigns without user approval."
---

# PostHog & Analytics-to-CAC Workflow Loop

Connect product funnel drop-offs directly back to ad channel efficiency so wasted clicks are caught before budget burns.

## Inputs & Prerequisites
1. Connected analytics source (PostHog via `posthog_get_projects` / `posthog_get_trends` or GA4 via `ga4_get_report`) and connected ad accounts.
2. Target date window (default last 30 days) and activation/purchase event names.

## Workflow (Read-Only First)

1. **Pull Funnel & Activation Conversion Counts**
   - Verify exact event definitions (`posthog_get_event_definitions` or `ga4_get_conversions`) before querying trends.
   - Pull stage-by-stage counts (landing -> signup -> activation -> checkout) broken down by `utm_source` / `utm_campaign`.

2. **Cross-Reference Against Multi-Platform Ad Spend**
   - Call `get_performance`, `get_daily_spend`, and `audit_campaign_waste` across connected ad platforms for the same window.
   - Compare platform-reported conversions against PostHog/GA4 actuals to spot over-attribution, broken CAPI hooks, or zero-activation spend.

3. **Propose Bounded Remediation (`dry_run: true`)**
   - Rank wasted search terms, zero-conversion ad sets, and tracking drops by dollar impact.
   - Preview negative keyword additions (`add_negative_keywords`), budget trims (`update_campaign_budget`), or pauses (`pause_campaign`) using `dry_run: true` before asking to execute.

## Safety Gate
- Verify reported counts against same-run tool outputs (`verify_angstrom_claim` / `angstrom_verify_output`); never mutate campaigns without explicit user approval.
