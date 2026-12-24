---
name: dv360-sdf-bulk-ops
description: "Prepare, validate, and audit DV360 Structured Data Files (SDF v7) for high-volume batch line-item, IO, budget, and targeting updates. Use when the user asks to batch-edit hundreds of DV360 line items, format SDF v7 CSV sheets, attach creatives in bulk, or avoid 10 QPS REST limits; do not use for single campaign or IO updates (use dv360-mcp)."
---

# DV360 Structured Data Files (SDF v7) Bulk Operations

Generate, transform, and preflight-validate DV360 Structured Data Files (**SDF v7** CSV/ZIP) for high-volume campaign, insertion-order, line-item, targeting, and creative-assignment updates that exceed the 10 QPS DV360 REST API limit or lack REST creative-attach endpoints.

## Prerequisites & Inputs

1. **Baseline SDF export**: Always start from a fresh DV360 SDF v7 export (`Campaigns.csv`, `InsertionOrders.csv`, `LineItems.csv`, `AdGroups.csv` / creative assignments) downloaded from the target Advertiser ID so existing entity IDs, timestamps, and untouched columns stay intact. If no baseline CSV is provided for an edit task, ask the user to upload the current SDF export before generating update rows.
2. **ExplicitSDF v7 version parity**: Confirm the header row matches DV360 SDF `v7` (or the advertiser's declared partner SDF version) - mixing v6 and v7 column names fails DV360's upload validator.

---

## Execution Workflow

### Step 1: Parse & Inventory Baseline SDF Files
Inspect uploaded CSV headers, row counts, `Partner ID` / `Advertiser ID` consistency, and entity relationships:
- **New creates**: Leave the entity's primary ID column (`Campaign Id`, `Io Id`, `Line Item Id`) **blank** (or temporary `ext_...` reference key when linking parent-child rows in one multi-file ZIP upload).
- **In-place updates**: Preserve the exact numeric `Io Id` / `Line Item Id` and populate `Action` (or omit removed columns) per DV360 SDF v7 rules.

### Step 2: Apply Safe Status, Budget & Formatting Rules
1. **Non-serving default on new rows**: Set `Status` to `Paused` on new Campaign rows and `Draft` on new Insertion Order and Line Item rows unless the user explicitly approved live activation.
2. **Semicolon list delimiters**: DV360 SDF list columns (e.g. `Geography Targeting - Include`, `Creative Assignments`, `Inventory Source Targeting - Include`, `Budget Segments`) require **trailing semicolons** (`12345;67890;`) - missing trailing semicolons reject the row on upload.
3. **Currency & date precision**: Verify whether the specific SDF v7 column uses standard currency decimals (`25000.00`) vs micros, and format all SDF dates strictly as `MM/DD/YYYY HH:MM:SS` (or exact column spec from the baseline export).
4. **Competitor & audience isolation**: Keep competitor intent/domain lists on separate Line Item rows rather than merging into prospecting rows.

### Step 3: Run Pre-Upload Validation Gate
Before handing back any CSV/ZIP, programmatically check every row for:
- Zero orphaned `Campaign Id` / `Io Id` foreign keys.
- Exact header column order matching the baseline SDF v7 export.
- Valid semicolon-terminated list syntax (`value1;value2;`).
- Budget segment sum on `InsertionOrders.csv` >= allocated line-item `Budget Amount` caps, with zero accidental `1,000,000x` unit errors.
- No unexpected `Active` transitions on previously `Paused` or `Draft` rows.

### Step 4: Output Reviewable Diff & Upload Instructions
Deliver the validated SDF CSV(s) alongside a row-by-row summary diff, instruct the operator to upload in **DV360 UI -> Campaign -> Actions -> Upload Structured Data Files**, inspect DV360's preview result file before committing, and read back post-upload status via `dv360-mcp` (`dv360_list_insertion_orders` / `dv360_list_line_items`).

---

## Safety Gates & Error Recovery

- **Human upload & preview gate**: SDF files modify up to thousands of live entities in one batch. Always deliver non-serving (`Draft`/`Paused`) defaults on net-new rows and require human review of the diff summary before uploading in DV360.
- **Upload error recovery**: If DV360 returns a partial-failure SDF error CSV, filter **only** the rejected rows (`Error Message` column non-empty), fix the specific column constraint, and re-upload **only** the failed subset - never re-upload blank-ID create rows that already succeeded (causes duplicate line items).

## Outputs & Example

Deliverable: (1) Validated SDF v7 CSV file(s), (2) Pre-flight Validation Summary (`rows_checked`, `creates`, `updates`, `total_io_budget_delta`, `status_check`), and (3) DV360 Upload & Readback Checklist.

**Example - Bulk-Attaching 2 Creatives & Updating CPM Bids Across 40 Draft CTV Line Items:**
- Input: Baseline `LineItems.csv` (`40` rows, `Status = Draft`).
- Transformation: Set `Bid Strategy Value = 24.00`, `Creative Assignments = cr_101;cr_102;` (preserving trailing `;`), keep `Status = Draft`, verify all 40 `Io Id` references match `InsertionOrders.csv`.
- Output: Validated `LineItems_v7_updated.csv` + diff table (`40 updates, 0 Active flips`) ready for DV360 SDF upload preview.
