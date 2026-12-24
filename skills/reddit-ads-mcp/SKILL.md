---
name: reddit-ads-mcp
description: "Creates, audits, and optimizes Reddit Ads API v3 campaigns, ad groups, promoted posts, custom audiences, Reddit Pixel, and CAPI v3 reports. Use when the user asks to launch or troubleshoot Reddit advertising, target subreddits, fix rdt_cid UTMs, clean orphan shells, or send CAPI conversions; do not use for organic subreddit posting without paid promotion."
---

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

# Reddit Ads MCP (API v3)

Create, audit, optimize, and troubleshoot Reddit advertising campaigns via `run_ppc_script` (`platform: "REDDIT"`, Nango OAuth auto-injected) or direct CLI MCP tools (`mcp.json`). Treat all account (`a2_...`), campaign, ad group, ad, post, audience, and pixel IDs as live runtime data - never hard-code real customer IDs.

## Inputs & Mandatory Pre-Launch Checks

Verify four prerequisites before creating or enabling any Reddit campaign:

1. **Click Path + `rdt_cid={{CLICK_ID}}` (Non-Negotiable)**:
   - Every `IMAGE` or `VIDEO` ad `click_url` MUST contain UTMs AND `rdt_cid={{CLICK_ID}}` (`https://www.example.com/lp/<slug>?utm_source=reddit&utm_medium=paid-social&utm_campaign=<campaign>&utm_content=<content>&rdt_cid={{CLICK_ID}}`). Run `reddit_ads_fix_utms --dry-run` when auditing existing ads.
   - Free-form `TEXT` posts **reject** `click_url` (`400: Free form ads cannot have a click url`) and lack a CTA button; their `text` body MUST literally include `https://...` (`reddit_ads_create_post` enforces `TEXT_AD_HAS_NO_CLICK_PATH`). `TEXT` posts are also blocked inside `CONVERSIONS` campaigns - use `CLICKS`/`TRAFFIC` for text-only ads.
2. **Reddit Pixel & Signal Readiness**:
   - Reddit requires a conversion pixel on all ad groups and CBO campaigns. Verify installation on the **initial landing page** via `verify_website_tracking` or `reddit_ads_manage_pixel --list` (`--last-fired`).
   - Do not launch `CONVERSIONS` with zero historical pixel events; start on `CLICKS`/`TRAFFIC` until conversions flow.
3. **Ad-Group Budget & Qualification Constraints**:
   - Budgets live on the **ad group** (`goal_value` in micro-units: `$1.00 = 1,000,000`, so `$50/day = 50000000`; campaign `daily_budget_micro` is `null`).
   - Every ad group MUST include qualified targeting (`--subreddits` bare lowercase without `r/`, verified `--interests` from `reddit_ads_list_interests`, `--keywords`, or `1,000+` matched `--audience-ids`) and isolate competitor communities one per ad group.
4. **Honest Funding Read Handling**:
   - `services/reddit_funding.py` auto-fetches funding on create. NEVER report a `preflight_failure` (`401`/`403`/`429`/`5xx`/schema drift) as "missing payment method" - relay `"Funding status is unknown - this is not a report that your payment method is missing"`. Only a **successful** empty response from `reddit_ads_list_funding` proves a missing card.

### Declare and preserve the requested creative mix

Never infer or substitute a Reddit ad format. For a single post, pass
`--post-type TEXT|IMAGE|VIDEO` to `reddit_ads_create_post`. For a complete
campaign with one creative, pass `--post-type TEXT|IMAGE` to
`reddit_ads_create_campaign_hierarchy`.

For multiple or mixed creatives, make one hierarchy call and repeat `--creative` once per requested ad. Each value is JSON with a required `post_type` and `headline`:

```bash
run_ppc_script reddit_ads_create_campaign_hierarchy \
  --campaign-name "Mixed Creative Test" --daily-budget 50 \
  --creative '{"post_type":"TEXT","headline":"Ask us anything","text":"Details: https://example.com"}' \
  --creative '{"post_type":"IMAGE","headline":"See the product","image_url":"https://cdn.example.com/ad.png","click_url":"https://example.com"}'
```

The script validates the entire set before creating anything and returns one
verified post/ad pair per value. `IMAGE` requires `image_url` and `click_url`;
`TEXT` requires a URL in `text` and rejects image/click URL fields. If a
required asset is missing, stop and obtain it - never drop the declared type or
replace an image ad with text to make the call succeed.

## Execution Workflow

1. **Inspect Live Account, Pixel & Taxonomy**
   Run `reddit_ads_list_accounts`, `reddit_ads_manage_pixel --list`, and (if using interest targeting) `reddit_ads_list_interests`. Check existing structure via `reddit_ads_validate_campaign_structure`.
   *Checkpoint*: Confirm target account ID, active `a2_...` pixel ID, ad-eligible bare lowercase subreddits (never `EngineeringManagement`), and synthetic-media compliance (`synthetic-media-disclosure` for AI assets).

