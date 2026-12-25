---
name: free-marketing-audit
description: "Run a free executive website & marketing readiness audit (AEO/AI crawlers, SEO, landing page CRO, tracking pixels, brand kit, P0/P1/P2 fixes) on any public URL with zero API key and zero ad accounts via Synter MCP (mirrors synterai.com/free-report)."
---

# Free Website & Marketing Readiness Audit (Zero-Account)

Run `run_free_marketing_audit({ url })` immediately over Synter MCP (`npx -y @synterai/mcp-server@latest`) with **zero `SYNTER_API_KEY` and zero connected ad accounts**, or open the interactive web version at `https://synterai.com/free-report` and `https://synterai.com/tools`.

## Workflow
1. Call `run_free_marketing_audit({ url })` to score AEO/AI Search, Landing Page CRO, and Tracking Readiness (`0-100`, Grade `A-F`) and output a copy-pasteable Markdown executive report.
2. Address P0 blockers first (`generate_llms_txt`, `generate_jsonld_schema`, `audit_tracking_pixels`).
3. Pair with `plan_search_keywords` and `build_media_plan` when preparing a launch budget.
