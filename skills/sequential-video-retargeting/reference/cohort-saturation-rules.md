# Sequential Video Retargeting: Pool Velocity, Cohort Ranking & Write Invariants

Operational reference for `sequential-video-retargeting`.

---

## 1. Pool-Size Velocity Math

BOF retargeting efficiency collapses whenever impression volume outruns fresh qualified video viewers entering the retargeting window.

### Core Equations
1. **Daily Qualified Viewer Inflow ($V_{\text{in}}$)**:
   $$V_{\text{in}} = \text{Daily TOF Video Impressions} \times \text{Qualified View Rate (50\%+ or 10s)} \times \text{Platform Match Rate}$$
2. **Steady-State Active Pool ($P_W$)** over a $W$-day retargeting window (typically `14d` or `30d`):
   $$P_W \approx V_{\text{in}} \times W \times (1 - \text{Converter Exit Rate})$$
3. **Projected 7-Day Frequency ($F_7$)**:
   $$F_7 = \frac{(\text{BOF Daily Budget} \times 7 / \text{BOF CPM}) \times 1000}{P_W}$$
4. **Safe BOF Daily Budget Ceiling**:
   $$\text{Max BOF Daily Budget} = \frac{3.5 \times P_W \times \text{BOF CPM}}{7000}$$

### Platform Pool Floors & Recommended TOF/BOF Splits

| Platform | Min Active BOF Pool | Target TOF : BOF Split | Standard Retargeting Window |
|---|---|---|---|
| **X Ads** | `1,000` matched users | `70% TOF : 30% BOF` (shift to `80:20` if $F_7 > 3.0$) | `14-30 days` |
| **Meta Ads** | `1,000` matched users | `75% TOF : 25% BOF` | `14-30 days` (50% ThruPlay/video views) |
| **YouTube (Google)** | `1,000` active viewers | `70% TOF : 30% BOF` | `30 days` |
| **TikTok Ads** | `1,000` matched users | `80% TOF : 20% BOF` | `7-14 days` (fast decay) |
| **LinkedIn Ads** | `300` matched members | `65% TOF : 35% BOF` | `30-90 days` (B2B buying cycle) |

**Starvation Guard**: If $P_W$ is below the platform minimum or `net_7d_inflow <= 0`, hold BOF budgets flat (or pause BOF spend) and route budget to TOF video conquest until pool velocity recovers.

---

## 2. Cohort-Level Budget Reallocation Rules

Flattening budgets equally across follower cohorts or interest ad sets subsidizes non-converting audiences and starves proven converters.

1. **Isolation**: Assign one distinct cohort (single `@competitor`/creator follower lookalike, single ICP cluster, or single intent segment) per line item / ad set.
2. **Minimum Evaluation Floor**: Require `>= 1,000` impressions AND either `>= 3` verified downstream conversions/installs OR `spend >= 2.0x target CPA/CPAI` before re-ranking a cohort.
3. **Quartile Reallocation Matrix** (bounded by `<= 20%` daily step and 48-72h learning cooldown):

| Cohort Quartile | Verified CPA / CPAI vs Target | Reallocation Action |
|---|---|---|
| **Q1 (Top Performer)** | `<= 0.80x` target with `>= 3` verified outcomes | Scale daily budget `+15%` to `+20%` (within envelope cap) |
| **Q2 (On-Target)** | `0.81x - 1.25x` target | Hold flat; monitor frequency and hook retention |
| **Q3 (Underperforming)** | `1.26x - 1.75x` target | Trim `-15%` to `-20%`; audit creative/landing fit |
| **Q4 (Unprofitable)** | `> 1.75x` target or `>= 3.0x` target spend with `0` verified outcomes (verified tracking) | Stage `PAUSE` proposal and redeploy freed budget into Q1 |

---

## 3. Converter Exclusion Hygiene

| Hygiene Check | Frequency | Failure Remediation |
|---|---|---|
| Verified purchasers / activated MCP users synced via `Synter Audiences` | Daily (`<= 24h` lag) | Trigger `sync_audience` before any budget scale |
| Exclusion list attached to **every** TOF and BOF line item / ad set | Every optimization run | Attach via `attach_audience` / platform update script |
| Overlap check between TOF video prospecting and BOF warm viewers | Weekly | Exclude active BOF window viewers from cold TOF prospecting where platform supports negative audiences |

