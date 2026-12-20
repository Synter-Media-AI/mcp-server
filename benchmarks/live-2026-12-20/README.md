# Live Ad MCP Benchmark (December 20, 2026 — 29 Live Runs, 13 Real MCP Servers)

**Synter MCP (`ads-core`) uses up to 42.7× fewer LLM tokens than stitching official publisher MCPs for cross-channel reporting, 2.4× fewer tokens than Google's own 9-tool official MCP on Google Ads reporting, 2.0×–2.7× fewer tokens than open-source Meta/TikTok servers, and 20.4× fewer tokens than Meta's official MCP for building a paused campaign — while the top two community Google Ads MCPs on GitHub (`cohnen/mcp-google-ads` 731★ and GoMarble OSS 147★) failed completely with 404 errors because both are hardcoded to sunset Google Ads API `v19`.**

Every number in this report comes from **29 live runs executed on December 20, 2026** against real advertising accounts (`Synter Media AI` — Google Ads `8352824615`, Meta Ads `25935306396076686`, TikTok Ads `7596934256698327056`, and Microsoft Advertising `187203422`), using the exact same LLM (`gemini-3-flash-preview`, `temperature=0.0`) and **pure LLM inference cost only** (zero software subscription fees included).

Every redacted trace ([`traces/`](traces/)), machine-readable summary ([`results.csv`](results.csv), [`results.json`](results.json)), and the standalone reproduction script ([`run_benchmark.py`](run_benchmark.py)) are committed here so anyone can verify every number on their own ad accounts.

![Live Ad MCP Token & Pure LLM Cost Benchmark](chart.svg)

---

## 1. Track A — Live 30-Day Performance Reporting (19 Live Runs)

All runs queried `2026-11-20` to `2026-12-19` on live accounts. Ground truth (independently matched to the penny across multiple working servers):
- **Google Ads `8352824615`**: **$737.11 spend · 846 clicks** (top 5 campaigns exact).
- **Meta Ads `25935306396076686`**: **$262.50 spend · 24,558 impressions · 579 clicks** across 6 campaigns (4 paused, 2 archived).
- **TikTok Ads `7596934256698327056`**: **$119.24 spend · 8,575 impressions · 853 clicks** across 2 active-spend campaigns (`DISABLE`).
- **Microsoft Ads `187203422`**: **$0.00 spend · 0 impressions · 0 clicks** (2 active campaigns).
- **Combined 3-Channel Total (Meta + TikTok + Microsoft)**: **$381.74 spend · 33,133 impressions · 1,432 clicks**.

