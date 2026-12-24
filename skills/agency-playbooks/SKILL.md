---
name: agency-playbooks
description: "Executes 16 paid media audit, hygiene, attribution, and multi-tab media planning playbooks across Google, Meta, LinkedIn, and TikTok. Use when auditing Advantage+ or PMax waste, filtering junk leads, pruning negative keywords, or building media plans; do not use for unapproved live edits."
---

# Agency Playbooks

Structured diagnostic, hygiene, attribution, and media-planning workbooks for paid acquisition and B2B growth operations through Synter MCP. Every playbook runs read-only diagnostics or artifact builds first and requires explicit user confirmation before mutating live ad accounts.

## Inputs & Prerequisites

1. **Connected Workspace Accounts**: Discover active accounts via `list_connected_accounts` before running any audit. If the required ad platform is not connected or selected in the Campaign IDE top-bar account selector, pause and prompt the user to select or connect it rather than fabricating numbers.
2. **Scope Parameters**: Target platform(s), lookback window (default `30d`, minimum `14d` with >= 30 conversions for bidding diagnostics), and target CPA / target ROAS.
3. **MCP Setup (External Editors)**: When running from Claude Code, Cursor, or Windsurf, initialize with `npx -y @synterai/mcp-server@1.4.6 init` and configure `SYNTER_API_KEY`.

## Workbook Selector

Load only the reference file matching the user's requested workflow:

- **Paid Channel Audits & Hygiene (Workbooks 1-5, 7-9)** → references/paid-audit-workbooks.md
- **Outbound, Growth Pods & Media Planning (Workbooks 6, 10-16)** → references/growth-ops-and-planning-workbooks.md

