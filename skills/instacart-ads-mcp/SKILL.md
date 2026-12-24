---
name: instacart-ads-mcp
description: "Pull Instacart Ads Manager performance reports over custom date windows and apply Sponsored Products auction and competitor isolation rules. Use when the user asks to pull Instacart ad metrics, review retail media performance by date range, or structure brand vs competitor keyword isolation; do not use for campaign creation, bid edits, budget writes, or Carrot Ads API tasks."
---

# Instacart Ads MCP

Pull advertiser performance reporting from Instacart Ads Manager via Synter's connected `INSTACART_ADS` backend and enforce retail-availability auction diagnostics and brand/competitor campaign isolation.

## Inputs & Prerequisites

1. **Connected `INSTACART_ADS` account:** Synter injects partner credentials and resolves the active advertiser automatically unless `--advertiser-id ID` is explicitly passed.
2. **Date window:** Either `--days N` (e.g., `30`) or explicit `--start-date YYYY-MM-DD` and `--end-date YYYY-MM-DD`.
3. **Persistence mode:** Omit `--dry-run` when the user wants metrics persisted to the workspace warehouse; pass `--dry-run` for preview-only validation.

If no `INSTACART_ADS` connection exists for the workspace, direct the user to `/settings/credentials` rather than asking for raw tokens in chat.

## Execution Workflow

1. **Pull Instacart Performance Metrics:** Invoke `pull_instacart_ads` with only supported flags (`--days N`, `--start-date YYYY-MM-DD`, `--end-date YYYY-MM-DD`, `--advertiser-id ID`, `--user-id ID`, `--dry-run`):
   ```json
   {"script_name":"pull_instacart_ads","platform":"INSTACART_ADS","args":["--days","30"]}
   ```
2. **Audit Retail Availability & 2nd-Price Auction Signals:** Evaluate campaign delivery against Instacart's Sponsored Products ad rank formula:
   $$\text{Ad Rank} = \text{CPC Bid} \times \text{Relevance (Search-to-Product Fit)} \times \text{Store-Level In-Stock Availability \& Delivery Speed}$$
   - If a SKU goes out of stock at local retail partner banners, Instacart suppresses the ad from the auction regardless of CPC bid - diagnose sudden impression drops as potential out-of-stock suppression before recommending higher bids.
3. **Review Brand vs. Competitor Campaign Structure:** Audit reported campaigns against the mandatory 3-tier isolation architecture:
   - `Campaign_Brand_Defense` - protects core brand queries.
   - `Campaign_Competitor_Conquest_[Brand]` - isolates direct competitor brand terms (check store-level stock rates before scaling conquest bids).
   - `Campaign_Category_Discovery` - captures generic grocery/category searches.
   - **Never** recommend merging competitor brand keywords and generic category terms in the same campaign.

## Safety Gates & Explicit Mutation Limits

- **Reporting-only MCP contract:** While Instacart Ads Manager supports campaign management natively, Synter's public MCP currently registers **read-only reporting (`pull_instacart_ads`) only**.
- **Never invent write scripts:** Do not fabricate campaign, product, keyword, CPC bid, or budget mutation scripts, and never confuse the retailer-side Carrot Ads API with the CPG advertiser Ads Manager API. When write changes are needed, deliver an exact Ads Manager action checklist for human execution.

## Error Recovery & Fallback

- **Unrecognized flag:** Restrict `args` strictly to the six documented flags above; retry immediately if an unsupported flag was passed.
- **Warehouse sync warning vs. read data:** If warehouse persistence warns (`sync_success: false`) while native rows return, still present the advertiser's performance metrics with a non-fatal persistence note.
- **Zero rows:** Confirm `--advertiser-id` and date range before concluding zero spend; never fabricate zero metrics on an auth or connection error.

## Output Format

Deliver a concise retail media readout covering: advertiser ID, date window, total spend/sales/ROAS, campaign-by-campaign breakdown categorized by Brand Defense / Competitor Conquest / Category Discovery, and stock-aware recommendations. Official docs: https://docs.instacart.com/ads_manager/introduction_to_advertising_on_instacart
