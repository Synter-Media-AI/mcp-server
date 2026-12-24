---
name: audience-targeting
description: "Creates, analyzes, and optimizes Google Ads audiences - including custom search intent, affinity, RLSA remarketing, and Customer Match segments - via Synter MCP tools. Use when building Google Ads remarketing lists, B2B custom audience segments, retargeting layers, or audience exclusions; do not use for CRM contact exports."
---

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

# Audience Targeting

Creates, audits, and optimizes Google Ads custom segments (search intent and affinity), remarketing layers, and audience exclusions. For exporting contact lists directly from Attio or syncing multi-platform CRM segments, use `attio-crm-mcp` or `unified-audience-sync` instead.

## Inputs & Execution Modes

1. **Synter MCP Mode (Default)**:
   - Discover the active workspace Google Ads account with `list_platform_accounts` and verify OAuth health with `get_connection_status()`. Never hard-code customer IDs, MCC IDs, or Nango connection IDs; the PPC backend injects credentials server-side when you pass `platform="GOOGLE"`.
   - Resolve live audience script names and flags with `list_available_scripts` and `inspect_script` before calling `run_ppc_script`.
2. **Local CLI Bundle Scripts (Standalone Development Only)**:
   - This skill bundles offline/CLI reference scripts: scripts/analyze-audiences.py, scripts/suggest-audiences.py, and scripts/create-custom-audience.py. Running these local Python files directly outside Synter MCP requires local Google Ads API credentials including `GOOGLE_ADS_DEVELOPER_TOKEN`.

## Google Ads Audience Selection Matrix

For full B2B In-Market/Affinity catalogs, see references/google-audiences.md. For cross-platform targeting ratios, 4-component retargeting, and 3-tier ABM funnel design, see references/b2b-funnel-and-retargeting.md.

| Audience Type | Core Signal | Primary Funnel Role | Retention / Size Rule |
|---|---|---|---|
| **Custom Search Intent** | Recent Google search terms & competitor/review URLs | Mid/Bottom-funnel Demand Gen, Video, PMax signals | Refresh terms quarterly; >= 10-15 high-intent terms |
| **Custom Affinity** | Interest keywords, URLs, apps | Top-funnel awareness | Broad reach; pair with customer exclusions |
| **In-Market / Affinity** | Google-curated purchase intent or interest taxonomy | Mid/Top-funnel expansion | Start in `Observation` mode on Search |
| **Remarketing (Website/App)** | Tag-based visitor/event rules | Re-engagement & trial abandoners | Max `540` days; requires `>= 100` active users (30d) on Display, Search RLSA & YouTube (`>= 1,000` on Demand Gen) + cookie consent |
| **Customer Match** | SHA-256 hashed 1st-party customer emails/phones | Acquisition exclusions & LTV upsell | Refresh quarterly; requires `>= 100` active users for lists uploaded/refreshed after Feb 1, 2024 (`>= 1,000` matched users if older and unrefreshed), 1st-party consent & privacy policy (account-level policy/tenure qualification required for `Targeting`) |

*Note: Legacy Similar Audiences are deprecated in Google Ads; use Optimized Targeting seeded with first-party remarketing or Customer Match lists.*

## Policy & Privacy Guardrails (Mandatory Pre-Check)

Before creating or naming any audience, enforce all of the following:
- **Zero Prohibited Sensitive Categories**: Never build or name audiences around health/medical conditions, financial hardship/credit distress, racial or ethnic origin, religious beliefs, sexual orientation, political affiliation, or trade union membership.
- **Zero PII in Names/Descriptions**: Never place emails, names, phone numbers, or customer identifiers in audience names or descriptions.
- **B2B ICP Precision**: When building B2B custom segments, target technical builders and budget owners (Growth Engineers, CFOs, CTOs, CEOs) plus commercial research modifiers (`"pricing"`, `"vs"`, `"alternatives"`, `"api"`), and exclude existing customers via Customer Match.

## Execution Workflow

### Step 1: Audit Existing Audiences & Account Context
1. Call `list_platform_accounts` to confirm the selected Google Ads sub-account (never run audience mutations against an MCC manager account).
2. Inspect current audience performance, membership sizes, and `Observation` vs `Targeting` bid modifiers (illustrative call; see scripts/analyze-audiences.py):
   ```bash
   run_ppc_script analyze_audiences
   ```
