# Growth Operations, Outbound & Media Planning Workbooks (Workbooks 6, 10-16)

Execution checklists, validation checkpoints, and artifact-parity rules for outbound, full-funnel pods, creative testing, offline bidding, and executive media plans.

---

## Workbook 6: B2B Cold Outbound Engine
**Domain Safety Invariant**: Never configure or send cold outbound from primary corporate root domains; strictly require isolated secondary domains with verified SPF, DKIM, DMARC, and 301 redirect to the canonical brand domain.

1. **Sender Fleet Check**: Verify 8+ secondary sending inboxes are active with bounce rate < 2%. If any inbox shows bounce spikes or DNS auth failure, quarantine that inbox before staging sends.
2. **ICP Gate**: Restrict prospect cohorts strictly to executive and technical buyers (Growth Engineers, CFOs, CTOs, CEOs/Founders); strip personal emails and non-buyer tactical roles.
3. **Anti-Slop Copy Gate**: Validate sequence steps have 0 em-dashes, <= 90 words per email, concrete proof metrics, internal-camo subject lines (< 50 chars, 2-3 lowercase words, no fake `Re:`), and 0 calendar-time asks in Step 1.
4. **Pacing & Suppression**: Enforce Monday-Friday `08:30-17:30` recipient-window scheduling, <= 25 sends/domain/day, and 100% suppression against existing CRM customers, open deals, and DNC lists.
5. Present the preflight summary table and wait for explicit approval before activating any sequence.

---

## Workbook 10: 6-Stage Full-Funnel Growth Pod Setup

1. **Stage 1 (Signal Check)**: Verify Meta CAPI Event Match Quality (EMQ >= 8.2 target) and Google Enhanced Conversions diagnostics. **Stop/Fix Gate**: If EMQ < 8.2 or primary pixel events fail delivery, remediate server-side hashing (`em`, `ph`, `fbc`, `fbp`, `external_id`) before scaling TOF spend.
2. **Stage 2 (Landing Page Match)**: Audit destination URLs for 1:1 headline match, UTM preservation, and removal of header-navigation leaks.
3. **Stage 3 (Media Topology)**: Draft campaign architecture across TOF Consolidated prospecting, isolated R&D creative sandbox (15-20% budget cap), windowed retargeting (`7d` / `14d` / `30d`), and Brand Defense with Customer Match exclusions.
4. **Stage 4 (Creative Matrix)**: Map modular hooks and formats against historical hit-rate benchmarks.
5. **Stage 5 (Anomaly Guardrails)**: Propose alert/pause thresholds (`CPA > 3.0x target`, `spend >= 2.5x target CPA with 0 conversions` after confirming pixel health).
6. **Stage 6 (CRM Loop)**: Verify offline conversion stage sync before recommending value-based bidding.

---

## Workbook 11: Creative Hit-Rate Testing Pipeline

1. Design an isolated ABO creative testing sandbox capped at 15-20% of total channel budget so unvetted concepts do not destabilize core scaling campaigns.
2. Plan variants across 5 distinct angles: Pain-Agitation, Social Proof/PR, Speed/Zero Friction, Economic Reality, and Scenario Trigger.
3. **Evaluation Checkpoint**: Evaluate each variant only after it reaches >= 3x target CPA spend (or statistically meaningful impression floor):
   - 3-second Thumbstop / Hook Rate >= 32%
   - Hold Rate >= 18%
   - Outbound CTR >= 1.5%
4. Propose graduating passing winners into the scaling campaign using existing Post IDs to preserve social proof, with Bid Cap / Cost Cap guardrails (~1.15x target CPA) subject to human approval.
5. Flag fatigued or non-graduating variants for pause and hook-iteration branching.

---

## Workbook 12: CRM Pipeline Smart Bidding Integration

1. Verify landing pages persist first-party click IDs (`gclid`, `fbclid`, `msclkid`, `li_fat_id`) into hidden form fields and CRM contact/deal records.
2. Map deterministic CRM stage values (e.g., MQL, SQL/VOB, Closed-Won) based on historical stage-to-close conversion rates and average contract value.
3. Validate offline upload payloads (SHA-256 normalized PII, event timestamps after click time, currency codes, and deduplication `event_id` / `order_id`).
4. **Volume Checkpoint**: Keep campaigns on Target CPA / Maximize Conversions until verified Closed-Won / SQL offline uploads exceed >= 30 events in 30 days; only then propose migrating to Target ROAS / Maximize Conversion Value.