Never fabricate match counts when a platform reports `populating` or `unavailable` - log the exact status and wait for audience readiness.

---

## 4. Frequency-Decay Creative Rotation Rules

| Signal | Threshold (Complete 7d Window, `>= 1,000` Impr) | Action |
|---|---|---|
| **Confirmed Saturation Decay** | `7d frequency > 3.5` **AND** `CTR decay > 25%` vs prior 7d | Mandatory creative rotation: stage 2-3 new hooks/formats `PAUSED` via `Synter Studio` / `Synter Canvas`, approve, then taper fatigued ad |
| **Early Frequency Creep** | `7d frequency` between `2.8` and `3.5`, CTR stable | Queue fresh creative in `Synter Studio` buffer; expand TOF inflow |
| **CTR Drop at Low Frequency (`< 2.0`)** | `CTR decay > 25%` with low frequency | Diagnose auction shift or cohort mismatch rather than saturation |

---

## 5. Platform-Specific Write Invariants

- **X Ads API v12**:
  - Budget lives on the **Line Item** (`--budget-optimization LINE_ITEM` on `x_ads_create_campaign`; omit campaign `--daily-budget`).
  - Standard entity writes (`campaigns`, `line_items`, `targeting_criteria`, `promoted_tweets`) require **form-encoded payloads (`application/x-www-form-urlencoded`)** handled automatically by Synter MCP scripts (`x_ads_update_line_item`, `x_ads_create_line_item`, `x_ads_manage_targeting`). Never send raw JSON `PUT` requests against line-item/campaign endpoints (they fail silently or corrupt fields).
  - Micro-units: `$1.00 = 1,000,000` micros (`$40/day = 40000000`).
  - BOF conversion goal: Always use `--objective WEBSITE_CLICKS --goal WEBSITE_CONVERSIONS --primary-web-event-tag <TAG_ID>`; never pass `--objective WEBSITE_CONVERSIONS`.
  - Verify delivery via `x_ads_get_analytics` (`--entity LINE_ITEM --granularity DAY --metric-groups ENGAGEMENT,BILLING`) and structure via `x_ads_validate_campaign_structure`.
- **Meta Ads**:
  - Keep TOF concept testing in ABO (`< $300/day`); apply exclusions via `meta_ads_update_adset --excluded-custom-audience-ids <ID>` and status cascades via `meta_ads_update_campaign --cascade`.
- **Google / YouTube**:
  - Use `google_ads_attach_custom_audience --replace` when swapping Demand Gen retargeting audiences (`ONE_AUDIENCE_ALLOWED_PER_AD_GROUP`).
- **TikTok & LinkedIn**:
  - Enforce matched audience size floors (`1,000` TikTok, `300` LinkedIn) before shifting spend to BOF conversion groups.

---

## 6. Worked Sequential Reallocation Example (X Ads Video Conquest -> BOF)

- **State**: Total envelope `$200/day` across 4 X line items (`3` TOF follower cohorts + `1` BOF retargeting line item).
- **Sense (`x_ads_get_analytics` + `Synter Attribution`, 7 complete days)**:
  - Cohort A (`@creator_cohort_a`, `$50/day`): `12` activated installs (`$29.17` CPAI, Q1).
  - Cohort B (`@creator_cohort_b`, `$50/day`): `6` activated installs (`$58.33` CPAI, Q2).
  - Cohort C (`@creator_cohort_c`, `$50/day`): `0` activated installs after `$350` spend (`> 3x` `$40` target CPAI, Q4; `TRACKING_HEALTH == VERIFIED`).
  - BOF Retargeting (`$50/day`): Active pool `4,200` viewers, `7d frequency = 3.8`, CTR fell `1.60% -> 1.08%` (`-32.5%` decay).
- **Approved Plan**:
  1. Scale Cohort A `+20%` (`$50 -> $60/day`, `60000000` micros) via `x_ads_update_line_item`.
  2. Stage `PAUSE` on Cohort C after verifying converter exclusions are fresh.
  3. Hold BOF budget at `$50/day` (do not scale into `3.8` frequency), stage 2 fresh BOF video hooks `PAUSED` via `Synter Studio`, and attach verified converter exclusion audience.
  4. Verify readbacks via `get_ad_readback` and `angstrom_verify_output`.
