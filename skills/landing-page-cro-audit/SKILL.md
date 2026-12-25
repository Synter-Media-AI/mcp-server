---
name: landing-page-cro-audit
description: "Run a live Conversion Rate Optimization (CRO) and pre-merge PR growth gate on any landing page or staging preview URL with zero API key and zero ad accounts via Synter MCP."
---

# Landing Page CRO Audit & Pre-Merge PR Growth Gate (Zero-Account)

Use Synter MCP (`audit_landing_page_cro` and `check_pr_growth_readiness`) immediately with **zero `SYNTER_API_KEY` and zero ad accounts** before shipping landing page, pricing, or checkout changes.

## Workflow

1. Call `audit_landing_page_cro({ url })` to measure live TTFB, H1 count/clarity, CTA copy, social proof cues, pricing clarity, mobile viewport, canonical, and Open Graph image coverage.
2. Call `check_pr_growth_readiness({ url })` to combine AEO, CRO, JSON-LD, and tracking pixel checks into a single `PASS / WARN / FAIL` PR scorecard.
3. Fix all reported `blockers` and top `warnings` directly in code before merging.

## Safety
- Strictly read-only public HTTPS audit with SSRF protection.
