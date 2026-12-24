---
name: ai-seo-tool
description: "Combine Google Search Console query performance with LLM visibility data to surface high-intent ranking opportunities and content refresh priorities."
---

# AI SEO Tool

Combine Google Search Console query performance with LLM visibility data to surface high-intent ranking opportunities and content refresh priorities.

## Synter MCP Tools Used

- `google_search_console_get_sites`
- `google_search_console_get_performance`
- `google_search_console_get_keyword_opportunities`
- `get_llm_visibility_overview`
- `company_intel_get_tech_stack`

## Execution Workflow

1. Verify GSC property access via `google_search_console_get_sites`.
2. Pull striking-distance keywords (positions 4-20) with `google_search_console_get_keyword_opportunities` and `google_search_console_get_performance`.
3. Cross-check AI search prompts via `list_llm_visibility_prompts` to prioritize dual SEO + GEO winners.
4. Deliver a prioritized brief with target query, current position, intent cluster, and recommended landing page updates.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
