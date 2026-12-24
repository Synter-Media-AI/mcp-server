# Amazon Ads MCP Tools, Illustrative Scripts & Bundled Files

Complete catalog of bundled local scripts, MCP tool parameters, and illustrative PPC backend script names. Remember to verify live PPC backend script names and arguments with `list_available_scripts` and `inspect_script` before calling `run_ppc_script`.

---

## 1. Bundled Skill Files (Standalone CLI / Amp MCP)

- Profile & portfolio scripts:
  - [../scripts/amazon_ads_list_profiles.py](../scripts/amazon_ads_list_profiles.py)
  - [../scripts/amazon_ads_list_portfolios.py](../scripts/amazon_ads_list_portfolios.py)
  - [../scripts/amazon_ads_create_portfolio.py](../scripts/amazon_ads_create_portfolio.py)
- Campaign & entity build scripts:
  - [../scripts/amazon_ads_create_sp_campaign.py](../scripts/amazon_ads_create_sp_campaign.py)
  - [../scripts/amazon_ads_create_sb_campaign.py](../scripts/amazon_ads_create_sb_campaign.py)
  - [../scripts/amazon_ads_create_sd_campaign.py](../scripts/amazon_ads_create_sd_campaign.py)
  - [../scripts/amazon_ads_update_campaign.py](../scripts/amazon_ads_update_campaign.py)
  - [../scripts/amazon_ads_create_ad_group.py](../scripts/amazon_ads_create_ad_group.py)
  - [../scripts/amazon_ads_create_product_ad.py](../scripts/amazon_ads_create_product_ad.py)
- Targeting & negative scripts:
  - [../scripts/amazon_ads_add_keywords.py](../scripts/amazon_ads_add_keywords.py)
  - [../scripts/amazon_ads_add_negative_keywords.py](../scripts/amazon_ads_add_negative_keywords.py)
  - [../scripts/amazon_ads_add_product_targets.py](../scripts/amazon_ads_add_product_targets.py)
- Reporting & optimization scripts:
  - [../scripts/amazon_ads_get_reports.py](../scripts/amazon_ads_get_reports.py)
  - [../scripts/amazon_ads_get_recommendations.py](../scripts/amazon_ads_get_recommendations.py)
  - [../scripts/pull_amazon_ads.py](../scripts/pull_amazon_ads.py)

---

## 2. MCP Tool Parameter Reference

| Tool | Required Parameters | Optional Parameters |
|---|---|---|
| `list_profiles` | *(none)* | - |
| `get_campaigns` | `profile_id` | `campaign_type` (`SPONSORED_PRODUCTS`, `SPONSORED_BRANDS`, `SPONSORED_DISPLAY`), `state` (`ENABLED`, `PAUSED`, `ARCHIVED`) |
| `create_sp_campaign` | `profile_id`, `name`, `targeting_type` (`AUTO`\|`MANUAL`), `daily_budget`, `start_date` (`YYYYMMDD`) | `end_date`, `state` (default `PAUSED`), `portfolio_id`, `bidding_strategy` |
| `create_sb_campaign` | `profile_id`, `name`, `brand_entity_id`, `daily_budget`, `start_date`, `creative` | `state` (default `PAUSED`), `portfolio_id` |
| `create_sd_campaign` | `profile_id`, `name`, `tactic` (`T00020`\|`T00030`), `daily_budget`, `start_date` | `state` (default `PAUSED`), `cost_type` (`CPC`\|`VCPM`) |
| `update_campaign` | `profile_id`, `campaign_id`, `campaign_type` | `state`, `daily_budget`, `name`, `end_date` |
| `create_ad_group` | `profile_id`, `campaign_id`, `name`, `default_bid` | `state` |
| `create_product_ad` | `profile_id`, `ad_group_id`, `asin` | `sku` (required for 3P Seller accounts), `state` |
| `add_keywords` | `profile_id`, `ad_group_id`, `keywords` (`[{keyword, matchType, bid}]`) | - |
| `add_negative_keywords` | `profile_id`, `campaign_id`, `keywords` (`[{keyword, matchType}]`) | `ad_group_id` *(SP supports ONLY `NEGATIVE_EXACT` and `NEGATIVE_PHRASE`)* |
| `add_product_targets` | `profile_id`, `ad_group_id`, `targets` | - |
| `get_reports` | `profile_id`, `record_type`, `campaign_type`, `start_date`, `end_date` | `metrics` |
| `list_portfolios` / `create_portfolio` | `profile_id` (+ `name` on create) | `budget` |
| `get_budget_recommendations` | `profile_id`, `campaign_id` | - |

---

## 3. Extended Ad-Type Script Variants (Verify via `list_available_scripts`)

| Ad Product | Script Variants |
|---|---|
| **Account / Updates** | `amazon_ads_list_profiles`, `amazon_ads_list_campaigns`, `amazon_ads_list_portfolios`, `amazon_ads_create_portfolio`, `amazon_ads_update_campaign`, `amazon_ads_update_sb_campaign`, `amazon_ads_update_sd_campaign` |
| **Sponsored Products** | `amazon_ads_create_sp_campaign`, `amazon_ads_create_sp_ad_group` / `amazon_ads_create_ad_group`, `amazon_ads_create_sp_product_ad` / `amazon_ads_create_product_ad`, `amazon_ads_add_sp_keywords` / `amazon_ads_add_keywords`, `amazon_ads_add_sp_product_targets` / `amazon_ads_add_product_targets`, `amazon_ads_add_sp_negative_keywords` / `amazon_ads_add_negative_keywords` |
| **Sponsored Brands** | `amazon_ads_create_sb_campaign`, `amazon_ads_create_sb_ad_group`, `amazon_ads_create_sb_ad`, `amazon_ads_add_sb_keywords`, `amazon_ads_add_sb_product_targets` |
| **Sponsored Display** | `amazon_ads_create_sd_campaign`, `amazon_ads_create_sd_ad_group`, `amazon_ads_add_sd_targets` |
| **Reporting & Sync** | `amazon_ads_get_reports`, `amazon_ads_get_recommendations`, `pull_amazon_ads` |
