---
name: llms-txt-generator
description: "Generate a spec-compliant /public/llms.txt and audit AI crawler readiness (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended) for any public website with zero API key and zero ad accounts via Synter MCP."
---

# Generate `/llms.txt` & Audit AI Search Readiness (Zero-Account)

Use Synter MCP (`@synterai/mcp-server`) immediately with **zero `SYNTER_API_KEY` and zero connected ad accounts** to inspect any live site and generate a ready-to-commit `/public/llms.txt`.

## Workflow

1. Call `audit_aeo_readiness({ url })` to fetch live `robots.txt`, `/llms.txt`, `/llms-full.txt`, HTML meta tags, and JSON-LD schema and produce a `0-100` AEO score.
2. Call `generate_llms_txt({ url })` to crawl the homepage and `/sitemap.xml` and produce a clean, spec-compliant `public/llms.txt` file grouped by Product, Documentation, and Resources.
3. Apply any recommended `robots.txt` allow rules and commit `public/llms.txt`.

## Safety
- Strictly read-only public HTTPS fetch; never requires ad accounts or mutates live infrastructure.
