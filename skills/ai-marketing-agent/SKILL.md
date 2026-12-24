---
name: ai-marketing-agent
description: "Configure a recurring Synter operator that monitors paid spend, flags anomalies, proposes negative keywords and creative refreshes, and posts daily Slack briefs under approval gates."
---

# AI Marketing Agent

Configure a recurring Synter operator that monitors paid spend, flags anomalies, proposes negative keywords and creative refreshes, and posts daily Slack briefs under approval gates.

## Synter MCP Tools Used

- `list_autonomous_schedules`
- `create_autonomous_schedule`
- `set_campaign_guardrail`
- `set_spend_alert`
- `send_slack_message`
- `get_paid_media_report`

## Execution Workflow

1. Audit connected ad, analytics, and CRM sources with `list_connected_accounts`.
2. Set deterministic safety bounds first using `set_campaign_guardrail` and `set_spend_alert`.
3. Configure daily or weekly read-only reporting cadences via `create_autonomous_schedule` after explicit user approval.
4. Route concise executive digests and approval-gated action proposals to Slack with `send_slack_message`.

## Safety & Approval Gates

- **Read-Only Discovery First:** Inspect live workspace connections, spend, and baseline metrics before staging changes.
- **Paused-by-Default Mutations:** Any ad campaigns, audiences, or outbound sequences created by this skill start paused or in draft mode pending human approval.
- **Verified Outputs:** Run `angstrom_verify_output` before reporting live spend, performance deltas, or entity IDs.