---

## Workbook 13: Event & Launch Velocity Flight Architecture

1. Allocate total launch budget across 4 dated phases:
   - `T-30` Build-Up: 20%
   - `T-14` Early Access: 25%
   - `T-7` Final Sprint: 45%
   - `T-0` Wind-Down: 10%
2. Draft countdown RSA / social urgency variants with static fallback text when dynamic countdowns expire.
3. Concentrate peak daypart schedules (`12:00-14:00` and `19:00-23:00` target timezone) and cap bids at <= 1.25x target CPA during surge windows.
4. Define explicit post-event pause schedules (`end_date` or scheduled pause rule) so event ads never spend past the event start time.

---

## Workbook 14: Digital Media & GTM Campaign Strategy SOW

1. Vet live keyword demand and channel CPC/CPM benchmarks first via `get_keyword_data`, `expand_keywords`, and `benchmark_ppc_budgets` (if a benchmark tool returns empty data for niche terms, broaden seed terms and label estimates explicitly).
2. Create the strategy document via `project_artifact_edit` with `document.apply_template` (`templateId: "digital_media_strategy_sow"`).
3. Create the 4-tab workbook via `project_artifact_edit` with `table.apply_template` (`templateId: "gtm_strategy_and_sow"`):
   - Tab 1: `GTM Strategy Briefs (x2)` (Enterprise & Self-Serve)
   - Tab 2: `Content BOM & Buyer Journeys`
   - Tab 3: `3-Month Execution & Deliverables`
   - Tab 4: `SOW Services & Billing Schedule`
4. **Parity Checkpoint**: Read back saved artifacts via `project_artifact_read` and confirm 1:1 numerical parity with the chat summary before presenting.

---

## Workbook 15: Executive Multi-Tab Media Plan

1. Vet live CPC, CPM, CTR, and audience reach using `get_keyword_data`, `expand_keywords`, `benchmark_ppc_budgets`, `search_stackadapt_inventory`, and `search_stackadapt_audiences`.
2. Build the 4-tab workbook via `project_artifact_edit` with `table.apply_template` (`templateId: "executive_media_plan"`):
   - Tab 1: `MP Summary with Options` (Moderate vs Aggressive using `=SUM` and `=ROUND` formulas)
   - Tab 2: `Option 1 Detailed Breakout` (Platform, Funnel Stage, Geo, Audience, Bid Model, Budget, Vetted Rate, Est. Impr, Est. Clicks, Est. Leads, Est. CPL)
   - Tab 3: `Media Split by Channel+Geo` (regional allocation and monthly pacing)
   - Tab 4: `Vetted Inventory & Rate Card` (rate sources, keyword volume, and audience reach)
3. **Parity Checkpoint**: Call `project_artifact_read` on every tab; verify zero `#REF!` / `#DIV/0!` formula errors and exact 1:1 parity between saved table totals and your chat readout.

---

## Workbook 16: Enterprise Campaign Trafficking & Ad Copy Workbook

1. Apply the 3-tab trafficking template via `project_artifact_edit` with `table.apply_template` (`templateId: "campaign_trafficking_inputs"`):
   - Tab 1: `Campaign Inputs - Consistent` (Campaign ID, Initiative, Flight Dates, Objective, Primary KPI, Attribution Window, Brand Safety Tier, UTM Taxonomy)
   - Tab 2: `Campaign Inputs - Variable` (Line Item ID, Channel, Publisher, Placement, Audience Segment, Geo, Device, Buying Model, Vetted Rate, Planned Spend, Est. Impressions, Est. Clicks)
   - Tab 3: `Ad Copy Sheet` (Ad ID, Channel, Tactic, Placement Size/Format, Headline 1, Headline 2, Primary Copy/Description, CTA Button, Display URL, Destination URL, Character Check)
2. Populate vetted CPC/CPM rates from `get_keyword_data` and `benchmark_ppc_budgets` with `=SUM(...)` budget rollups and verify every headline/description passes per-channel character limits.
3. **Parity Checkpoint**: Read back via `project_artifact_read` and echo the exact trafficking summary for operator sign-off before any campaign build begins.
