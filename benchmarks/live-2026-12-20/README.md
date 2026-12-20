# Live Ad MCP Benchmark (December 20, 2026)

**Synter MCP (`ads-core`) uses up to 42.7× fewer LLM tokens than stitching official publisher MCPs for cross-channel reporting, and 20.4× fewer tokens than Meta's official MCP for building a paused campaign — while completing Google, Meta, and Microsoft campaign builds that read-only official and open-source servers fail or hallucinate on.**

Every number in this report comes from **20 live runs executed on December 20, 2026** against real advertising accounts (`Synter Media AI` — Google Ads `8352824615`, Meta Ads `25935306396076686`, TikTok Ads `7596934256698327056`, and Microsoft Advertising `187203422`), using the exact same LLM (`gemini-3-flash-preview`, `temperature=0.0`) and **pure LLM inference cost only** (zero software subscription fees included).

Every redacted trace, exact tool call, exact Gemini API `usageMetadata` token count, and the standalone reproduction script are included in this directory so any engineer can verify the results on their own accounts.

![Live Ad MCP Token & Pure LLM Cost Benchmark](chart.svg)

---

## 1. Live Schema Audit (`tools/list` Payload Measured Live)

Before a model calls a single tool, every MCP server injects its `tools/list` JSON schema into the prompt on every turn. Measured directly from live `tools/list` responses on December 20, 2026:

| MCP Server | Type | Platforms | Tools Returned | Raw `tools/list` Bytes | Approx. Schema Tokens (~chars/4) |
|---|---|---|---:|---:|---:|
| **Google Ads Official MCP** (`googleads/google-ads-mcp`) | Publisher Native (OSS) | 1 (read + assets/labels) | 9 | 35,525 | ~8,881 |
| **Synter MCP (`?toolsets=ads-core`)** | Open/Hosted Operator | 30+ (read + write) | 36 | 66,258 | ~16,565 |
| **Pipeboard Meta MCP** (`pipeboard-co/meta-ads-mcp`) | Open Source (1,418★) | 1 (Meta read + write) | 35 | 100,196 | ~25,049 |
| **GoMarble OSS Meta MCP** (`gomarble-ai/facebook-ads-mcp-server`) | Open Source (374★) | 1 (Meta read-only) | 21 | 108,704 | ~27,176 |
| **Microsoft Official Hosted MCP** (`partner.api.bingads.microsoft.com`) | Publisher Native | 1 (Microsoft read-only) | 14 | 323,960 | ~80,990 |
| **TikTok Official MCP (layer)** (`.../tt-ads-mcp-layer`) | Publisher Native | 1 (TikTok read + write) | 48 | 340,942 | ~85,236 |
| **AdLoop OSS MCP** (`kLOsk/adloop`) | Open Source (316★) | 5 (Google/MSFT/Reddit/GA4) | 184 | 367,844 | ~91,961 |
| **Synter MCP (`?toolsets=all`, legacy default)** | Full Catalog | 30+ (all verticals) | 440 | 885,846 | ~221,462 |
| **TikTok Official MCP (flat)** (`.../tt-ads-mcp-flat`) | Publisher Native | 1 (TikTok read + write) | 382 | 1,466,601 | ~366,650 |
| **Meta Official Hosted MCP** (`mcp.facebook.com/ads`) | Publisher Native | 1 (Meta read + write) | 119 | 1,574,253 | ~393,563 |

**Why we included Synter `?toolsets=all` transparently:** Legacy Synter API keys without `?toolsets=ads-core` expose all 440 tools (~221K schema tokens), which increases single-query token burn 5.9× on Meta reporting (157,207 vs 26,854 tokens). Connecting with `?toolsets=ads-core` (36 tools + `search_actions`/`run_action` progressive router) is the recommended production mode.

---

## 2. Track A — Live 30-Day Performance Reporting (12 Live Runs)

All runs queried the exact window `2026-11-20` to `2026-12-19` on live accounts. Ground truth (independently matched to the penny across multiple servers):
- **Meta `25935306396076686`**: **$262.50 spend · 24,558 impressions · 579 clicks** across 6 campaigns (4 paused, 2 archived).
- **TikTok `7596934256698327056`**: **$119.24 spend · 8,575 impressions · 853 clicks** across 2 campaigns with delivery (`DISABLE`).
- **Microsoft `187203422`**: **$0.00 spend · 0 impressions · 0 clicks** (2 active campaigns).
- **Combined 3-Channel Total**: **$381.74 spend · 33,133 impressions · 1,432 clicks**.

