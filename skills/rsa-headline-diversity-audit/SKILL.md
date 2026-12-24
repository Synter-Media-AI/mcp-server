---
name: rsa-headline-diversity-audit
description: "Audits Google Responsive Search Ads via GAQL for headline over-pinning, copy redundancy, missing CTA or benefit coverage, and Ad Strength gaps. Use when the user asks to audit RSA headline diversity, diagnose Poor or Average Google Ad Strength, review Position 1 or 2 pinning locks, or balance 15-headline asset mixes; do not use for PMax image or Display banner QA."
---

# RSA Headline Diversity & Pinning Audit

Audit active Google Responsive Search Ads (RSAs) via GAQL to diagnose `POOR` or `AVERAGE` Ad Strength caused by Position 1/2 over-pinning, near-duplicate headline phrasing, under-filled slots, or missing benefit/CTA categories.

## Inputs & Prerequisites

1. **Connected Google Ads Account**: Target Google Ads `customer_id` (and optional `campaign_id` or `ad_group_id` filter).
2. **Compliance / Legal Pinning Context**: Confirm whether brand guidelines or regulatory rules mandate pinning a specific disclaimer or brand name to `HEADLINE_1` or `HEADLINE_2` before recommending unpinning.

## Audit Workflow

1. **Pull Enabled RSA Asset Inventory (Read-Only GAQL)**
   Execute the read-only GAQL query against the selected Google Ads account to inspect headline arrays, `pinned_field` locks, description counts, and `ad_strength`:

   ```sql
   SELECT
     ad_group_ad.ad.id,
     ad_group_ad.ad.responsive_search_ad.headlines,
     ad_group_ad.ad.responsive_search_ad.descriptions,
     ad_group_ad.ad_strength
   FROM ad_group_ad
   WHERE ad_group_ad.ad.type = 'RESPONSIVE_SEARCH_AD'
     AND ad_group_ad.status = 'ENABLED'
   LIMIT 25
   ```
   *Checkpoint*: Verify `headlines` and `descriptions` returned cleanly; raise `LIMIT` or scope by campaign when auditing accounts with >25 enabled RSAs.

2. **Score Each RSA Across Four Structural Dimensions**
   - **Slot Utilization**: Target **15 headlines** (`<=30` chars each) and **4 descriptions** (`<=90` chars each). Flag any RSA with `<10` headlines or `<3` descriptions.
   - **Pinning Lock Severity**: Count assets pinned to `HEADLINE_1`, `HEADLINE_2`, or `HEADLINE_3`. Single-asset pins to Position 1 + Position 2 collapse combinatorics and cap `ad_strength` at `POOR` or `AVERAGE`.
   - **Semantic Diversity & Redundancy**: Flag clusters where `>3` headlines repeat the same root noun phrase (e.g., `"Best Cloud Security"`, `"Top Cloud Security"`, `"Leading Cloud Security"`).
   - **Categorical Balance (3-Bucket Mix)**:
     - `3-5` **Keyword / Intent Match** headlines
     - `3-5` **Value Proposition / Quantified Benefit** headlines
     - `3-5` **Call-to-Action (CTA) / Proof** headlines

3. **Draft Replacement Copy & Pinning Recommendations**
   - Propose concrete `<=30`-character replacement headlines for redundant or empty slots, verifying exact character counts before presenting.
   - Recommend unpinning non-essential positions - or, where legal/brand rules require Position 1 control, multi-pinning `2-3` approved variants to `HEADLINE_1` instead of locking a single headline.

## Safety & Mutation Approval Gates

- **Read-Only Audit Default**: Running this skill never mutates live Google Ads RSAs automatically.
- **Compliance & Live Edit Gate**: Never strip regulatory/disclaimer pins without explicit user confirmation, and always obtain human approval on exact `<=30`-char headlines and `<=90`-char descriptions before applying RSA asset updates via Google Ads mutation tools.

## Error Recovery & Fallback

- **Zero Enabled RSAs Returned**: Re-check `PAUSED` ads or `AD_GROUP` status so paused pre-launch builds can still be audited before activation.
- **Character-Limit Overflow in Proposed Replacements**: Reject any draft headline `>30` characters or description `>90` characters immediately and tighten copy before presenting to the user.

## Output Format & Example

```markdown
### RSA Diversity Audit - Customer `123456789`
| Ad ID | Ad Strength | Headlines | Descriptions | Pinning Status | Primary Bottleneck |
|---|---|---:|---:|---|---|
| `123456` | `POOR` | 8 / 15 | 2 / 4 | 1 headline locked to `HEADLINE_1` + 1 locked to `HEADLINE_2` | Severe over-pinning + 0 CTA headlines |

#### Recommended Remediation (Requires Approval Before Apply)
1. **Unpin `HEADLINE_2`** (or multi-pin 3 approved brand variants to `HEADLINE_1` if brand lock is required).
2. **Add 7 Distinct Headlines (`<=30` chars verified)**:
   - *Value Prop*: `Cut Audit Prep Time by 60%` (26 chars), `SOC2 & ISO27001 Automated` (25 chars)
   - *CTA*: `Book a 15-Min Live Architecture` -> trimmed to `Book a 15-Min Technical Demo` (28 chars), `Start Your 14-Day Free Trial` (28 chars)
```
