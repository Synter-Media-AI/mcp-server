---
name: outbound
description: "Launch domain-warm, signal-grounded outbound campaigns in Synter Prospector with verified leads, inbox health checks, and human-reviewed reply drafts."
---

# Cold Outbound Engine

Launch domain-warm, signal-grounded outbound campaigns in Synter Prospector with verified leads, inbox health checks, and human-reviewed reply drafts.

## Synter MCP Tools Used

- `prospector_get_inbox_health`
- `prospector_create_campaign`
- `prospector_update_campaign_sequence`
- `prospector_verify_and_push_leads`
- `prospector_verify_leads`
- `prospector_dedupe_leads`
- `prospector_get_pending_replies`
- `prospector_create_reply`

## Execution Workflow

1. Check sender domain and inbox deliverability first with `prospector_get_inbox_health`.
2. Build a short, plain-text, trigger-anchored sequence via `prospector_create_campaign` and `prospector_update_campaign_sequence`.
3. Verify and dedupe leads (`prospector_verify_leads`, `prospector_dedupe_leads`) before staging contacts.
4. Keep campaigns and replies in draft/approval mode (`prospector_get_pending_replies`) until explicitly approved.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