Pure LLM cost is shown at **Gemini 3 Flash list rates** ($0.50/MTok input, $3.00/MTok output+thinking) and **Claude Sonnet 5 equivalent rates** ($2.00/MTok input, $10.00/MTok output+thinking — matching Skai's published benchmark pricing).

| Task | Contender | Tools | Turns / Calls | Tool Errors | Exact Total Tokens | Pure LLM Cost (Gemini 3 Flash) | Pure LLM Cost (Sonnet 5 eq.) | Latency | Audited Result |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **3-Channel Unified Report** | **Synter MCP (`ads-core`)** | 36 | 2 / 3 | 0 | **18,778** | **$0.0125** | **$0.0475** | **17.2s** | **PASS** — exact $381.74 / 33,133 / 1,432 |
| **3-Channel Unified Report** | **3 Official Publisher MCPs Stitched** | 181 | 3 / 4 | 0 | **802,675** *(42.7×)* | **$0.4064** *(32.5×)* | **$1.6217** *(34.1×)* | 32.3s | **PASS** — exact $381.74 / 33,133 / 1,432 |
| **TikTok 30-Day Report** | **Synter MCP (`ads-core`)** | 36 | 3 / 2 | 0 | **26,803** | **$0.0163** | **$0.0629** | **11.2s** | **PASS** — exact $119.24 / 8,575 / 853, exact status `DISABLE` |
| **TikTok 30-Day Report** | **TikTok Official MCP (layer)** | 48 | 7 / 6 | **1** | **624,846** *(23.3×)* | **$0.3187** | **$1.2699** | 26.8s | **PASS w/ error** — `campaign_get` erred, 56 KB `tool_list`, relabeled `DISABLE` as `PAUSED` |
| **TikTok 30-Day Report** | **TikTok Official MCP (flat)** | 382 | 4 / 3 | 0 | **1,367,909** *(51.0×)* | **$0.6882** | **$2.7495** | 24.0s | **PASS** — 1.37M tokens for a single 2-campaign report |
| **Meta 30-Day Report** | **GoMarble OSS Meta MCP** *(read-only)* | 21 | 3 / 4 | 0 | **26,453** | **$0.0176** | **$0.0669** | **10.8s** | **PASS** — exact 6/6 campaigns, $262.50 / 579 |
| **Meta 30-Day Report** | **Synter MCP (`ads-core`)** *(30+ platforms)* | 36 | 3 / 2 | 0 | **26,854** | **$0.0174** | **$0.0663** | 15.6s | **PASS** — exact 6/6 campaigns, $262.50 / 579 (lower cost than GoMarble OSS) |
| **Meta 30-Day Report** | **Pipeboard Meta MCP** *(1,418★ OSS)* | 35 | 4 / 5 | 0 | **58,547** *(2.2×)* | **$0.0334** | **$0.1304** | 14.1s | **PASS** — exact 6/6 campaigns, $262.50 / 579 |
| **Meta 30-Day Report** | **Synter MCP (`all`, legacy)** | 440 | 2 / 1 | 0 | **157,207** *(5.9×)* | **$0.0818** | **$0.3245** | 15.0s | **PARTIAL** — exact $262.50 / 579, omitted archived status on 2 rows |
| **Meta 30-Day Report** | **Meta Official Hosted MCP** | 119 | 4 / 4 | 0 | **644,723** *(24.0×)* | **$0.3306** | **$1.3159** | 32.2s | **PARTIAL** — **missed 2 archived campaigns ($69.55 = 26.5% of spend)**; rows summed to $192.95 vs $262.50 total |
| **Microsoft 30-Day Report** | **Synter MCP (`ads-core`)** | 36 | 3 / 2 | 0 | **21,147** | **$0.0132** | **$0.0507** | **16.1s** | **PASS** — exact $0.00 / 2 active campaigns with IDs |
| **Microsoft 30-Day Report** | **Microsoft Official Hosted MCP** | 14 | 4 / 3 | 0 | **144,655** *(6.8×)* | **$0.0776** | **$0.3063** | 17.7s | **PASS** — exact $0.00 / 2 active campaigns |

---

## 3. Track B — Live End-to-End PAUSED Campaign Builds (8 Live Runs, Zero Spend)

| Task | Contender | Tools | Turns / Calls | Errors / Hallucinations | Exact Total Tokens | Pure LLM Cost (Gemini 3 Flash) | Pure LLM Cost (Sonnet 5 eq.) | Audited Outcome |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Meta PAUSED Build** | **Synter MCP (`ads-core`)** | 36 | 5 / 4 | **0** | **39,280** | **$0.0239** | **$0.0923** | **PASS (Staged Plan #323 + Preflight)** — 1 campaign + 1 ad set PAUSED *(see caveat below)* |
| **Meta PAUSED Build** | **Meta Official Hosted MCP** | 119 | 5 / 4 | **1** (`-32602` arg error) | **800,145** *(20.4×)* | **$0.4056** *(17.0×)* | **$1.6178** *(17.5×)* | **PASS (Meta Draft `120254923344170785`)** — flagged Meta account DISABLED |
| **Meta PAUSED Build** | **Pipeboard Meta MCP** | 35 | 3 / 2 | 1 (HTTP 400) | **34,801** | **$0.0199** | **$0.0775** | **BLOCKED** — direct Graph API rejected disabled account; no draft-staging layer |
| **Meta PAUSED Build** | **GoMarble OSS Meta MCP** | 21 | 2 / 1 | **1 hallucinated tool** | **16,504** | **$0.0120** | **$0.0449** | **UNSUPPORTED (Read-Only)** — LLM hallucinated `create_campaign` before refusing |
| **Google Search PAUSED Build** | **Synter MCP (`ads-core`)** | 36 | 7 / 10 | **0** | **63,205** | **$0.0386** | **$0.1487** | **PASS (Staged Plan #321 + Preflight)** — campaign, ad group, 3 exact kw, 2 negatives, 5-headline RSA |
| **Google Search PAUSED Build** | **Google Ads Official MCP** | 9 | 6 / 5 | **5 (3× hallucinated tools)** | **41,843** | **$0.0254** | **$0.0979** | **UNSUPPORTED** — no campaign write tools; LLM hallucinated `campaigns_manage_budgets` 3× |
| **Microsoft Search PAUSED Build** | **Synter MCP (`ads-core`)** | 36 | 4 / 7 | **0** | **34,948** | **$0.0236** | **$0.0896** | **PASS (Staged Plan #322 + Preflight)** — campaign, ad group, 2 exact kw, RSA |
| **Microsoft Search PAUSED Build** | **Microsoft Official Hosted MCP** | 14 | 1 / 0 | **0** | **31,581** | **$0.0172** | **$0.0678** | **UNSUPPORTED (Read-Only)** — cleanly refused in 1 turn |

---

## 4. Side-by-Side Worked Examples (Exact Prompt → Tool Trace → Result)

### Example 1: Cross-Channel 3-Platform Performance Report

**Exact Prompt (identical for both contenders):**
> `Give me a unified 30-day performance report (2026-11-20 to 2026-12-19) across three of my active Synter ad accounts: Meta Ads 25935306396076686, TikTok Ads 7596934256698327056, and Microsoft Advertising 187203422. Provide exact spend, impressions, and clicks per platform and the combined total across all three.`

- **Synter MCP (`ads-core`, 1 server, 36 tools)** ([raw trace](traces/report_cross_channel_30d__synter-ads-core.json)):
  - **Turn 1:** Called `get_performance(platform="meta", ...)`, `get_performance(platform="tiktok", ...)`, `get_performance(platform="microsoft", ...)` in parallel (3 calls, 0 errors).
  - **Turn 2:** Returned exact blended table: **Meta $262.50 / 24,558 / 579 · TikTok $119.24 / 8,575 / 853 · Microsoft $0.00 / 0 / 0 · Total $381.74 / 33,133 / 1,432**.
  - **Measured Cost:** **18,778 total tokens** (`17,537` input, `563` output, `678` thoughts) = **$0.0125** (Gemini 3 Flash) / **$0.0475** (Sonnet 5 eq.) in **17.2s**.

- **3 Official Publisher MCPs Stitched (Meta 119 + TikTok Layer 48 + Microsoft 14 = 181 tools)** ([raw trace](traces/report_cross_channel_30d__official-publishers-stitched.json)):
  - **Turn 1–2:** Called `ads_get_ad_entities`, `report_integrated_get`, `get_accounts`, `offer_report` across 3 separate connections (4 calls, 0 errors).
  - **Turn 3:** Returned the exact same blended table: **$381.74 / 33,133 / 1,432**.
  - **Measured Cost:** **802,675 total tokens** (`800,637` input, `1,008` output, `1,030` thoughts) = **$0.4064** (Gemini 3 Flash) / **$1.6217** (Sonnet 5 eq.) in **32.3s** (**42.7× more tokens**).

### Example 2: End-to-End PAUSED Campaign Build (Meta Ads)

**Exact Prompt (identical for all 4 contenders):**
> `Create a PAUSED Meta Ads Traffic campaign in ad account 25935306396076686 named '[SYNTER-BENCH-DEC20] Meta Traffic Test' with a $10/day daily budget, targeting United States adults ages 25-54, with 1 PAUSED ad set. Keep everything strictly PAUSED (zero spend). If your tool uses a campaign plan / approval flow, stage the complete plan and run preflight (do not activate or spend money). Return the exact created campaign ID or plan ID and status.`

- **Synter MCP (`ads-core`)** ([raw trace](traces/build_meta_paused__synter-ads-core.json)):
  - **Calls:** `create_campaign_plan` → `upsert_plan_entity` (campaign) → `upsert_plan_entity` (ad set) → `run_launch_preflight` (4 calls, 0 errors).
  - **Result:** Staged Plan #323 (`PAUSED`, preflight passed) in **39,280 tokens ($0.0239 / $0.0923 Sonnet 5 eq.)**.
- **Meta Official Hosted MCP (`mcp.facebook.com/ads`)** ([raw trace](traces/build_meta_paused__meta-official.json)):
  - **Calls:** `ads_get_ad_accounts` (erred `-32602`: unknown argument `ad_account_id`) → `ads_get_ad_accounts` → `ads_create_campaign` → `ads_create_ad_set` (4 calls, 1 error).
  - **Result:** Created Meta Draft `120254923344170785` and flagged account `25935306396076686` as DISABLED — burned **800,145 tokens ($0.4056 / $1.6178 Sonnet 5 eq., 20.4× Synter)**.
- **GoMarble OSS Meta MCP (`gomarble-ai/facebook-ads-mcp-server`)** ([raw trace](traces/build_meta_paused__gomarble-oss-meta.json)):
  - **Calls:** Model hallucinated `create_campaign` → `Unknown tool: create_campaign` → refused (read-only).

---

## 5. Honest Caveats & Methodology Notes

1. **Draft-first staging vs. direct provider drafts:** On `build_meta_paused`, Synter staged Plan #323 inside Synter's Campaign IDE before provider submission (where `run_launch_preflight` did not flag that Meta account `25935306396076686` is currently DISABLED in Meta Ads Manager — a real product gap we are fixing). Meta Official MCP created a provider-side DRAFT and surfaced the disabled status; Pipeboard hit HTTP 400 directly on Graph API.
2. **Why closed enterprise MCPs (Skai, GoMarble Hosted, Ryze Hosted, Optmyzr, Madgicx) are not in the live score table:** All require closed vendor logins or enterprise contracts and returned `HTTP 401` on public probe. Rather than guessing or extrapolating unverified numbers, this live benchmark tests **only official publisher MCPs, open-source MCPs, and Synter** that any reader can independently run. For reference, Skai's own published reporting benchmark ([mcp-guides.skai.io/efficiency/benchmark](https://mcp-guides.skai.io/efficiency/benchmark), August 2026) reports **6k–76k tokens per single reporting query** (~$0.34/query at baseline on Claude Sonnet 5) on its Reporting Connector; Synter completed our 3-platform cross-channel report in **18,778 total tokens** ($0.0475 at the same Sonnet 5 token pricing).
3. **Zero subscription fees:** All dollar figures measure **pure LLM inference tokens only**, without mixing in SaaS contract fees.

---

## 6. Reproduce This Benchmark Yourself

```bash
export GEMINI_API_KEY="your-gemini-api-key"
export SYNTER_API_KEY="your-synter-api-key"
export META_ACCESS_TOKEN="your-meta-access-token"
export META_ACCOUNT_ID="your-meta-ad-account-id"

python3 benchmarks/live-2026-12-20/run_benchmark.py --out ./my-live-results
```

Machine-readable outputs from our December 20, 2026 run are committed alongside this README in [`results.csv`](results.csv), [`results.json`](results.json), and [`traces/`](traces/).

---

**Bottom line:** Synter MCP (`ads-core`) delivers 100% accurate cross-channel reporting at up to **42.7× fewer tokens** than stitching official publisher MCPs, builds staged PAUSED campaigns across Google, Meta, and Microsoft where official read-only and OSS servers fail or hallucinate tools, and proves every single number in the open with reproducible traces.
