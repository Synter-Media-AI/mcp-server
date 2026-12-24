---
name: seo
description: "Turn Search Console keyword opportunities and LLM citation gaps into structured, fact-checked SEO articles and JSON-LD schema ready to publish."
---

# SEO Content Engine

Turn Search Console keyword opportunities and LLM citation gaps into structured, fact-checked SEO articles and JSON-LD schema ready to publish.

## Synter MCP Tools Used

- `google_search_console_get_keyword_opportunities`
- `google_search_console_get_performance`
- `generate_jsonld_schema_markup`
- `document_authoring_apply`
- `get_llm_visibility_overview`

## Execution Workflow

1. Pull high-intent low-difficulty gaps from `google_search_console_get_keyword_opportunities`.
2. Map search intent, H2/H3 outline, internal links, and FAQ schema (`generate_jsonld_schema_markup`).
3. Draft clean, non-fluffy technical or comparison copy using `document_authoring_apply`.
4. Include verification against existing site rankings before publishing or updating.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
