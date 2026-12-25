---
name: pixel-tag-audit
description: "Scan any public website URL for installed analytics and conversion pixels (GTM, GA4, Google Ads, Meta, LinkedIn, Reddit, TikTok, X, Microsoft UET, PostHog, Mixpanel, Segment, HubSpot, Shopify, Stripe) with zero API key and zero ad accounts via Synter MCP."
---

# Website Pixel & Analytics Tag Audit (Zero-Account)

Verify tracking pixels before launching traffic or merging frontend PRs using Synter MCP's zero-account `audit_tracking_pixels` tool.

## Workflow

1. Call `audit_tracking_pixels({ url })` to detect embedded GTM, GA4, Google Ads (`AW-`), Meta (`fbq`), LinkedIn (`lintrk`), Reddit (`rdt`), TikTok (`ttq`), X (`twq`), Microsoft UET, PostHog, Mixpanel, Segment, HubSpot, Shopify, and Stripe tags plus consent-mode signals.
2. Pair with `build_utm_plan({ base_url, campaign })` to make sure click IDs (`gclid`, `fbclid`, `rdt_cid`, `li_fat_id`, `msclkid`, `ttclid`) and lowercase UTM parameters are preserved into your CRM/analytics stack.
3. Optional step 2: connect live Google/Meta/LinkedIn/Reddit accounts on `https://mcp.synterai.com` for server-side CAPI parity checks.

## Safety
- Strictly read-only static HTML inspection; requires no API keys or ad accounts.
