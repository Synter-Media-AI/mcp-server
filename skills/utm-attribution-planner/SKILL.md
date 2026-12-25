---
name: utm-attribution-planner
description: "Build normalized lowercase UTM tracking URLs across paid and outbound channels plus click-ID preservation checklists and plain-text cold outbound drafts with zero API key and zero ad accounts via Synter MCP."
---

# UTM Attribution Planner & Cold Outbound Drafter (Zero-Account)

Use Synter MCP's zero-account `build_utm_plan` and `draft_cold_outbound` tools with **zero `SYNTER_API_KEY` and zero connected ad accounts**.

## Workflow

1. Call `build_utm_plan({ base_url, campaign, channels })` to generate normalized lowercase `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term` links while preserving existing query parameters and listing required click IDs (`gclid`, `fbclid`, `rdt_cid`, `li_fat_id`, `msclkid`, `ttclid`).
2. For outbound outreach, call `draft_cold_outbound({ target_url, your_product, your_value_prop, recipient_role })` to inspect the prospect's real website and produce a 3-touch, plain-text, link-free, deliverability-safe sequence for human review.

## Safety
- Strictly read-only / draft-only; never sends emails or mutates live campaigns.
