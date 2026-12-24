---
name: enrichment-tables
description: "Take a list of company domains or lead identifiers, resolve entities, append firmographics, tech stack, and verified work emails, and check cost before billing."
---

# Enrichment Tables

Take a list of company domains or lead identifiers, resolve entities, append firmographics, tech stack, and verified work emails, and check cost before billing.

## Synter MCP Tools Used

- `synter_audience_schema`
- `synter_audience_query`
- `synter_signal_entity_resolve`
- `enrich_contacts`
- `company_intel_get_profile`
- `company_intel_get_tech_stack`

## Execution Workflow

1. Inspect the input list (domains, emails, or LinkedIn URLs; max 1,000 identifiers per batch).
2. Preview schema columns via `synter_audience_schema` and estimate row counts with `synter_audience_query(operation="count")`.
3. Display exact USD cost estimate and wait for explicit approval before calling `enrich_contacts` or `synter_signal_entity_resolve`.
4. Append firmographics (`company_intel_get_profile`), tech stack (`company_intel_get_tech_stack`), and export clean verified rows.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