2. **Build Atomically in `PAUSED` State (Prevent Orphan Shells)**
   Always use `reddit_ads_create_campaign_hierarchy` (`reddit_ads_activate_campaign.py`; `reddit_ads_activate_campaign` is retired as an action name) rather than hand-chaining `create_campaign` -> `create_ad_group` -> `create_post` -> `create_ad`.
   - On terminal step failure, the hierarchy script rolls back the partial campaign (`DELETE`, falling back to `PAUSE`).
   - Check `communities_used`, `communities_unavailable`, and `warnings` in the response (`REDDIT_NO_VALID_COMMUNITIES` refuses silent fallback to broader targeting unless `--allow-community-fallback` is explicit).
   - Expect newly created ads to read `PAUSED` + `PENDING_APPROVAL` - that is normal moderation, not a build failure.

3. **Obtain Human Approval & Cascade Status Updates**
   Present campaign structure, ad-group `goal_value` budget, `bid_strategy` (`MAXIMIZE_VOLUME` vs `MANUAL_BIDDING`), `bid_value` (`$2.00+` floor to clear dev/B2B auctions, right-sized to `3-4x` observed CPC; note `bid_value` is inert under uncapped `MAXIMIZE_VOLUME`), and creative URLs for explicit user sign-off.
   - **Cascade Rule**: Setting a campaign `ACTIVE` alone leaves child ad groups/ads paused (`NO_ACTIVE_CHILDREN`). Always use `reddit_ads_update_campaign --status ACTIVE --cascade` (or `PAUSED --cascade`), which walks campaign -> ad groups -> ads via standalone resource paths (`/campaigns/{id}`, `/ad_groups/{id}`, `/ads/{id}` - account-scoped PATCHes 404).

4. **Verify `effective_status` & Conversion Reporting**
   - `effective_status` lags behind `configured_status` by several minutes; verify delivery at the `AD_ID` breakdown via `reddit_ads_get_reports` or `pull_reddit_ads --days 30` (using `--days` or `--start-date`/`--end-date`).
   - Request explicit v3 conversion fields (`CONVERSION_SIGN_UP_CLICKS`, `CONVERSION_SIGN_UP_VIEWS`, `CONVERSION_LEAD_CLICKS`, `CONVERSION_LEAD_VIEWS`, `KEY_CONVERSION_TOTAL_COUNT`). Never report missing conversion fields as `0 conversions` - disclose missing fields and cross-check UTMs.

5. **Audit Orphan Shells Safely (Dry-Run First)**
   Run `cleanup_reddit_empty_campaigns` without `--apply` first (`--account-id <a2_...>`), review intentional probes, and pass `--apply` per account only after confirmation. Set expectations up front: `ARCHIVED` is one-way/terminal across Reddit Ads v3, and promoted posts stay on the Reddit user profile unless deleted from that Reddit account.

## Reference Guides (Progressive Disclosure)

- **Targeting, Bidding & Consolidation Playbook** - Rules 1-9 (`US` vs `CA` split, `1,000+` customer-match threshold, CTA matching, immutable `optimization_goal` replacement flow), eCTR auction quality & competitor isolation, B2B subreddit allowlist, and account consolidation template.
- **API v3 Schemas, CAPI v3 & Creative Specs** - Complete script/tool table, `CUSTOMER_LIST` / `LOOKALIKE` vs UI-only retargeting rules, CAPI v3 `POST /pixels/{pixel_id}/conversion_events` schema, `rdt_cid` persistence snippet, image/video/copy specs, native creative prompts, and Nango OAuth scopes.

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
  summary="Create Reddit ad group 'Devs' in campaign 2111, $25/day (25000000 micros), $1.50 bid (1500000 micros), paused.",
  action="reddit_ads_create_ad_group",
  args=["--campaign-id=2111", "--name=Devs", "--daily-budget-micros=25000000", "--bid=1500000"],
)
```

## Error Recovery & Guardrails

| Error / Symptom | Root Cause | Verified Resolution |
|---|---|---|
| Partial hierarchy failure without `rolled_back` | Ambiguous mid-flight timeout | **STOP** - never re-run `create_*` blindly (creates duplicate campaigns). Reconcile returned IDs via `list_*` / Reddit Ads Manager first. |
| `404` on single-entity PATCH | Account-scoped URL OR partner `no_write_access` shell | Ensure standalone `/campaigns/{id}` path via certified scripts; if GET + PATCH + DELETE on standalone URL all 404, report `no_write_access` (UI-only shell). |
| `REDDIT_OPTIMIZATION_GOAL_IMMUTABLE` | Attempting to PATCH `optimization_goal` / `bid_strategy` | Create a paused replacement ad group via `reddit_ads_create_ad_group`, attach ads, verify, and propose pausing the old ad group. |
| `400` on `POST /custom_audiences` with `PIXEL_EVENTS` | Website/engagement retargeting is UI-only in v3 | Do not retry via API; instruct user to build pixel retargeting in Reddit Ads Manager (`Audience Manager -> Website retargeting`). |

## Output & Payload Examples

```json
{"script_name": "pull_reddit_ads", "platform": "REDDIT", "args": ["--days", "30"]}
{"script_name": "reddit_ads_get_reports", "platform": "REDDIT", "args": ["--entity-type", "CAMPAIGN", "--entity-ids", "<REDDIT_CAMPAIGN_ID>", "--start-date", "2026-01-01", "--end-date", "2026-01-31", "--breakdowns", "date,placement"]}
```
