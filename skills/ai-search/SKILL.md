---
name: ai-search
description: "Measure brand citations across ChatGPT, Perplexity, Gemini, and Claude, audit crawler readiness, discover prompt gaps, and ship schema and citation listicle plays."
---

# AI Search Visibility

Measure brand citations across ChatGPT, Perplexity, Gemini, and Claude, audit crawler readiness, discover prompt gaps, and ship schema and citation listicle plays.

## Synter MCP Tools Used

- `get_llm_visibility_overview`
- `list_llm_visibility_prompts`
- `list_llm_visibility_sightings`
- `list_llm_visibility_opportunities`
- `audit_llm_crawler_readiness`
- `run_llm_visibility_scan`
- `generate_jsonld_schema_markup`

## Execution Workflow

1. Inspect baseline AI answer share with `get_llm_visibility_overview` and `list_llm_visibility_prompts`.
2. Run `audit_llm_crawler_readiness` and `audit_coding_agent_readiness` to verify `robots.txt`, `llms.txt`, and structured markup.
3. Surface unowned buyer prompts via `list_llm_visibility_opportunities` and `find_llm_citation_listicles`.
4. Generate `generate_jsonld_schema_markup` and an execution roadmap via `recommend_llm_visibility_strategy`.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