3. **Validation Checkpoint**:
   - **List-size serving eligibility**: Evaluate each attached list against the serving minimums in the Selection Matrix above (`>= 100` active users in 30d on Display, Search RLSA, YouTube, and post-Feb-1-2024 Customer Match; `>= 1,000` active users on Demand Gen or `>= 1,000` matched users on older unrefreshed Customer Match). Flag only lists below their applicable floor (`Too small to serve`) - never misclassify an eligible `100-999` active-user Search/Display/YouTube remarketing or refreshed Customer Match list as too small.
   - **Account-level Customer Match `Targeting` eligibility (separate check)**: Meeting the member-count floor does **not** automatically qualify an advertiser for Customer Match `Targeting` mode. Verify account-level Customer Match qualification (policy/payment history and positive-targeting eligibility via `user_list` / `campaign_criterion` readbacks) before applying `Targeting` mode; if unavailable, propose `Observation` (on net-new Search layers) or campaign `Exclusions` - never remove an existing `Targeting` reach restriction without explicit user approval.

### Step 2: Generate & Screen Candidate Audience Definitions
1. Generate keyword, URL, and In-Market recommendations from verified site/account data (illustrative call; see scripts/suggest-audiences.py):
   ```bash
   run_ppc_script suggest_audiences \
     --business "B2B developer infrastructure platform" \
     --target-customer "CTOs, CFOs, and Growth Engineers at mid-market SaaS companies"
   ```
2. Cross-check against references/google-audiences.md and verify zero sensitive-category terms or PII appear in proposed names, keywords, or URLs.

### Step 3: Stage Custom Audience (With Approval Gate)
1. **Safety & Approval Gate**: Present the proposed audience name, seed keywords, reference URLs, target campaigns, and mode (`Observation` vs `Targeting` vs `Exclusion`) to the user. Require explicit confirmation before mutating live campaign targeting or exclusions.
2. Create the custom segment (illustrative call; see scripts/create-custom-audience.py):
   ```bash
   run_ppc_script create_custom_audience \
     --name "B2B Cloud Infrastructure Evaluators" \
     --description "Technical executives and engineers comparing cloud automation platforms" \
     --keywords "enterprise workflow api,cloud automation pricing,infrastructure platform alternatives" \
     --urls "g2.com,capterra.com,trustradius.com"
   ```

### Step 4: Post-Creation Readback Verification
1. Re-run the audience list/read query to check the returned output payload, confirm the resource ID exists, status is `ENABLED`, and the `Observation` (recommended default on Search), `Targeting`, or `Exclusion` attachment matches the approved plan, then run `angstrom_verify_output` against the raw readback output after any live targeting change. If `angstrom_verify_output` cannot run or fails, report the targeting change as **unverified** and do **not** report completion. Report concrete evidence of all checks (exact resource ID, `ENABLED` status, membership/seed summary, campaign criterion mode, and Ångström verification proof) when reporting completion.

## Error Recovery & Fallbacks

- **Script Name Not Found**: Remember the top banner - call `list_available_scripts` and `inspect_script` (or `run_gaql_query` on `user_list` / `custom_audience` / `campaign_criterion` for reads) instead of retrying an uncataloged script name.
- **Duplicate Audience Name (`DUPLICATE_NAME`)**: List existing `custom_audience` / `user_list` entities first; reuse or update the matching segment rather than creating duplicates.
- **List Size Below Applicable Serving Floor (see Selection Matrix & Step 1)**: **Do not switch a targeted campaign to `Observation` as a size fallback.** When an audience is a campaign's reach restriction, switching to `Observation` removes that restriction and broadens delivery beyond the intended audience. Keep the campaign paused or `Targeting`-restricted until the audience reaches serving eligibility (refresh legacy Customer Match lists, or widen remarketing lookback up to `540` days where appropriate), and disclose any proposed reach or segment change before requesting user approval.

## Example Deliverable

| Segment Name | Type | Seed Signals | Campaign Attachment | Mode | Status |
|---|---|---|---|---|---|
| `B2B API Evaluators - 30d` | Custom Intent | 14 commercial/API keywords + `g2.com`, `trustradius.com` | Demand Gen Prospecting (`<CAMPAIGN_ID>`) | Targeting | Staged (awaiting approval) |
| `Existing Paying Customers` | Customer Match | Synced active customer list (`>= 1,000` matched) | All Prospecting Search & PMax | Exclusion | Verified active |
| `Pricing & Docs Visitors 30d` | Website Remarketing | `/pricing`, `/docs` visitors minus `/thank-you` | Non-Brand Search (`<CAMPAIGN_ID>`) | Observation (`+15%` bid review) | Verified (`2,450` active users) |