| # | Playbook | Platforms | Primary Diagnostic / Output |
|---|---|---|---|
| 1 | Meta ASC Dark Pool Teardown | Meta Ads | Spend concentration (>70% on #1 ad) & net-new vs existing-customer CPA |
| 2 | Google PMax Brand Shield | Google Ads | Brand vs non-brand ROAS split, zombie asset groups, brand exclusions |
| 3 | B2B Synthetic Intent Filter | LinkedIn, Meta, Google | Personal/disposable email share, Audience Network bleed, true CPQL |
| 4 | Creative Fatigue & CPM Spike | Meta, TikTok | 7d vs 30d CTR decay (>=25%) or frequency >3.8 + 3 replacement hooks |
| 5 | Cross-Platform Budget Bleed | Google, Meta, LinkedIn, TikTok | Marginal CPA / ROAS comparison & <=20% budget reallocation matrix |
| 6 | B2B Cold Outbound Engine | Secondary Outbound Fleet | 8+ secondary inbox health, ICP gate, anti-slop copy & suppression check |
| 7 | Single-Truth Attribution | Google, Meta, CRM | Vanity pixel audit, click-ID persistence, offline conversion promotion |
| 8 | 4-Tier Search Hygiene Shield | Google Search | 4-tier negative keyword classification (`EXACT`/`PHRASE`) for >=$25 bleed |
| 9 | Behavioral Health Media Engine | Google, Meta | Crisis night-window coverage, VOB/call conversions, state/Medicaid negatives |
| 10 | 6-Stage Full-Funnel Growth Pod | Cross-Platform | CAPI EMQ (>=8.2), lander match, TOF/sandbox/retargeting topology |
| 11 | Creative Hit-Rate Testing | Meta, TikTok | 15-20% ABO sandbox, 3x CPA gate (Hook >=32%, Hold >=18%, CTR >=1.5%) |
| 12 | CRM Pipeline Smart Bidding | Google, Meta, CRM | Click-ID capture, stage value mapping, OCT/CAPI upload & tROAS gate |
| 13 | Event & Launch Velocity Flight | Cross-Platform | T-30/T-14/T-7/T-0 pacing split, surge dayparts, post-event pause gate |
| 14 | Digital Media & GTM Strategy SOW | Document + 4-Tab Table | `digital_media_strategy_sow` + `gtm_strategy_and_sow` vetted SOW |
| 15 | Executive Multi-Tab Media Plan | 4-Tab Workbook | `executive_media_plan` with vetted CPC/CPM rates & `=SUM` formulas |
| 16 | Campaign Trafficking Workbook | 3-Tab Workbook | `campaign_trafficking_inputs` consistent/variable inputs & copy checks |

## Execution Workflow

1. **Select Workbook & Verify Data Sufficiency**:
   - Read the matching section in references/paid-audit-workbooks.md or references/growth-ops-and-planning-workbooks.md.
   - Call `list_connected_accounts` and inspect campaign bidding config (`bidding_strategy_type`, primary conversion action) before pulling performance metrics.
   - **Validation Checkpoint**: Confirm lookback volume meets the workbook's minimum data gate and exclude incomplete attribution-lag days (last 24-48h) before calling a campaign unprofitable.

2. **Run Grounded Diagnostic or Benchmark Research**:
   - For audit workbooks (1-13), pull live platform metrics and cross-check conversion tracking health (`get_pixel_health`) before recommending pauses or budget cuts on 0-conversion spend.
   - For planning workbooks (14-16), vet live demand and rates via `get_keyword_data`, `expand_keywords`, `benchmark_ppc_budgets`, `search_stackadapt_inventory`, and `search_stackadapt_audiences` before populating cells.

3. **Generate Structured Deliverable & Verify Parity**:
   - Present audit findings in a concise before/after markdown table showing current state, quantified waste or gap, and proposed action with exact campaign/ad-group IDs.
   - When writing multi-tab documents or tables via `project_artifact_edit` (`document.apply_template` or `table.apply_template`), immediately call `project_artifact_read` to verify zero formula errors and 1:1 numerical parity with your chat summary.

4. **Human Approval Gate (Mandatory)**:
   - Stop after presenting the diagnostic table or trafficking plan and ask for explicit user confirmation before executing any budget shift, campaign pause, negative keyword addition, conversion-goal change, or outbound launch.

5. **Post-Approval Execution & Readback**:
   - After user approval, apply changes one platform at a time (staging new campaigns `PAUSED` unless live launch was explicitly requested) and run a follow-up read (`list_campaigns` or platform structure read) to confirm the target state persisted.

## Error Recovery & Fallbacks

- **Empty or Partial Platform Metrics**: Do not report `0` spend or `0` campaigns on API errors or unselected accounts. Verify the top-nav account selector and connection status; if an insight endpoint (such as PMax search term categories) is unavailable due to low volume, state the limitation explicitly and audit asset-group spend and placement exclusions instead.
- **Tracking Failure Masking Performance**: If `get_pixel_health` shows broken pixel/CAPI delivery (`EMQ < 8.2` or 0 recent deliveries despite clicks), block budget-cut and pause recommendations and switch to Workbook 7 / `conversion-health` remediation first.
- **Benchmark Sparse Results**: When niche B2B keywords return zero search volume in `get_keyword_data`, expand to adjacent category terms via `expand_keywords` and label modeled vs direct rate-card rows in Tab 4.

## Example: Running Workbook 8 (4-Tier Search Hygiene Shield)

**User request**: *"Run the negative keyword hygiene playbook on our Google Ads Search campaigns."*

1. Call `list_connected_accounts` to confirm the active Google Ads customer ID, then pull 30-day search term performance and active positive keywords.
2. Classify wasted queries:
   - Tier 1 (`free`, `jobs`, `pdf`): 14 queries, `$184.20` spend, `0` conversions → propose `[exact]` / `"phrase"` negatives.
   - Tier 2 (`>=$25` spend, `0` conversions): 6 queries, `$246.50` spend, `0` conversions → verify pixel health is green, check zero positive-keyword conflict.
   - Tier 3 (brand terms in non-brand Search): 3 queries, `$92.00` spend → propose campaign-level `[exact]` brand negatives.
3. Output a summary table totaling `$522.70` in 30-day recoverable spend with exact campaign IDs, match types, and terms, then ask: *"Approve applying these 23 negative keywords (`PHRASE`/`EXACT`) to the listed campaigns?"*
