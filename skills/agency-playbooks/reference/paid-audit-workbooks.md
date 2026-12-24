# Paid Media Audit & Hygiene Workbooks (Workbooks 1-5, 7-9)

Detailed execution steps, data-sufficiency gates, and remediation checks for paid channel diagnostic workbooks. Never mutate live campaigns before presenting the diagnostic table and receiving explicit user approval.

---

## Workbook 1: Meta ASC Dark Pool Teardown
**Minimum Data Gate**: At least 14-30 days of active Advantage+ Shopping Campaign (ASC) delivery and >= 30 conversions; if fewer conversions exist, report insufficient conversion volume and evaluate spend concentration only.

1. Pull 30-day spend and conversion distribution across all active Advantage+ campaigns via `pull_meta_ads_performance`.
2. Calculate the percentage of total spend consumed by the #1 creative vs remaining active assets.
3. Separate existing-customer conversions from net-new acquisitions to compute true first-touch incremental CPA (verify whether an existing-customer budget cap or exclusion list is configured).
4. **Decision Rule**: If creative spend concentration exceeds 70% on a single ad, draft a 3-track isolation proposal:
   - Track A: ABO creative testing sandbox with explicit daily spend floors.
   - Track B: Proven-winner ASC with existing-customer cap <= 5%.
   - Track C: Dedicated lifecycle retention campaign.
5. Present before/after allocation in a markdown table and pause for user confirmation before staging any campaign changes.

---

## Workbook 2: Google PMax Brand Shield
**Minimum Data Gate**: 30 days of Performance Max delivery plus access to campaign search term insights and asset-group metrics.

1. Extract 30-day search term category insights across active Performance Max campaigns.
2. Compute the share of PMax conversions and conversion value driven by brand queries vs non-brand queries.
3. Subtract brand conversion value and spend to calculate true non-brand PMax ROAS / CPA.
4. Flag zombie asset groups (0 conversions after >= 2x target CPA spend) and low-quality mobile app / parked-domain placements.
5. Draft an account-level or campaign-level brand exclusion list plus a recalibrated non-brand tROAS / tCPA target.
6. Present the brand vs non-brand table and wait for explicit approval before applying exclusions or bid target updates.

---

## Workbook 3: B2B Synthetic Intent & Lead Quality Audit
**Minimum Data Gate**: 30 days of lead-gen spend across LinkedIn, Meta, or Google plus CRM / form-submission domain breakdown.

1. Pull 30-day reported leads and spend across LinkedIn, Meta, and Google.
2. Reconcile platform-reported leads against verified CRM / form records and calculate the share of personal, disposable, or bot email domains vs valid work domains.
3. Inspect LinkedIn campaign settings for Audience Network expansion leakage and junior or non-ICP job functions (`--exclude-job-functions` candidates).
4. Compute true Cost Per Qualified Lead (CPQL) vs platform-reported blended CPL.
5. Draft server-side CAPI / offline conversion upload steps (promoting work-email / MQL events over raw form submits) and negative audience / placement exclusions.
6. Present the CPQL reconciliation table and wait for sign-off before updating targeting or primary conversion actions.

---

## Workbook 4: Creative Fatigue Diagnostic & Refresh
**Minimum Data Gate**: Each evaluated ad must have >= 1,000 impressions in the 7-day window and an established 30-day baseline.

1. Compare trailing 7-day CTR, CPM, and frequency against the 30-day baseline per active creative on Meta and TikTok.
2. Flag creatives with CTR decay >= 25% from baseline OR 7-day frequency > 3.8.
3. Cross-check conversion tracking health first so tracking drops are not misdiagnosed as creative fatigue.
4. For confirmed fatigued ads, draft 3 replacement hook variations grounded in the account's top historical converting angles.
5. Present the fatigued-asset table and new hook drafts; obtain explicit approval before pausing fatigued ads or staging new variants.

---

## Workbook 5: Cross-Platform Budget Bleed Neutralizer
**Minimum Data Gate**: Reconciled 30-day spend and downstream conversion/revenue truth across >= 2 active channels.

1. Pull 30-day spend, conversions, and verified revenue across connected Google, Meta, LinkedIn, and TikTok accounts.
2. Compute marginal CPA / marginal ROAS by comparing the most recent 7-day window (excluding incomplete attribution lag days) against the prior 21-day baseline.
3. Propose shifting up to 20% of budget from diminishing-return campaigns (`marginal CPA > 1.5x target`) into capacity-uncapped winners (`impression share lost to budget` or stable frequency).
4. Verify single-change budget guardrails (<= 20-30% shift per step so Smart Bidding / CBO learning does not reset) and account daily spend caps.
5. Output the reallocation matrix and wait for operator approval before executing budget updates.

---

## Workbook 7: Single-Truth Attribution & Offline Reconciliation

1. Audit connected Google Ads and Meta conversion actions for vanity primary events (page views, button clicks, unverified form submits).
2. Verify click-ID capture (`gclid`, `gbraid`, `wbraid`, `fbclid`, `fbc`, `fbp`) on landing pages and CRM records; if missing, halt bidding changes and surface the capture fix first.
3. Draft the promotion plan making verified offline conversion action (`Signup Offline Upload` or qualified CRM stage) the primary bidding signal.
4. Recommend Search campaign transition to `MAXIMIZE_CONVERSIONS` paired with qualifying RSA copy (e.g., `"Work Email Required"` where appropriate for B2B) and a $25 zero-truth spend review threshold.
5. Output the reconciled attribution table (Platform Reported vs CRM Verified) and require user approval before changing primary conversion goals.

---

## Workbook 8: 4-Tier Negative Keyword Hygiene Shield

1. Pull 30-day Google Ads search term report data across active Search campaigns.
2. Classify wasted queries into 4 tiers:
   - **Tier 1 (Universal Non-Buyer Intent)**: `free`, `login`, `jobs`, `careers`, `resume`, `open source`, `pdf`, `reddit`, `wiki`.
   - **Tier 2 (Zero-Conversion Bleed)**: Non-converting queries with cumulative spend >= $25 (or >= 1.5x target CPA).
   - **Tier 3 (Brand Leakage)**: Brand queries matching inside non-brand prospecting campaigns.
   - **Tier 4 (Competitor Cross-Contamination)**: Competitor terms matching outside isolated Competitor STAGs.
3. Assign explicit match types (`EXACT` or `PHRASE` - never broad negatives that accidentally block core commercial terms) and check for conflicts against active positive keywords.
4. Present projected 30-day wasted-spend savings in a markdown table and obtain confirmation before adding negatives.

---

## Workbook 9: Behavioral Health & Addiction Recovery Media Engine
**Compliance Gate**: Verify LegitScript certification and Google/Meta healthcare policy eligibility before proposing ad copy or targeting changes; never build remarketing lists around health conditions.

1. Audit Search campaign hour-of-day performance and night-crisis coverage (`20:00-04:00` local window) for impression-share loss.
2. Verify primary conversion actions are bound to Verification of Benefits (VOB) or qualified admissions calls (> 90s duration), not raw click-to-call taps or page views.
3. Screen search terms for state/Medicaid program queries (`ReachNJ`, `NJSAMS`, `Medicaid`), peer support groups (`AA`, `NA`), and non-admitting queries (`home remedies`), staging `PHRASE` / `EXACT` negatives.
4. Compute True Cost Per Admitted Patient from admissions outcomes vs front-end CPL.
5. Propose capacity-linked budget pacing bands (+/- 20-30% tied to facility bed availability) and pause for operator sign-off.
