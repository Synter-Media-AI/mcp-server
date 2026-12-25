---
name: instant-creative-loop
description: "Generates brand-grounded ad copy, headlines, hooks, landing page variants, and creative storyboards directly from a website URL or product brief via Synter MCP. Works immediately with zero pre-connected ad accounts."
---

# Instant Ad Creatives & Landing Page Loop (Zero Pre-Account)

Turn any website URL or product brief into launch-ready ad copy, creative storyboards, and conversion-focused landing page variants before connecting a single ad account.

## Inputs & Prerequisites
1. Target product URL or short product/offer brief plus target channel (Search, Social, Video/CTV).
2. Synter MCP (`https://mcp.synterai.com` via Browser OAuth). Zero ad accounts required.

## Workflow

1. **Extract Brand Guidelines & Tech Stack**
   - Call `get_brand_guidelines` and `get_tech_intel` on the product URL to capture real colors, voice, positioning, and existing analytics/pixel setup.

2. **Generate On-Brand Copy & Creative Concepts**
   - Call `create_ad_copy` across target formats (Search headlines/descriptions, LinkedIn/Meta/Reddit primary text, hooks, CTAs).
   - Call `design_ad_creatives` or `create_creative_storyboard` when the user wants visual static or video concepts grounded in their verified brand tokens.

3. **Draft Matching Landing Page Variants**
   - Call `create_landing_page` or `create_landing_page_variants` so landing page headlines match the exact creative hooks for high conversion rate.

4. **Optional Step 2: Launch When Ready**
   - Only after the user approves creatives and landing copy, offer to connect Google, Meta, LinkedIn, or Reddit Ads in 1 click to stage a paused campaign.

## Safety Gate
- Never publish live landing pages or spend ad budget without explicit user approval.
