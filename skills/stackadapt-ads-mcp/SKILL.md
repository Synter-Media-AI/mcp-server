---
name: stackadapt-ads-mcp
description: "Manage StackAdapt programmatic campaigns, pixels, ABM audiences, and reports."
---

# StackAdapt Ads MCP

> **Custom Tier Access & Gating:** StackAdapt is a Custom-gated platform requiring manual provisioning. When a workspace lacks an active StackAdapt connection, never emit raw API/auth errors; state clearly that accessing **StackAdapt** requires upgrading to the **Custom plan** and booking a meeting with the Synter team to complete account provisioning.

Operate StackAdapt programmatic campaigns (`display`, `native`, `video`, `CTV`, `audio`, `DOOH`, `rich media`) over `https://api.stackadapt.com/graphql`. Synter injects `STACKADAPT_API_KEY` and `STACKADAPT_ADVERTISER_ID` automatically for `platform: "STACKADAPT"`.

```mermaid
flowchart LR
    A["Advertiser"] --> CG["Campaign Group<br/>(budget container)"]
    CG --> C["Campaign<br/>(channel line item)"]
    C --> AD["Ad<br/>(creative / banner)"]
```

## Prerequisites & Two Critical Namespace Rules

### 1. Two ID Namespaces - Never Cross Them
| ID Type | Shape | Source | Used By |
|---|---|---|---|
| **Synter connection ID** | `stackadapt-<userId>` | `list_connections` / IDE picker | `switch_account` |
| **StackAdapt advertiser ID** | Numeric (e.g. `136781`) | `get_stackadapt_advertisers` | `--advertiser-id`, `switch_stackadapt_advertiser` |

Omit `--advertiser-id` on scripts when using the connection's mapped advertiser; never pass `stackadapt-...` as `--advertiser-id` or a numeric advertiser ID to `switch_account`.

### 2. Two Audience Namespaces - Always Read Both
Reading only `get_stackadapt_profile_lists` misses first-party and partner segments (e.g., advertiser `137202` has 0 profile lists and 13 active `Anteriad_*` custom segments). Always run `stackadapt_list_audiences`:
- `--kind all` (default) reads **Profile lists** (Data Hub email/CRM, advertiser-scoped) + **Custom segments** (top-level `customSegments` - B2B, domain ABM, Lotame/3P, rule-built; used by `build_stackadapt_campaign.audience.custom_segment_ids`).
- Supports `--kind custom_segments`, `--search <substr>`, `--audience-id <id>`, `--types B2B` (or `USER_UPLOADED`, `THIRD_PARTY`, etc.), `--include-public`, and pagination (`--first` × `--max-pages`, reporting bounded gaps in `counts`/`warnings`).

## Supported Scripts & Native Tools

| Workflow | Registered Backend Scripts | Native Campaign IDE Tools |
|---|---|---|
| **Discovery (read)** | `stackadapt_list_advertisers`, `stackadapt_list_campaigns`, `stackadapt_list_ads`, `stackadapt_list_audiences`, `stackadapt_list_inventory` | `get_stackadapt_advertisers`, `get_stackadapt_campaigns`, `get_stackadapt_profile_lists`, `search_stackadapt_audiences`, `search_stackadapt_campaigns_by_account` |
| **Reporting (read)** | `stackadapt_pull_metrics` (`--days` or `--from`/`--to`, `--granularity`), `stackadapt_pull_abm_report` (`B2B_DOMAIN` delivery) | `pull_stackadapt_ads_performance`, `pull_stackadapt_abm_report` |
| **Campaign & Ad (write)** | `stackadapt_pause_campaign`, `stackadapt_update_campaign_budget`, `stackadapt_update_campaign_group`, `stackadapt_rename_campaign`, `stackadapt_update_ad` | `create_stackadapt_campaign_group`, `update_stackadapt_campaign_group`, `rename_stackadapt_campaign_group`, `build_stackadapt_campaign` (preferred over legacy `create_stackadapt_campaign`), `rename_stackadapt_campaign`, `create_stackadapt_creative`, `create_stackadapt_ads`, `create_stackadapt_ad`, `rename_stackadapt_ad`, `update_stackadapt_ad_click_url`, `set_stackadapt_campaign_state`, `enable_campaign` |
| **Pixels & Audiences (write)** | `stackadapt_create_pixel`, `stackadapt_update_pixel`, `stackadapt_create_audience` (`--emails` or `--company-domains`), `stackadapt_upload_audience` | `create_stackadapt_pixel`, `attach_stackadapt_campaign_pixel`, `remove_stackadapt_campaign_pixel`, `create_stackadapt_abm_audience` |

