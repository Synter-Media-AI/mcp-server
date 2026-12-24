---
name: enrich-linkedin-engagers
description: "Turn LinkedIn post engagement and company interactions into ICP-scored, enriched buyer records ready for Prospector outreach or LinkedIn ABM retargeting."
---

# LinkedIn Engagers

Turn LinkedIn post engagement and company interactions into ICP-scored, enriched buyer records ready for Prospector outreach or LinkedIn ABM retargeting.

## Synter MCP Tools Used

- `pull_linkedin_company_engagement`
- `company_intel_search_people`
- `enrich_contacts`
- `synter_signal_entity_resolve`
- `stage_audience_artifact`

## Execution Workflow

1. Pull company engagement signals with `pull_linkedin_company_engagement` or inspect supplied engager lists.
2. Filter profiles against ICP titles and target company criteria using `company_intel_get_profile`.
3. Preview enrichment cost and obtain explicit approval before calling `enrich_contacts` or `synter_signal_entity_resolve`.
4. Stage qualified records into a reusable audience artifact (`stage_audience_artifact`) or Prospector campaign.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
