# Google Ads Bidding, GAQL Audits & Custom Conversion Goals Runbook

## Custom Conversion Goals (`google_ads_manage_custom_goals`)

Use `google_ads_manage_custom_goals` for custom conversion goals. `google_ads_update_conversion_goals` manages standard category/origin goals only and cannot replace a custom goal.

1. **List existing custom goals**: `--list-goals`.
2. **Preview custom goal creation**: `--create-name "Qualified leads" --conversion-action-ids ACTION_IDS --dry-run`.
3. **Create after user approval**: Run the exact same arguments without `--dry-run` and retain the verified goal resource.
4. **Preview campaign assignment**: `--assign-goal GOAL_ID --campaign-id CAMPAIGN_ID --dry-run`.
5. **Assign after separate user approval**: Run the exact same arguments without `--dry-run`.

`google_ads_manage_custom_goals` discovers the conversion customer, preserves account Primary/Secondary settings, and reads back every write. Custom goals make all selected actions biddable for that campaign, including Secondary actions. If a mutation is marked unconfirmed, inspect live state before retrying.

---

## Diagnostic GAQL Templates

### Quality Score & Component Breakdown (`keyword_view`)
```sql
SELECT campaign.name, ad_group.name, ad_group_criterion.keyword.text,
       ad_group_criterion.keyword.match_type,
       ad_group_criterion.quality_info.quality_score,
       ad_group_criterion.quality_info.creative_quality_score,
       ad_group_criterion.quality_info.post_click_quality_score,
       ad_group_criterion.quality_info.search_predicted_ctr,
       metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.average_cpc
FROM keyword_view
WHERE campaign.status = 'ENABLED' AND ad_group.status = 'ENABLED'
  AND ad_group_criterion.status = 'ENABLED' AND segments.date DURING LAST_30_DAYS
ORDER BY metrics.cost_micros DESC LIMIT 50
```

### Placement Audit (`detail_placement_view`)
```sql
SELECT campaign.name, detail_placement_view.display_name,
       detail_placement_view.placement, detail_placement_view.placement_type,
       detail_placement_view.target_url,
       metrics.impressions, metrics.clicks, metrics.cost_micros
FROM detail_placement_view
WHERE segments.date DURING LAST_30_DAYS
ORDER BY metrics.cost_micros DESC LIMIT 25
```

---

## 5-Step Bidding & Conversion-Goal Runbook

### 1. Establish Optimization Truth
- Identify the real business outcome, acceptable CPA or ROAS, conversion-value model, attribution window, and typical conversion lag.
- Verify which conversion actions feed the campaign's goals (`Primary` = biddable by default; `Secondary` = observation-only unless included in an assigned custom goal).
- Keep every biddable action economically aligned with the campaign objective, demote semantic duplicates and diagnostic micro-conversions, and use differentiated values (never uniform placeholder values) when running value-based bidding.

### 2. Inspect Before Changing
Pull current strategy, target, budget status, goal composition, volume, value, and conversion lag before proposing changes. Portfolio strategy edits affect **every** attached campaign.

```sql
SELECT
  campaign.id,
  campaign.name,
  campaign.bidding_strategy_type,
  campaign.bidding_strategy,
  campaign_budget.amount_micros,
  campaign_budget.status,
  metrics.cost_micros,
  metrics.conversions,
  metrics.conversions_value
FROM campaign
WHERE campaign.status = 'ENABLED'
  AND segments.date DURING LAST_30_DAYS
LIMIT 100
```

Cross-check platform conversions against first-party/CRM outcomes before promoting a proxy event into Smart Bidding.

### 3. Select Strategy from Signal Maturity
- **No trustworthy conversion signal**: Repair measurement first; use traffic bidding only when clicks are the explicit interim goal.
- **Reliable conversion counts, uniform/missing values**: Use conversion-volume bidding (`MAXIMIZE_CONVERSIONS` with explicit `target_cpa_micros` / `TARGET_CPA`).
- **Reliable, materially differentiated values**: Use value-based bidding (`TARGET_ROAS` / `MAXIMIZE_CONVERSION_VALUE` with explicit ROAS floor).
- **Portfolio strategies**: Use only when multiple campaigns intentionally share a single strategy and target.

### 4. Stage & Evaluate One Control at a Time
- Always run `--dry-run` first where supported and obtain user approval.
- Change **one** material control at a time (do not simultaneously change conversion goals, bid strategy, target, and budget unless executing an explicitly approved migration plan).
- Evaluate after **1-2 conversion cycles** accounting for conversion lag and learning state.
- Raising budget does not fix target-constrained delivery; diagnose budget, target, eligibility, audience, creative, and measurement independently.

### 5. Verify Downstream Outcome
Re-pull strategy status, spend, conversions, conversion value, CPA/ROAS, and verified CRM/revenue outcomes before rolling changes forward.