*(There is no `stackadapt_create_campaign` backend script - use `build_stackadapt_campaign`.)*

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
  summary="Create StackAdapt display campaign 'Q1 Retargeting Display' for advertiser 152350, $15/day, $5 CPM, Dec 4 to Dec 31, geo 2840 and 3001, audience 2800350, draft.",
  action="build_stackadapt_campaign",
  args=["--name=Q1 Retargeting Display", "--channel-type=display", "--advertiser-id=152350", "--daily-budget=15", "--bid-amount=5", "--bid-type=CPM", "--start-time=2026-12-04T09:00:00-05:00", "--end-time=2026-12-31T23:59:00-05:00", "--geo-id=2840", "--geo-id=3001", "--audience-id=2800350", "--is-draft=true"],
)
```

## Mandatory Launch SOP: Structure BEFORE Creative

Never generate images or videos before campaign write access and structure are verified (`generate_ad_images` with `platform: "STACKADAPT"` is runtime-blocked with `STRUCTURE_BEFORE_CREATIVE_REQUIRED` until `build_stackadapt_campaign` succeeds, unless `creative_only: true` is explicitly requested for mockups with no launch).

1. **Phase 0 - Access Preflight (Free):**
   - Run `switch_account` if `ACCOUNT_SELECTION_REQUIRED`, then confirm mapped advertiser via `get_stackadapt_advertisers`. (Read success does NOT prove write permission.)
2. **Phase 1 - Targeting Discovery & Campaign Structure (Write Test):**
   - Discover supply with `stackadapt_list_inventory` (`inventory_package_ids`, `supply_source_ids`) and existing segments via `stackadapt_list_audiences --kind custom_segments`. For domain ABM, mint the segment first via `stackadapt_create_audience --company-domains` or `create_stackadapt_abm_audience`.
   - Run `angstrom_build_review` to verify mandatory B2B seniority locks, `negative_domains`, and regional `negative_location_ids` (see references/api-quirks-and-icp-hygiene.md).
   - For multi-campaign launches, call `create_stackadapt_campaign_group` once and pass `campaign_group_id` to children; for single-campaign launches, omit `campaign_group_id` (auto-created).
   - After user plan approval, call `build_stackadapt_campaign` once with `dry_run: false` and tomorrow/future `start_date` - always DRAFT. `go_live: true` is rejected; activation requires explicit approval via `enable_campaign`.
   - Read back via `stackadapt_list_campaigns` and surface `https://app.stackadapt.com/campaigns/{id}`.
