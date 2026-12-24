---
name: analytics-dashboard
description: "Unify ad spend from 43+ platforms with GA4, PostHog, Mixpanel, and CRM pipeline revenue into verified multi-channel reporting with zero fabricated metrics."
---

# Analytics Dashboard

Unify ad spend from 43+ platforms with GA4, PostHog, Mixpanel, and CRM pipeline revenue into verified multi-channel reporting with zero fabricated metrics.

## Synter MCP Tools Used

- `get_paid_media_report`
- `get_spend_reconciliation`
- `ga4_get_report`
- `posthog_get_trends`
- `get_crm_deals`
- `get_attribution`

## Execution Workflow

1. Confirm connected ad, product analytics, and CRM accounts via `list_connected_accounts`.
2. Pull complete-day ad spend and conversions via `get_paid_media_report` and `get_spend_reconciliation`.
3. Join product and conversion telemetry from `ga4_get_report`, `posthog_get_trends`, or `get_crm_deals`.
4. Present verified metrics with explicit date windows, currency, and unavailable/unconnected source flags (never fabricate zeros).

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
