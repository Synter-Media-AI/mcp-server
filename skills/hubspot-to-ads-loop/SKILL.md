---
name: hubspot-to-ads-loop
description: "Connects HubSpot CRM contacts, companies, and deals to cross-platform ad optimization via Synter MCP. Use when analyzing HubSpot pipeline, eliminating wasted retargeting spend on Closed-Won customers, or building lookalike and ABM audiences across Google, Meta, and LinkedIn Ads; do not mutate live audiences without user approval."
---

# HubSpot CRM-to-Ads Workflow Loop

Close the loop between HubSpot CRM pipeline and paid media execution across Google Ads, Meta Ads, LinkedIn Ads, and Reddit Ads.

## Inputs & Prerequisites
1. HubSpot connected in Synter (install via the HubSpot App Marketplace or `/settings/credentials`) plus at least one connected ad account.
2. Target date window (default last 30 days) and lifecycle stage definition (MQL, SQL, Closed-Won).

## Workflow (Read-Only First)

1. **Pull CRM Pipeline & UTM Health**
   - Call `hubspot_get_deals`, `hubspot_get_contacts`, and `hubspot_get_companies` to inspect recent conversions, lifecycle stages, and UTM attribution coverage.
   - Flag missing UTM properties on HubSpot contacts/deals before attributing channel ROI (`hubspot_create_utm_properties` only after approval).

2. **Reconcile Ad Spend Against Real Pipeline**
   - Call `get_paid_media_report` and `get_performance` for the same window across connected ad channels.
   - Compute real Cost per MQL, Cost per SQL, and pipeline-to-spend ratio by channel and campaign.

3. **Build Customer Exclusion & Lookalike Plans**
   - Identify active Closed-Won accounts still being retargeted.
   - Stage a dry-run audience sync plan (`build_abm_audience` / `build_lookalike_audience` / `sync_audience`) to exclude existing customers and seed lookalikes from top-converting cohorts.

## Safety Gate
- All read queries and audience size estimates run read-only first; require explicit user approval before syncing audiences or modifying campaign targeting.