3. **Phase 1b - Track-First Conversion Preflight (Anti-Screenshot Rule):**
   - **Never ask for UI screenshots** and never claim a pixel is firing from the create response alone (StackAdapt's API has no `list_pixels` read query; verify in UI Platform Settings + live `tags.srv.stackadapt.com`).
   - **Path A (Standalone / Recommended):** Call `stackadapt_create_pixel` (`--url-contains` for page views or `--event-key` for in-page actions, optional `--post-time`, omit `--revenue-type` unless fixed `STATIC` `--static-revenue` or `DYNAMIC` `--passback revenue VALUE`) without `--campaign-id`, deliver the snippet for staging QA, then bind via `build_stackadapt_campaign.audience.conversion_pixel_ids` or `attach_stackadapt_campaign_pixel` (use `secondary_conversion_pixel_ids` / `--as-secondary` for observation-only; `retargeting_pixel_ids` builds audiences, not conversion tracking).
   - **Path B (Integrated):** Pass `--campaign-id` during `stackadapt_create_pixel`. Use `stackadapt_update_pixel` to edit firing rules in place (cannot switch to `DYNAMIC` revenue).
4. **Phase 2 - Audience Upload:**
   - First-party email lists use `stackadapt_create_audience` + `stackadapt_upload_audience` (batched 1,000). Never substitute `build_signal_audience` (Meta/LinkedIn only) when the user asked for StackAdapt.
5. **Phase 3 - Creative & Ad Batch:**
   - For **StackAdapt Video, CTV, In-Stream, Out-Stream, and DOOH** creative production, load **`streaming-tv-video-ads`** first (enforces Step-0 workspace brand pull, film dramaturgy, Separate-Plate UI rules, `-24 LUFS` CTV / `-14 LUFS` Web / silent DOOH mastering via `master_multi_format.py`, and executable anti-slop validation via `ctv_qa_gate.py`).
   - Check `get_platform_creative_specs(STACKADAPT)` and brand assets first. Pass exact `width`/`height` to `create_stackadapt_creative` (Display: `300×250` default, `728×90`, `160×600`, `300×600`, `970×250`, etc. - never `1200×628`; Native: `1200×627`, `600×600`, `800×600`).
   - Attach ads in one idempotent `create_stackadapt_ads` batch (`name`, `creative_id`, `preview_asset_url`) or `create_stackadapt_ad` for a single ad. Preserve explicit ad names and destination URLs verbatim (use `rename_stackadapt_ad` / `update_stackadapt_ad_click_url` for in-place edits).
6. **Phase 4 - Readback & Gated Activation:**
   - Verify ads via `stackadapt_list_ads` (never `get_all_campaigns`). Starting spend requires explicit approval via `enable_campaign` (note: `enable_campaign` leaves a campaign in `draft` if account billing or targeting is incomplete - report exact readback status honestly).

## Safety & Approval Gates

- **Draft-First & Pending Actions:** New campaigns are always DRAFT (`go_live: true` is rejected). `--state PAUSED` runs immediately, whereas `--state ACTIVE`, `enable_campaign`, `set_stackadapt_campaign_state` resume, budget edits (`stackadapt_update_campaign_budget`, `stackadapt_update_campaign_group`), renames, and pixel attach/remove persist a `pending_review` Pending Action. Never re-issue a `pending_review` call to bypass approval.
- **Multi-Flight Safety:** Multi-flight Campaign Group or Campaign budget/date updates require explicit `flight_id` / `--flight-id`.
- **Mandatory B2B ICP Guardrails:** Block `.gov`/`.edu`/healthcare/freemail domains, require decision-maker seniorities (`Director`+), keep `expandable: false`, attach `negative_domains` + regional `negative_location_ids`, and never set a non-DOOH campaign live without ≥1 verified B2B `custom_segment_id`.

## Error Recovery & Fallbacks

- **`auth.resource.denied` ("You don't have access to this resource"):** API key belongs to a Read-only/Reporting role or write-restricted seat. **STOP after ONE failure** (do not retry or ask to reconnect the same key). Instruct the user to generate an Admin/Advertiser API key under **StackAdapt → Platform Settings → API** (or share the GraphQL `traceId` with their StackAdapt rep) and offer the manual-UI settings table.
- **`PARTIAL` on `create_stackadapt_ads`:** Report exact failed items and resume without recreating already-verified ads.
- **Managed-seat empty custom segments:** Check `warnings` for withheld seat-wide (`advertiserRestricted: false`) segments; explain that reading seat-wide client segments requires a client-owned API key.

## Output Contract & Concrete Example

Return advertiser ID, Campaign Group / Campaign / Ad IDs, `https://app.stackadapt.com/campaigns/{id}` links, readback status (`draft` / `paused` / `serving`), and any `pending_review` approval gate.

**Example - List campaigns and stage a Track-First event pixel:**
1. Read campaigns: `{"script_name": "stackadapt_list_campaigns", "platform": "STACKADAPT", "args": ["--advertiser-id", "12345"]}`
2. Mint standalone pixel: `{"script_name": "stackadapt_create_pixel", "platform": "STACKADAPT", "args": ["--name", "Demo_Submit_Pixel", "--event-key", "demo_submit", "--post-time", "30", "--advertiser-restricted"]}`
3. Return `pixel_id` and snippet for web staging QA before running `build_stackadapt_campaign`.

## Reference Files

- Read references/api-quirks-and-icp-hygiene.md for GraphQL schema quirks (`Bigint` fields, string floats, `CustomSegment` interfaces), 2026 video/audio creative specs, and the complete 4-layer Negative Domain & Geo-Fencing exclusion lists.