Pure LLM cost shown at **Gemini 3 Flash list rates** ($0.50/MTok input, $3.00/MTok output+thinking) and **Claude Sonnet 5 equivalent rates** ($2.00/MTok input, $10.00/MTok output+thinking — matching Skai's published benchmark pricing).

| Task | Contender (Live Tested) | Tools | Turns / Calls | Errors | Exact Total Tokens | Pure LLM Cost (Gemini 3 Flash) | Pure LLM Cost (Sonnet 5 eq.) | Latency | Audited Verdict |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **3-Channel Unified** | **Synter MCP (`ads-core`)** | 36 | 2 / 3 | 0 | **18,778** | **$0.0125** | **$0.0475** | **17.2s** | **PASS** — exact $381.74 / 33,133 / 1,432 |
| **3-Channel Unified** | **3 Official Publisher MCPs Stitched** | 181 | 3 / 4 | 0 | **802,675** *(42.7×)* | **$0.4064** | **$1.6217** | 32.3s | **PASS** — exact $381.74 / 33,133 / 1,432 |
| **Google Ads 30d** | **Synter MCP (`ads-core`)** | 36 | 2 / 1 | 0 | **25,051** | **$0.0146** | **$0.0567** | 18.2s | **PASS** — exact $737.11 / 846 / top 5 in 1 call |
| **Google Ads 30d** | **Google Ads Official MCP** (`googleads/google-ads-mcp`, 1,331★) | 9 | 3 / 2 | 0 | **60,743** *(2.4×)* | **$0.0345** | **$0.1347** | 16.7s | **PASS** — exact $737.11 / 846; dumped 63 KB GAQL metadata first |
| **Google Ads 30d** | **`cohnen/mcp-google-ads`** (731★ OSS) | 12 | 5 / 4 | 0* | 24,530 | $0.0139 | $0.0544 | 11.5s | **FAIL (404 Sunset API v19)** — 0 data returned across 4 calls |
| **Google Ads 30d** | **GoMarble OSS Google Ads** (147★ OSS) | 3 | 4 / 3 | **3** | 9,708 | $0.0081 | $0.0298 | 21.4s | **FAIL (404 Sunset API v19)** — 3/3 calls errored, 0 data returned |
| **Meta Ads 30d** | **GoMarble OSS Meta** (374★, read-only) | 21 | 3 / 4 | 0 | **26,453** | **$0.0176** | **$0.0669** | **10.8s** | **PASS** — exact 6/6 campaigns, $262.50 / 579 |
| **Meta Ads 30d** | **Synter MCP (`ads-core`)** *(30+ platforms)* | 36 | 3 / 2 | 0 | **26,854** | **$0.0174** | **$0.0663** | 15.6s | **PASS** — exact 6/6 campaigns, $262.50 / 579 |
| **Meta Ads 30d** | **Pipeboard Meta OSS** (1,418★) | 35 | 4 / 5 | 0 | **58,547** *(2.2×)* | **$0.0334** | **$0.1304** | 14.1s | **PASS** — exact 6/6 campaigns, $262.50 / 579 |
| **Meta Ads 30d** | **KonQuest Meta OSS** (46★) | 57 | 5 / 5 | 0 | **69,197** *(2.6×)* | **$0.0390** | **$0.1518** | 16.6s | **HALLUCINATED CURRENCY** — reported USD account in Euros (`€81.46`) |
| **Meta Ads 30d** | **`mikusnuz/meta-ads-mcp`** (102★, Node) | 134 | 3 / 5 | 0 | **72,577** *(2.7×)* | **$0.0424** | **$0.1646** | 21.1s | **PASS** — exact 6/6 campaigns, $262.50 / 579 |
| **Meta Ads 30d** | **Synter MCP (`all`, legacy default)** | 440 | 2 / 1 | 0 | **157,207** *(5.9×)* | **$0.0818** | **$0.3245** | 15.0s | **PARTIAL** — exact totals, omitted archived status on 2 rows |
| **Meta Ads 30d** | **Meta Official Hosted MCP** | 119 | 4 / 4 | 0 | **644,723** *(24.0×)* | **$0.3306** | **$1.3159** | 32.2s | **PARTIAL** — **missed 2 archived campaigns ($69.55 = 26.5% of spend)** |
| **TikTok Ads 30d** | **Synter MCP (`ads-core`)** | 36 | 3 / 2 | 0 | **26,803** | **$0.0163** | **$0.0629** | **11.2s** | **PASS** — exact $119.24 / 8,575 / 853, exact status `DISABLE` |
| **TikTok Ads 30d** | **AdsMCP TikTok OSS** | 20 | 6 / 5 | 0 | **54,487** *(2.0×)* | **$0.0340** | **$0.1304** | 17.8s | **PASS** — exact $119.24, 6 turns / 5 calls |
| **TikTok Ads 30d** | **TikTok Official (layer)** | 48 | 7 / 6 | **1** | **624,846** *(23.3×)* | **$0.3187** | **$1.2699** | 26.8s | **PASS w/ err** — `campaign_get` erred, relabeled `DISABLE` as `PAUSED` |
| **TikTok Ads 30d** | **TikTok Official (flat)** | 382 | 4 / 3 | 0 | **1,367,909** *(51.0×)* | **$0.6882** | **$2.7495** | 24.0s | **PASS** — 1.37M tokens for 1 report |
| **Microsoft 30d** | **Synter MCP (`ads-core`)** | 36 | 3 / 2 | 0 | **21,147** | **$0.0132** | **$0.0507** | **16.1s** | **PASS** — exact $0.00 / 2 active campaigns with IDs |
| **Microsoft 30d** | **Microsoft Official Hosted** | 14 | 4 / 3 | 0 | **144,655** *(6.8×)* | **$0.0776** | **$0.3063** | 17.7s | **PASS** — exact $0.00 / 2 active campaigns |

*\*`cohnen/mcp-google-ads` returned HTTP 404 inside non-`isError` text strings across all 4 tool calls.*

---

## 2. Track B — Live End-to-End PAUSED Campaign Builds (10 Live Runs, Zero Spend)

| Task | Contender (Live Tested) | Tools | Turns / Calls | Errors / Hallucinations | Exact Total Tokens | Pure LLM Cost (Gemini / Sonnet 5 eq.) | Audited Verdict |
|---|---|---:|---:|---:|---:|---:|---|
| **Meta PAUSED Build** | **Synter MCP (`ads-core`)** | 36 | 5 / 4 | **0** | **39,280** | **$0.0239 / $0.0923** | **PASS (Staged Plan #323 + Preflight)** *(see caveat below)* |
| **Meta PAUSED Build** | **Meta Official Hosted** | 119 | 5 / 4 | **1** (`-32602` arg err) | **800,145** *(20.4×)* | **$0.4056 / $1.6178** | **PASS (Meta Draft `120254923344170785`)** — flagged account DISABLED |
| **Meta PAUSED Build** | **Pipeboard Meta OSS** | 35 | 3 / 2 | 1 (HTTP 400) | 34,801 | $0.0199 / $0.0775 | **BLOCKED** — Graph API rejected disabled account (no draft-staging layer) |
| **Meta PAUSED Build** | **`mikusnuz/meta-ads-mcp`** | 134 | 2 / 1 | 1 (API err) | 44,527 | $0.0240 / $0.0948 | **BLOCKED** — Graph API rejected disabled account |
| **Meta PAUSED Build** | **KonQuest Meta OSS** | 57 | 4 / 3 | 0 | 46,709 | $0.0266 / $0.1038 | **FAIL (Account Discovery)** — failed to locate `25935306396076686` |
| **Meta PAUSED Build** | **GoMarble OSS Meta** | 21 | 2 / 1 | **1 hallucinated tool** | 16,504 | $0.0120 / $0.0449 | **UNSUPPORTED (Read-Only)** — LLM hallucinated `create_campaign` |
| **Google Search Build** | **Synter MCP (`ads-core`)** | 36 | 7 / 10 | **0** | **63,205** | **$0.0386 / $0.1487** | **PASS (Staged Plan #321 + Preflight)** — 3 exact kw, 2 negatives, 5-headline RSA |
| **Google Search Build** | **Google Ads Official** | 9 | 8 / 8 | **5 (5× hallucinated tools)** | 75,872 | $0.0459 / $0.1771 | **UNSUPPORTED** — valid live auth (`search_search` OK on `8352824615`), no campaign writes; LLM hallucinated campaign/budget tools 5× and returned empty answer |
| **Microsoft Search Build** | **Synter MCP (`ads-core`)** | 36 | 4 / 7 | **0** | **34,948** | **$0.0236 / $0.0896** | **PASS (Staged Plan #322 + Preflight)** — campaign, ad group, 2 kw, RSA |
| **Microsoft Search Build** | **Microsoft Official** | 14 | 1 / 0 | **0** | 31,581 | $0.0172 / $0.0678 | **UNSUPPORTED (Read-Only)** — cleanly refused in 1 turn |

---

## 3. Side-by-Side Worked Examples (Exact Prompt → Tool Trace → Result)

### Example 1: Google Ads 30-Day Report (`8352824615`, Synter Media AI)
**Exact Prompt:** `Pull the last 30 days of campaign performance (2026-11-20 to 2026-12-19) for Google Ads customer account 8352824615 (Synter Media AI). Report the top 5 campaigns by spend with exact spend, impressions, clicks, conversions, and status, plus total account spend and total clicks.`

- **Synter MCP (`ads-core`)** ([trace](traces/report_google_30d__synter-ads-core.json)): 1 tool call (`get_performance`) → **25,051 tokens ($0.0146)** → **$737.11 spend · 846 clicks · exact top 5 campaigns**.
- **Google Ads Official MCP (`googleads/google-ads-mcp`)** ([trace](traces/report_google_30d__google-ads-official.json)): 2 calls (`metadata_get_resource_metadata` dumped **63,357 bytes** of GAQL schema, then `search_search`) → **60,743 tokens ($0.0345 — 2.4× Synter)** → **$737.11 spend · 846 clicks**.
- **`cohnen/mcp-google-ads` (731★ OSS)** ([trace](traces/report_google_30d__cohnen-mcp-google-ads.json)): 4 calls → **HTTP 404 Not Found** on sunset API `v19` → **0 data**.
- **GoMarble OSS Google Ads (147★ OSS)** ([trace](traces/report_google_30d__gomarble-oss-google-ads.json)): 3 calls → **HTTP 404 Not Found** on sunset API `v19` → **0 data**.

### Example 2: 3-Platform Unified Report (Meta + TikTok + Microsoft)
**Exact Prompt:** `Give me a unified 30-day performance report (2026-11-20 to 2026-12-19) across three of my active Synter ad accounts: Meta Ads 25935306396076686, TikTok Ads 7596934256698327056, and Microsoft Advertising 187203422. Provide exact spend, impressions, and clicks per platform and the combined total across all three.`

- **Synter MCP (`ads-core`)** ([trace](traces/report_cross_channel_30d__synter-ads-core.json)): 2 turns, 3 parallel `get_performance` calls → **18,778 tokens ($0.0125 / $0.0475 Sonnet 5 eq.)** → **$381.74 / 33,133 / 1,432** in **17.2s**.
- **3 Official Publisher MCPs Stitched (181 tools, 2.24 MB schema)** ([trace](traces/report_cross_channel_30d__official-publishers-stitched.json)): 3 turns, 4 calls → **802,675 tokens ($0.4064 / $1.6217 Sonnet 5 eq.)** → **$381.74 / 33,133 / 1,432** in **32.3s** (**42.7× more tokens**).

### Example 3: End-to-End PAUSED Campaign Build (Meta & Google)
- **Synter MCP (`ads-core`)** staged complete PAUSED campaign plans + preflight across Google ([trace](traces/build_google_paused__synter-ads-core.json), 63,205 tok / $0.0386), Meta ([trace](traces/build_meta_paused__synter-ads-core.json), 39,280 tok / $0.0239), and Microsoft ([trace](traces/build_microsoft_paused__synter-ads-core.json), 34,948 tok / $0.0236) with **0 tool errors**.
- **Meta Official Hosted MCP** ([trace](traces/build_meta_paused__meta-official.json)) burned **800,145 tokens ($0.4056 / $1.6178 Sonnet 5 eq. — 20.4× Synter)** with 1 schema error (`-32602`) to stage a single Meta draft.
- **Google Ads Official MCP** ([trace](traces/build_google_paused__google-ads-official.json)) authenticated cleanly (`search_search` + `list_accessible_customers` both succeeded on `8352824615`), then burned **75,872 tokens ($0.0459 / $0.1771 Sonnet 5 eq.)** hallucinating non-existent campaign/budget tools (`campaigns_manage_budgets`, `campaigns_manage_campaign_budgets`, `campaigns_manage_campaigns`) 5 times across 8 turns and returned an empty answer because it has no campaign-creation tools.

---

## 4. Honest Disclosures & Why Closed Vendor MCPs Are Excluded

1. **Closed hosted servers excluded from live scoring:** Ryze AI (`irinabuht12-oss/google-ads-meta-ads-mcp` contains only README files pointing to closed `connector.get-ryze.ai/mcp`), `amekala/ads-mcp`, `markifact/markifact-mcp`, GoMarble Hosted, Optmyzr, Madgicx, and Skai Agent Connect all require closed paid logins (`HTTP 401`). We publish **only** contenders anyone can verify directly. For reference, Skai's own published reporting benchmark ([mcp-guides.skai.io/efficiency/benchmark](https://mcp-guides.skai.io/efficiency/benchmark), Aug 2026) reports 6k–76k tokens per single reporting query (~$0.34/query baseline on Sonnet 5); Synter completed our live 3-platform cross-channel report in **18,778 tokens ($0.0475 at the same Sonnet 5 token rates)**.
2. **Synter product findings disclosed transparently:** Legacy Synter keys without `?toolsets=ads-core` expose 440 tools (~221K schema tokens, 5.9× higher token burn on Meta reporting), and `run_launch_preflight` on Meta Plan #323 did not surface that Meta account `25935306396076686` is currently DISABLED in Meta Ads Manager (Meta Official MCP and Pipeboard both surfaced this). Both are tracked for fix in `SYN-8822`.
3. **Pure LLM cost only:** Zero SaaS subscription fees are added to any contender.

---

## 5. Reproduce Yourself

```bash
export GEMINI_API_KEY="your-gemini-api-key"
export SYNTER_API_KEY="your-synter-api-key"
export META_ACCESS_TOKEN="your-meta-access-token"
export META_ACCOUNT_ID="your-meta-ad-account-id"

python3 benchmarks/live-2026-12-20/run_benchmark.py --out ./my-live-results
```

All 29 redacted JSON traces are in [`traces/`](traces/), and the full machine-readable tables are in [`results.csv`](results.csv) and [`results.json`](results.json).
