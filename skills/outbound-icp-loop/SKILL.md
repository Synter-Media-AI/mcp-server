---
name: outbound-icp-loop
description: "Researches target company profiles, tech stacks, hiring signals, and ICP accounts via Synter MCP and drafts personalized plain-text outbound emails. Requires zero pre-connected ad accounts; never sends live emails without explicit user approval."
---

# ICP Intelligence & Outbound Email Loop (Zero Pre-Account)

Turn any target company domain or ICP criteria into enriched account intelligence, buying signals, and personalized cold outbound drafts with zero pre-connected ad accounts.

## Inputs & Prerequisites
1. Target company domains (for example `["acme.com"]`) or ICP description (industry, team size, tech stack, hiring signals).
2. Synter MCP (`https://mcp.synterai.com` via Browser OAuth). Zero ad accounts required.

## Workflow (Read-Only Research First)

1. **Enrich Company Profiles & Buying Signals**
   - Call `company_intel_get_profile(domains)` for firmographics, headcount, and hiring rollups.
   - Call `company_intel_get_tech_stack` and `company_intel_get_hiring_signals` / `company_intel_get_signals` to pinpoint timely triggers (new hires, tool migrations, launches).

2. **Discover & Enrich Decision Makers**
   - Call `growth_discover` / `growth_enrich` / `enrich_contacts` to assemble qualified ICP prospects without manual list scraping.

3. **Draft High-Signal Plain-Text Outbound**
   - Write concise, direct, plain-text emails tied to the verified company signal with one clear CTA.
   - Present every draft to the user for review before any send or sequence enrollment.

## Safety Gate
- Never send outbound emails or enroll leads in live sequences without explicit user approval of exact copy and recipients.
