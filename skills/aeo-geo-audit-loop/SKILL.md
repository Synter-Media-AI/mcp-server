---
name: aeo-geo-audit-loop
description: "Audits any domain for Answer Engine Optimization (AEO/GEO), AI crawler readiness (GPTBot, ClaudeBot, PerplexityBot, Google-Extended), /llms.txt coverage, coding-agent readiness, and commercial AI search prompts via Synter MCP. Requires zero pre-connected ad accounts."
---

# AEO / GEO & AI Search Visibility Loop (Zero Pre-Account)

Run a complete Answer Engine Optimization (AEO / GEO) and coding-agent legibility audit on any URL or domain in seconds without connecting an ad account.

## Inputs & Prerequisites
1. Target domain (for example `example.com`) and optional list of 2-3 competitors.
2. Synter MCP (`https://mcp.synterai.com` via Browser OAuth). Zero ad accounts required.

## Workflow (Read-Only First)

1. **Audit AI Crawler & `/llms.txt` Readiness**
   - Call `audit_llm_crawler_readiness(domain)` to check `robots.txt` policies for `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, and `Bytespider`, plus `/llms.txt` availability.
   - Call `audit_coding_agent_readiness(domain)` to score coding-agent discoverability and generate drop-in `llms.txt` / config fixes.

2. **Generate Valid Schema.org JSON-LD**
   - Call `generate_jsonld_schema_markup(brand_name, domain, description)` to output copy-pasteable `Organization`, `SoftwareApplication`, and `FAQPage` JSON-LD `<script>` tags.

3. **Discover Commercial AI Buying Prompts**
   - Call `discover_llm_visibility_prompts(domain, competitors)` to identify high-intent prompts across Evaluation, Direct Comparison, Alternatives, Pricing/ROI, and Feature Verification.

4. **Deliver Immediate Code Fixes**
   - Output exact diffs for `robots.txt`, `/public/llms.txt`, and `<head>` JSON-LD markup.

## Safety Gate
- Strictly read-only/generative; never mutates live websites or spends ad budget without explicit user approval.
