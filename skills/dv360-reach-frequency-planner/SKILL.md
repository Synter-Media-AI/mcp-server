---
name: dv360-reach-frequency-planner
description: "Plan DV360 programmatic CTV, OTT, online video, and display reach, IO-level frequency caps, cross-publisher deduplication, and budgets. Use when the user asks to model DV360 reach and frequency, set CTV Hulu or Disney+ DRAX frequency caps, or prevent cross-publisher ad fatigue; do not use for live DV360 API mutations (use dv360-mcp) or SDF file uploads (use dv360-sdf-bulk-ops)."
---

# DV360 Reach & Frequency Planner

Design programmatic reach, frequency-cap hierarchies, cross-publisher deduplication architectures, and CTV/OLV/Display budget splits for Display & Video 360 flights (including Hulu, Disney+, ESPN+, Paramount+, Peacock, and YouTube).

## Prerequisites & Inputs

Confirm before modeling a plan (ask concisely if missing, or state explicit planning assumptions):
1. **Flight parameters**: Total media budget, start/end dates (`YYYY-MM-DD`), target geographies/DMAs, and target audience size or household universe.
2. **Inventory mix**: CTV/OTT (e.g. Disney DRAX Direct, PMP deals, open exchange), Online Video (OLV), YouTube, and Display/Native.
3. **Historical CPM baseline** (if connected): Pull recent IO CPM and Active View benchmarks via `dv360-mcp` (`pull_dv360`) before relying on category benchmarks.

---

## Execution Workflow

### Step 1: Consolidate Under IO-Level Frequency Caps (Cross-Publisher Dedup)
Setting frequency caps only at the Line Item level allows the same household to be hit repeatedly across Hulu, Peacock, and open-exchange CTV line items. Always anchor deduplication at the **Campaign** and **Insertion Order** levels:

| Inventory Tier | Recommended Frequency Cap | Rationale |
|---|---|---|
| **CTV / Premium OTT** | `2` exposures / 24h **and** `4-5` / 7 days | Shared living-room screens suffer rapid ad fatigue on repeated streaming pods |
| **Online Video (OLV)** | `1-2` exposures / 24h (`3-4` / 7 days) | Balances ad recall against incremental unique reach |
| **Display / Native** | `3-5` exposures / day (`12-15` / 7 days) | Lower visual dwell time requires higher frequency for message recall |
| **Campaign Master Cap** | `8-12` total cross-format exposures / 7 days | Caps total household saturation across CTV + OLV + Display combined |

### Step 2: Structure Supply Path & Deal Isolation
1. **Direct CTV Deals (DRAX Direct / PG / PMP)**: Route Disney+/Hulu/ESPN+ through DV360 Deals (DRAX Direct) to remove intermediate SSP fees and secure pod priority.
2. **Line-Item Separation Under Shared IO**: Group CTV Publishers/Deals as distinct Line Items **inside one parent Insertion Order** so the IO-level frequency cap deduplicates impressions across Deal IDs while preserving per-publisher bid and pacing visibility.
3. **Competitor vs Prospecting Isolation**: Keep competitor intent/affinity line items separate from broad reach line items so higher conquest CPMs do not starve reach goals.

### Step 3: Compute Impressions, Unique Reach & Effective Frequency
For each channel tier, show explicit math (never hide assumptions):
- `Gross Impressions = (Allocated Budget / Assumed CPM) * 1,000`
- `Target Unique Households/Users = Gross Impressions / Planned Average Frequency`
- Flag diminishing-return saturation whenever `Target Unique Households > 65%` of addressable geo/audience inventory, shifting incremental dollars to untouched publishers or geographies instead of inflating frequency.

### Step 4: Stage Implementation Handoff
Present the complete Reach & Frequency Media Plan table for review. Only after explicit user approval, hand off non-serving (`PAUSED` campaign / `DRAFT` IO & line item) build execution to `dv360-mcp`.

---

## Safety Gates & Error Recovery

- **Planning-only boundary**: This skill models media plans and frequency architecture; it performs zero live API writes. Never activate DV360 budgets directly from a reach plan.
- **Cross-device & walled-garden caveats**: Explicitly note where household/cookie deduplication is partial (e.g., CTV IP/household graphs vs Safari mobile web without shared IDs, or YouTube line items vs third-party CTV deals) instead of claiming 100% deterministic deduplication.
- **Missing CPM data**: When workspace historical CPMs are unavailable, present a **Base / Conservative (high CPM) / Upside (low CPM)** range (`e.g. CTV $22-$32 CPM`, `OLV $12-$18 CPM`, `Display $3.50-$6.00 CPM`) labeled clearly as market estimates.

## Outputs & Example

Deliverable: **Reach & Frequency Flight Plan** (`io_structure`, `budget_split`, `cpm_range`, `gross_impressions`, `io_frequency_cap`, `estimated_unique_reach`, `dedup_caveats`).

**Example - `$100,000` 30-Day US CTV + OLV Brand Launch:**
- **Campaign (`PAUSED`)**: Master cap `8` impr / `7` days.
- **IO 1 - Premium CTV (`$70,000`, DRAX Direct + Peacock PMP)**: IO cap `4` impr / `7` days (`2` / day). At `$26` base CPM -> `2,692,307` impressions -> `~673k-790k` estimated unique CTV households at `3.4-4.0x` avg frequency.
- **IO 2 - OLV Retargeting & Reach (`$30,000`)**: IO cap `3` impr / `7` days. At `$14` base CPM -> `2,142,857` impressions -> `~714k` unique users.
- **Next step**: Review caps and CPM assumptions; approve to stage `PAUSED`/`DRAFT` entities via `dv360-mcp`.
