# Meta Ads Pixel/CAPI, Signal Diagnostics, Insights Modes & Catalogs Reference

## Pixel Events & Conversions API (CAPI) Hashing Rules

Standard optimization events: `PageView`, `ViewContent`, `AddToCart`, `InitiateCheckout`, `Purchase`, `Lead`, `CompleteRegistration`.

Send server-side events to `/{DATASET_ID}/events` via `Synter Attribution` (`<META_DATASET_ID>`, `<META_PIXEL_ID>` - credentials managed server-side; never expose raw tokens or unhashed PII):
- **Core fields:** `event_name`, `event_time`, `action_source`, `user_data` (plus `event_source_url` and matching browser+server `event_id` for deduplication).
- **SHA-256 hash after Meta normalization:** `em`, `ph`, `fn`, `ln`, `db`, `ge`, `ct`, `st`, `zp`, `country` (and recommended on `external_id`).
- **NEVER hash:** `client_ip_address`, `client_user_agent`, `fbc`, `fbp`, `subscription_id`, `fb_login_id`, `lead_id`, `page_id`, `ctwa_clid`, `ig_account_id`, `ig_sid`.

---

## Advanced Diagnostics, Insights Modes & DPA Catalogs

### 1. Dataset / Pixel Signal Quality (`meta_ads_manage_pixel`)
- `--action quality --pixel-id <DATASET_ID>`: Event Match Quality (`0-10` `event_match_quality`), match-key coverage (`em`, `ph`, `fbp`, `fbc`, `external_id`, `client_ip_address`), deduplication/ACR rates, and `da_checks`.
- `--action get_pixel_health --pixel-id <DATASET_ID>`: Active/stale status, CAPI vs. browser parity, `da_checks`.
- `--action check_event_coverage --pixel-id <DATASET_ID> --objective OUTCOME_SALES`: Validates funnel event coverage for the target objective.
- `--action stats --pixel-id <DATASET_ID> --aggregation match_keys`: Hourly fire and match-key stats.
- `--action custom_conversions` / `--action create_custom_conversion --name <NAME> --pixel-id <PIXEL_ID> --custom-event-type PURCHASE --url-contains "/thank-you"` (`--dry-run` supported).

### 2. Delivery Blockers, Opportunity Score, Split Tests & Ad Library (`meta_ads_validate_campaign_structure`)
- `--action errors --campaign-id <CAMPAIGN_ID>`: Scans campaign → ad sets → ads for `issues_info`, `ad_review_feedback`, and `recommendations`.
- `--action opportunity_score --include-budget-recommendations`: Account `0-100` `opportunity_score` and prioritized `/act_<ID>/recommendations`.
- `--action experiments` / `--action create_ab_test --study-name <NAME> --cell-campaign-ids <ID_A>,<ID_B>` (`--dry-run` supported).
- `--action ad_library --search-terms "<QUERY>" --countries US`: Queries `/ads_archive`.

### 3. Analytical Modes on `meta_ads_get_insights`
- `--mode summarize`: Executive KPI rollup (`spend`, `impressions`, `reach`, `clicks`, `ctr`, `cpc`, `cpm`, `conversions`, `purchase_value`, `roas`, `cpa`) + top/bottom entities.
- `--mode compare_to_previous_period`: Equal-window period-over-period deltas.
- `--mode detect_creative_fatigue`: Flags `frequency >= 3.0`, CTR decay `<= -20%`, and CPM inflation `>= +25%`.
- `--mode analyze_audience_performance`: Simultaneous `age`/`gender`, `country`, and `publisher_platform`/`platform_position` breakdowns.
- `--mode auction_benchmarks`: Diagnoses `quality_ranking`, `engagement_rate_ranking`, and `conversion_rate_ranking` (`BOTTOM_10%` / `20%` / `35%`) + fragmentation.
- `--mode trends` / `--mode anomalies`: Daily series shifts and z-score spikes (`|z| >= 2.0`, `>= 40%` deviation).

### 4. Creative Previews, Audience Health & Commerce Catalogs
- **Previews & 14d fatigue:** `meta_ads_get_creative --creative-id <ID> --preview --ad-format DESKTOP_FEED_STANDARD --include-ads` (or `--list-creatives`, `--audit-fatigue --days 14`).
- **Audience delivery inspection:** `meta_ads_list_audiences --audience-id <AUDIENCE_ID> --include-adsets --include-delivery-status --include-saved-audiences`.
- **Commerce / DPA catalogs:** `meta_catalog_create --business-id <BUSINESS_ID> --name "<CATALOG_NAME>" --vertical commerce --feed-url "https://..." --dry-run` and `meta_catalog_sync_status` (`--action status | list_catalogs | diagnostics | list_product_sets | get_product_set | create_product_set | update_product_set | delete_product_set | list_products | batch_products | check_batch_status | trigger_feed_upload`; mutating actions support `--dry-run`).

### 5. Synter Ångström Pre-Flight & Grounded Verification
- **Pre-launch:** Call `angstrom_build_review` (or `run_launch_preflight`) before live campaign creation or budget mutations.
- **Post-execution:** Call `angstrom_verify_output(answer="<draft summary>", tool_results=[{"tool": "<action_name>", "output": <raw_json>}])` to verify every reported metric and ID against same-run outputs.
