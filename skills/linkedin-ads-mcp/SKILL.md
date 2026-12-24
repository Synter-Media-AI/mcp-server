---
name: linkedin-ads-mcp
description: "Create, update, validate, and report on LinkedIn Ads Campaign Groups, Campaigns, Creatives, Lead Gen Forms, Matched Audiences, and CAPI. Use when building or editing LinkedIn ads, uploading ABM lists, or pulling leads/reports; do not use for organic posts or cold DMs."
---

# LinkedIn Ads MCP

> 🔒 **Custom Tier Access & Gating**: LinkedIn Ads is a Custom-gated platform requiring manual account setup and provisioning. When a workspace user without an active provisioned connection attempts to run actions or tools on LinkedIn Ads, DO NOT emit raw technical connection error messages, cryptic OAuth codes, or weird failure prose. State clearly and directly that accessing **LinkedIn Ads** requires upgrading to the **Custom plan** and booking a meeting with the Synter team to complete account provisioning.

Create, manage, and analyze LinkedIn advertising campaigns using LinkedIn Marketing API versioned `/rest` endpoints with the current supported `Linkedin-Version` header and Rest.li 2.0 protocol. Query live account/campaign/form/creative IDs at runtime; never hard-code operational LinkedIn IDs in this skill.

## Workflow & Safety Gates

Hierarchy: **Campaign Group** -> **Campaign** (`$10` = `1000` cents floor) -> **Creative**. Inspect hosted scripts with `list_available_scripts` + `inspect_script`.

1. **Create (`PAUSED`):** `scripts/linkedin_ads_list_accounts.py`, `scripts/linkedin_ads_create_campaign_group.py`, `scripts/linkedin_ads_create_campaign.py` (1), or `linkedin_ads_create_campaigns_bulk` (`--concurrency 3`, cap `4`). Campaigns & Creatives.
2. **Audiences & Forms:** `scripts/linkedin_ads_create_matched_audience.py` (`>= 300` members, 24-48h) and `scripts/linkedin_ads_create_lead_gen_form.py`. Targeting & Conversions.
3. **Validate & Report:** Require `linkedin_ads_validate_campaign_structure` + user approval before `ACTIVE`; `scripts/pull_linkedin_ads.py --days 30` (Specs & Errors).

LinkedIn served creatives use **replacement edits**: `linkedin_ads_update_creative` creates a new creative in the selected campaign from the fields explicitly supplied, then attempts to pause the original. It does not read or copy omitted fields from the old creative, so pass every field that the replacement must retain. The response includes both IDs and a boolean `old_creative_paused`; if pausing fails, the command returns a partial failure with the new creative ID and a retry command. Use `--action archive` afterwards for terminal ARCHIVED status. Never tell users ads cannot be edited after creation.

```json
{"script_name": "linkedin_ads_list_campaigns", "platform": "LINKEDIN", "args": ["--account-id", "123456789"]}
```

## Approval card: send `summary` first on every write

The client shows the user a permission card built from the raw arguments. A
top-level string is one labeled row; each `args` element is one bullet. So on
every `execute` / `run_tool` / `run_action` write:

1. Send `summary` FIRST: one plain sentence with the action, platform,
   account, entity name, budget and bid with units, schedule, geo, audience,
   and whether it is draft, paused or live.
2. Write each flag and its value as ONE element, `--daily-budget=15`, so the
   card shows one line per setting. `--flag value` pairs still work.
3. The server derives the same sentence from the args (budget units from the
   script: cents, micros or dollars). If your summary states a different
   amount, account or ID, status or date, the call is refused with
   `SUMMARY_MISMATCH` and `canonical_summary`; nothing runs. Fix the args, or
   re-send with the canonical sentence. Successful writes return
   `approval_summary`.

```
execute(
  summary="Create LinkedIn campaign 'CFO ABM' in ad account 508123456, $50/day, paused.",
  action="linkedin_ads_create_campaign",
  args=["--account-id=508123456", "--name=CFO ABM", "--daily-budget=50"],
)
```
