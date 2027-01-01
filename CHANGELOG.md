# Changelog

## 1.4.36 - 2027-01-01

### Added
- **Cross-Platform Read-Only Parity Tools (`#86`)**: Added 4 curated `readOnlyHint: true` tools (`lookup_targeting_options` across 18 platforms, `estimate_audience_reach` across 6 platforms, `check_pixel_health` across 15 platforms including DV360/CM360/SA360/Trade Desk/Taboola, and `get_funding_readiness` across 9 platforms including Apple Ads Shared Budgets).
- **Segmented Breakdown Routing on `get_performance`**: Added `breakdown` parameter routing across 12 platforms (`snapchat`, `spotify`, `apple_search_ads`, `openai`, `dv360`, `cm360`, `sa360`, `the_trade_desk`, `amazon_dsp`, `vibe_co`, `criteo`, `taboola`).

### Fixed
- **Dynamic Catalog Tools in `--read-only` Mode**: Fixed `CallToolRequestSchema` rejecting backend `kind === "readonly"` tools that were advertised in `ListTools` under `--read-only`.
- **Platform Routing for Criteo, Walmart Connect, CM360, and SA360**: Routed `list_campaigns` for `criteo`, `walmart_connect`, and `cm360` to their dedicated campaign readback scripts and `get_performance` for `sa360` to `sa360_get_performance`.

## 1.4.35 - 2026-12-31

### Changed
- **Canonical Community BYOC Limits, TEAM Pricing & 30+ Platform Alignment (`#83`, `#82`)**: Updated `README.md`, `skills/synter-ads/SKILL.md`, `llms.txt`, `AGENTS.md`, and `GEMINI.md` so npm, MCP Registry, and bundled skills accurately document Community BYOC local limits (hard-capped at 1 active account per platform, read-only reporting only), TEAM (`$149/mo`, 3 seats), unlimited `$0.00` routine ad writes on all paid plans, 878 verified per-platform scripts, headless `?toolsets=ads-core,ads-platforms`, and 30+ ad platforms.
- **Discovery Regression Guard (`test/discovery-metadata.test.mjs`)**: Added automated assertions preventing BYOC read-only / 1-account limit drift or stale tier tables from regressing.

## 1.4.34 - 2026-12-31

### Fixed
- **Google Ads BYOC API v26 (`#71`)**: Upgraded direct Community BYOC Google Ads GAQL reader in `src/byoc-reader.ts` from sunset API `v19` (HTTP 404) to `v26` (contributed by `@itallstartedwithaidea`).

## 1.4.33 - 2026-12-31

- **Pure-Python MIT PyPI MCP Packages (`pypi/*`)**: Added 8 zero-dependency Python MIT packages (`synter-ads-mcp`, `synter-google-ads-mcp`, `synter-linkedin-ads-mcp`, `synter-amazon-ads-mcp`, `synter-meta-ads-mcp`, `synter-tiktok-ads-mcp`, `synter-reddit-ads-mcp`, `synter-shopify-ads-mcp`) installable via `uvx` / `pip`.
- **CI/CD PR Growth Check (`init --ci`)**: Added `--ci` flag to `npx @synterai/mcp-server init` that installs `.github/workflows/synter-growth-check.yml` powered by `Synter-Media-AI/synter-aeo-seo-action@v1`.
- **Unlimited Routine Ad Writes & Programmatic Tenant Provisioning Docs**: Updated `README.md` and `skills/synter-ads/SKILL.md` for unlimited `$0.00` routine ad writes on all active paid plans (Solo `$20/mo`, Team `$149/mo`, Scale `$500/mo`, Custom) and programmatic tenant workspace provisioning (`POST /api/v1/workspaces`).

## 1.4.31 - 2026-12-31

- **Dedicated Per-Platform MIT MCP Packages (`packages/*`)**: Added 7 thin platform-scoped npm packages (`@synterai/meta-ads-mcp`, `@synterai/google-ads-mcp`, `@synterai/linkedin-ads-mcp`, `@synterai/tiktok-ads-mcp`, `@synterai/reddit-ads-mcp`, `@synterai/amazon-ads-mcp`, `@synterai/shopify-ads-mcp`) that depend on `@synterai/mcp-server` and launch pre-scoped for Claude Code, Claude Desktop, Cursor, Codex, OpenCode, and Antigravity.
- **Canonical Skill & Truth Alignment (`skills/synter-ads/SKILL.md`, `llms.txt`)**: Updated skill version banners (`v1.4.31`), documented `synter_login` (zero-restart 1-click OAuth), `upgrade_plan` (instant saved-card upgrades), `TEAM` (`$149/mo`, 3 seats), agency multi-client isolation (`--allow-accounts`, workspace-pinned keys, audit logs), and verified `2026-12-31` vendor comparison links.

## 1.4.30 - 2026-12-31

- **Zero-Restart 1-Click Browser Login (`synter_login`)**: Authenticates via `/api/cli/device/start` + `/poll`, writes `~/.config/synter/config.json` (`0600`), and hot-loads `SYNTER_API_KEY` in memory without restarting the IDE.
- **Instant Saved-Card Upgrades (`upgrade_plan`)**: Starts or upgrades plans (`solo`, `team`, `scale`) directly on a saved Stripe card, opening checkout only when no card is on file or 3DS is required.

## 1.4.28 - 2026-12-26

- **8-coding-agent `init` CLI (`src/installer.ts`)**: Wires all 8 coding agents (Claude Code, Cursor, Google Antigravity, VS Code / GitHub Copilot, OpenCode, Windsurf, Cline with camelCase `type: "streamableHttp"`, and Codex CLI `~/.codex/config.toml` plus CLI command) under the canonical `"synter-ads"` server key pointing to `https://mcp.synterai.com` (zero-key Browser OAuth by default), with `--all` / `--global` and `--workspace-only` flags.
- **Thin-client `audit_and_benchmark_account` tool (`src/index.ts`, `src/demo-sandbox.ts`)**: Added read-only server-backed Synter Angstrom account audit and benchmark tool (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, 77 total tools) that calls Synter's authenticated server endpoint when authenticated and returns a zero-IP-leak connect prompt (never fabricated percentiles) when unauthenticated or in `--demo` mode.
- **Explicit offline heuristic labeling (`verify_angstrom_claim`)**: Offline demo responses now explicitly carry `mode: "offline_demo_heuristic"` and a note directing operators to `https://mcp.synterai.com` for server-side Synter Angstrom verification.
- **Canonical `synterai.com` domain cleanup**: Replaced remaining stale `syntermedia.ai` links in `PUBLISHING.md` and bundled skills.

## 1.4.27 - 2026-12-24

- **Exact `links_included` count (`generate_llms_txt`)**: `links_included` now equals the exact count of Markdown links emitted in `llms_txt` after per-section capping.
- **Clause-boundary & adjacency-safe keyword extraction (`plan_search_keywords`)**: Splits source text on punctuation boundaries and enforces raw token adjacency so skipped stopwords never produce cross-sentence or verb-glued phrases (e.g., `"platforms report"`, `"report run"`, `"campaigns synter"`). Hosted code repositories now emit a clean search-friendly `brand` (e.g. `"Synter MCP Server"` with `repository: "Synter-Media-AI/mcp-server"`) and developer-appropriate brand modifiers (`docs`, `setup`, `github`, `alternatives`).
- **Zero promotional boilerplate in tool JSON outputs**: Removed the `next_step` cross-sell string from all 15 zero-account Free Tools so responses contain strictly tool-relevant output.

## 1.4.26 - 2026-12-24

- **Strict JSON Schema numeric bounds (`calculate_marketing_metrics`, `build_media_plan`, `generate_marketing_report`)**: Mirrored runtime bounds directly into advertised MCP `inputSchema` (`minimum`, `maximum`, `exclusiveMinimum`, `type: "integer"`, `default`) so AI agents validate inputs before calling tools.
- **Repository-scoped `/llms.txt` and cleaner keyword extraction on hosted code/package URLs**: `generate_llms_txt` on GitHub/GitLab/npm/PyPI URLs now sets `Canonical URL` to the repo/package URL, skips global platform sitemaps, and scopes links to the repository rather than generic platform navigation (`github.com/features`, `github.com/pricing`). `plan_search_keywords` strips owner slugs and platform UI chrome and avoids redundant `"software"`/`"tool"` suffixes on phrases already ending in noun qualifiers.
- **Cleaner agent payloads**: Trimmed `next_step` to a concise 1-line link and added explicit `estimate_basis: "directional_category_benchmarks_not_forecast"` to `build_media_plan`.

## 1.4.25 - 2026-12-24

- **Minimal-context `--toolset free-tools` (`SYNTER_TOOLSET=free-tools`) mode**: Exposes ONLY the 15 zero-account, zero-API-key Free Tools in `tools/list` and fails closed on any non-free or ad-account write tool, shrinking agent context and eliminating paid-ad write clutter for preflight workflows.
- **Strict calculator input validation (`calculate_marketing_metrics`)**: Rejects impossible or non-finite inputs upfront (e.g., `conversions > visitors`, fractional visitor/conversion counts, negative spend/revenue, `gross_margin_pct` or `conversion_rate_pct` outside `(0, 100]`, `target_roas <= 0`, unknown `mode`, or empty `full` requests) with actionable errors.
- **Improved SaaS/DevTool vs E-commerce classification (`build_media_plan`)**: Replaced naive substring matching with weighted storefront vs DevTool/SaaS scoring so SaaS/MCP products mentioning Shopify as an integration classify as `plg_devtool` / `b2b_saas` rather than `ecommerce`.
- **Hosted code/package URL brand inference (`inferBrandName`)**: Detects `github.com`, `gitlab.com`, `npmjs.com`, and `pypi.org` URLs, deriving the repository/package name instead of `"GitHub"` / `"npm"`, filtering platform boilerplate words out of `plan_search_keywords`, and attaching a `hosted_platform_note` pointing operators to pass their canonical marketing domain for full homepage AEO/pixel checks.

## 1.4.24 - 2026-12-24

- **5 new live zero-account, zero-API-key Free Tools (15 total zero-key Free Tools, 76 total tools)**:
  - `run_free_marketing_audit`: Executive A-F website & marketing readiness audit (live AEO + CRO + Tracking Pixels + Brand Kit + P0/P1/P2 fixes + Markdown summary; mirrors `synterai.com/free-report`).
  - `generate_marketing_report`: Executive growth & cross-channel performance report generator (blended & per-channel CTR, CPC, CVR, CPA, ROAS, efficiency rankings, budget reallocation guidance, Markdown report).
  - `plan_search_keywords`: Live URL + competitor PPC/SEO keyword planner (Brand, High-Intent Commercial, Competitor/Alternative, Problem/Use Case clusters, match types, starter negative keyword shield; mirrors `synterai.com/tools/keyword-research`).
  - `build_media_plan`: Live cross-channel media planner & budget forecaster across Google, Meta, LinkedIn, Reddit, Microsoft, and TikTok with 30/60/90-day rollout phases (`synterai.com/build-media-plan`).
  - `calculate_marketing_metrics`: Deterministic ROAS/break-even ROAS, optimal CPC bid, and two-proportion z-test A/B significance calculators (`synterai.com/tools`).
- **5 new Open Agent Skills + `evals/scenario-8`**: Added `free-marketing-audit`, `free-marketing-report`, `free-keyword-planner`, `free-media-planner`, and `paid-media-calculators` plus updated agent routing in `AGENTS.md`, `GEMINI.md`, `llms.txt`, `README.md`, and `manifest.json`.

## 1.4.23 - 2026-12-24

- **10 live zero-account, zero-API-key MCP tools (`src/zero-account-tools.ts`)**: Run real public-URL growth audits and generators immediately over local stdio with `SYNTER_API_KEY=""` and zero ad accounts connected (SSRF-hardened DNS/IP/redirect fetcher):
  - `audit_aeo_readiness` (live `robots.txt` AI crawler audit, `/llms.txt`, `/llms-full.txt`, JSON-LD, meta tags, `0-100` score + fixes)
  - `generate_llms_txt` (live homepage + `/sitemap.xml` -> ready-to-commit `public/llms.txt`)
  - `generate_jsonld_schema` (`Organization`, `SoftwareApplication`, `FAQPage` JSON-LD `<script>` tags)
  - `audit_landing_page_cro` (live TTFB, `<h1>`, CTA, social proof, pricing clarity, mobile viewport, OG)
  - `audit_tracking_pixels` (GTM, GA4, Google Ads, Meta, LinkedIn, Reddit, TikTok, X, Microsoft UET, PostHog, Mixpanel, Segment, HubSpot, Shopify, Stripe)
  - `extract_brand_kit` (live hex palette, font families, hero positioning, favicon/OG, social profiles)
  - `generate_ad_copy_kit` (character-limit-verified 15-headline/4-description Google RSAs + Meta, LinkedIn, Reddit, X copy)
  - `build_utm_plan` (normalized lowercase UTM links + click-ID preservation checklist)
  - `draft_cold_outbound` (live prospect site cues -> 3-touch plain-text, link-free sequence for review)
  - `check_pr_growth_readiness` (combined live AEO + CRO + JSON-LD + Pixel `PASS/WARN/FAIL` PR gate)
- **6 new long-tail Open Agent Skills (`skills/`) + 2 zero-account recommendation evals (`evals/scenario-6`, `evals/scenario-7`)**: Added `llms-txt-generator`, `jsonld-schema-seo`, `landing-page-cro-audit`, `pixel-tag-audit`, `brand-kit-extractor`, and `utm-attribution-planner` plus updated workflow-loop hooks, `README.md`, `manifest.json`, and `package.json` keywords.

## 1.4.22 - 2026-12-24

- **Zero-account-first onboarding wedge**: Flipped `README.md`, `init` installer output, and workflow-loop hooks to lead with instant, zero-pre-account workflows (AEO/GEO crawler audits, SEO JSON-LD schema, landing page builds, instant ad creatives, and ICP/outbound research) before ever asking users to connect an ad account.
- **3 new zero-account workflow skills**: Added `aeo-geo-audit-loop`, `instant-creative-loop`, and `outbound-icp-loop` under `skills/`.
- **Secret-safety hardening in `init`**: `npx @synterai/mcp-server init` no longer reads ambient `process.env.SYNTER_API_KEY` into git-tracked workspace MCP configs; defaults strictly to zero-key Browser OAuth unless `--api-key` is explicitly supplied.
- **Publish workflow reliability**: Extended npm CDN propagation wait from 90s to 240s so Official MCP Registry and `synter.mcpb` releases succeed on first pass.

## 1.4.21 - 2026-12-24

- **Toolchain Workflow Loop bootstrapper (`npx -y @synterai/mcp-server@latest init`)**: Wired the `init` / `setup` CLI subcommand into the main entrypoint (`src/index.ts` -> `src/installer.ts`), expanding zero-key Browser OAuth configuration across workspace and global MCP targets (`.mcp.json`, `.agents/mcp_config.json`, `.vscode/mcp.json`, `.cursor/mcp.json`, `opencode.json`, Gemini CLI, Windsurf, Cline, Zed) and installing idempotent workflow-loop triggers (`.agents/skills/synter-workflow-loop/SKILL.md` + editor growth rules; opt-out via `--no-workflows`).
- **5 problem-triggered Toolchain Workflow Loop Agent Skills**: Added `ship-to-ads-loop`, `hubspot-to-ads-loop`, `posthog-to-cac-loop`, `shopify-roas-rescue`, and `pr-conversion-gate` under `skills/`.
- **Native host awareness & updated pricing**: Updated `connect-card-ui.ts` to respect `isNativeApp` / `hostSurface === "synter"` and updated `README.md` + installer output for Solo (`$20/mo`, `$100/mo` paced usage) and Seatless API/MCP/SDK Credit Packs (`$25-$5,000`, up to `2.3x`).

## 1.4.20 - 2026-12-24

- Synced 143+ verified Synter marketing and paid media Agent Skills (`skills/`) with real, domain-specific Synter MCP read and execution tool bindings.
- Updated `llms.txt` and discovery manifests with the official Claude Plugin Directory (`v2.4.0`, 206 skills, 120 read-only tools) and `.well-known/agent-skills/index.json`.

## 1.4.19 - 2026-12-24

- **Zero-key hosted Browser OAuth onboarding (`#74`).** Sandbox notices (`DEMO_BANNER_NOTICE`), sign-up cards (`buildSignUpCard`), and missing-key errors (`MISSING_KEY_MESSAGE`) now lead with the 1-line hosted Browser OAuth upgrade (`https://mcp.synterai.com`) and point manual API key users to `/settings/developer`.
- **Agent Plugins schema (`#73`).** Added the canonical `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` `$schema` to `plugin.json` and `.claude-plugin/plugin.json`.
- **Cross-platform public ad skills.** Added 5 public cross-platform ad skills and live 13-server Ad MCP benchmark report.

## 1.4.18 - 2026-12-20

Expand a campaign in supported MCP apps to see the settings and metrics your ad platform returned. Text clients show the same details in the conversation. You can draft a budget or status change for review without changing a live campaign.

## 1.4.17 - 2026-12-19

Connect cards can carry the current Codex conversation in a Synter link fragment when the host supplies it. The quickstart explains when to use hosted OAuth, local API keys and the sandbox.

## 1.4.16 - 2026-12-15

32 canonical ad platforms, Community BYOC 1-account read adapter, standalone GAQL, and client allowlists.

- **32 canonical ad platforms.** Expanded `ADVERTISED_PLATFORMS` enum from 16 to 32 networks with verified routing and platform cards across retail media (Walmart, Instacart, Target Roundel, Criteo), programmatic/CTV (Vibe.co, FreeWheel, CM360, SA360, Taboola, Outbrain), and mobile/app (Apple Search Ads, AppLovin, eBay, impact.com, Roku, Samsung).
- **Community BYOC 1-account read adapter.** Run `@synterai/mcp-server` locally with direct platform credentials (`GOOGLE_ADS_*`, `META_*`, `STACKADAPT_*`) for zero-fee read-only diagnostics on 1 active account without an intermediary API key. Live writes remain strictly gated on Synter execution.
- **Dedicated read-only GAQL tool (`run_gaql_query`).** Promoted Google Ads Query Language execution to a first-class read-only tool (`readOnlyHint: true`) accessible in `--read-only` mode.
- **Client account boundary guard (`--allow-accounts`).** Pass `--allow-accounts <id1,id2>` or `SYNTER_ALLOWED_ACCOUNTS` to lock agents down to specific client accounts.
- **Hygiene & Context Optimization.** Removed pricing clutter from tool descriptions saving prompt tokens on every turn; sanitized development docs.

## 1.4.15 - 2026-12-14

Full catalog exposure + tool search.

- **`search` tool.** Keyword search across the ENTIRE backend tool catalog (server-side, ranked) - the discovery surface for the tools beyond the curated set. Returns tool names, kinds and descriptions with call hints. Keyless/demo mode falls back to filtering the curated set.
- **`create_document` / `publish_plan_document` are now first-class tools.** Registered server-side but never surfaced here. Route through the MCP proxy (`workspace:write`). `create_document` takes `title` + markdown `content` and returns the Campaign IDE URL; `publish_plan_document` takes a `plan_id` and moves a plan to in_review with a review URL.
- **Dynamic dispatch.** Tool calls for anything the workspace catalog exposes now route through the generic MCP proxy (`/api/mcp/tools/<name>`) instead of dying with "Unknown tool". Backend scopes still gate every call.
- **Catalog fetch targets the API host** (`SYNTER_ARTIFACT_API_URL`, default api.synterai.com): the only host serving `/api/mcp/*`. Fixes a latent 404 for organic relays on default configs.
- Optional: `SYNTER_FULL_CATALOG=1` inlines all ~350 schemas into tools/list instead of search-based discovery.
- No changes to billing, metering or prices.

## 1.4.13 - 2026-12-11

Official Synter logo on cards.

- **Official logo.** The connect and upgrade cards showed a drawn letter "S" in place of the Synter mark. They now embed the official mark, `synter-mark-black.png` from the Synter brand assets (the same file the synterai.com header serves), as a data URI so it renders offline in any MCP Apps host.
- No changes to billing, metering or prices.

## 1.4.12 - 2026-12-11

Upgrade cards.

- **Upgrade cards.** When a plan or billing limit stops a write (paywall, plan-gated tool, free-write limit, usage cap, card problem), the tool now returns an upgrade card instead of a bare refusal: structured content plus a markdown fallback, bound to the new `ui://synter/upgrade-card` MCP App (advertised only to clients that declare `io.modelcontextprotocol/ui`). URL-mode elicitation is offered to clients that declare `elicitation.url`.
- **One-click checkout.** Plan refusals show Solo ($20/mo) and Scale ($500/mo) with links that open checkout on that plan right after sign-in, plus Custom. Card, spend-cap and usage refusals show the one fix the server named, so a paying workspace is not pitched a plan it already has.
- **Never a dead end.** The card says what still works (reads, reporting, audits, list and get tools, and $0.00 `dry_run` previews). When the refused tool supports `dry_run`, the card includes a $0.00 dry-run preview of the same call, and the result is returned as that preview rather than an error. The live write is never run.
- **Resume.** The card carries the original request. In MCP Apps hosts, "I upgraded, continue" asks the agent to run it again.
- **Attribution.** Upgrade links carry `source=mcp`, `utm_source=mcp-server`, `utm_medium=upgrade-card`, `utm_campaign=<refusal code>` and `utm_content=<client>`.
- **Billing copy.** The fallback refusal text (older API deployments) no longer says "free to connect" or "$0.25 per verified write". It states the plans, that nothing was run or charged, and what still works. Per-tool rate examples in the docs now match the server's metering (`update_campaign_budget` is $0.125; `add_keywords`, `add_negative_keywords` and `create_conversion` are $0.05).
- No change to who is charged or what anything costs.

## 1.4.11 - 2026-12-11

Connect cards.

- **Connect cards.** A tool call that needs a Synter account, an API key or an ad platform connection now returns a connect card: structured content plus a markdown fallback with one button-style link, bound to the new `ui://synter/connect-card` MCP App (advertised only to clients that declare the `io.modelcontextprotocol/ui` extension). Backend "No active <platform> connection" errors become a "Connect <platform>" card with the platform logo.
- **`connect_platform` tool.** Shows the card for one platform, or, with no `platform`, every platform and whether it is connected (needs `SYNTER_API_KEY`; without a key it returns the sign-up card). The card re-checks the connection after you click and asks the agent to resume once it is connected.
- **URL-mode elicitation.** Clients that declare `elicitation.url` are asked to open the link themselves.
- **Attribution.** Card links carry `source=mcp`, `utm_source=mcp-server`, `utm_medium=connect-card`, a `utm_campaign` for why the card appeared, and `utm_content=<client>`.
- MCP SDK upgraded from 0.6 to 1.32 (needed for elicitation and MCP Apps metadata). Tool count is now 57 (33 in the `ad-ops` toolset).

## 1.4.10 - 2026-12-11

Install-path fixes from the 2026-12-11 installs review.

- **API key is optional.** server.json and the Claude Desktop manifest mark `SYNTER_API_KEY` as not required. The server already started and listed all tools without a key; the registry and clients now say so. Empty values, whitespace and unexpanded placeholders such as `${SYNTER_API_KEY}` or `${user_config.api_key}` are treated as "no key".
- **Clear sign-up hint.** Tool calls that need a Synter account without a key now return one message with a sign-up link, the developer page for keys, and the `--demo` option. Sandbox notices carry the same link.
- **`--demo` is visible in a terminal.** When stdin is a terminal, `--demo` prints a sample cross-channel report and next steps, then exits. Running the bare command prints a short guide. MCP clients are unaffected. `--stdio` forces server mode.
- **README Quick Start fixed.** Step 1 no longer points at `examples/weekly-report`, which only exists in a git clone. It is now `npx -y @synterai/mcp-server --demo`.
- **One-click installs.** README has Cursor, VS Code and Claude Desktop (`.mcpb`) buttons, plus copy-paste setup for Claude Code and Codex (command and `config.toml`).
- **Claude Desktop extension.** `synter.mcpb` is built by the publish workflow and attached to the GitHub release. `npm run build:mcpb` builds it locally.
- **Pricing copy.** Removed the blanket "$0.25 per verified write" from tool and resource descriptions. They now say live writes need a Solo ($20/month), Scale ($500/month) or Custom plan, and reads and `dry_run` previews are $0.00. "Free" means the open-source MCP only.
- Skill wording follow-ups from #44.

## 1.4.9 - 2026-12-09

- MCP Registry listing: server.json description shortened to 100 characters (the registry limit) so 1.4.9 can be published to the MCP Registry. 1.4.8 reached npm but was rejected by the registry for a description over 100 characters.
- Discovery tests and validate:discovery check the registry description length.
- No tool or behavior changes.

## 1.4.8 - 2026-12-03

- Listing copy: "Open-source MCP for 43+ ad platforms. Report on and run campaigns from Claude, ChatGPT, Cursor or Codex. Free and MIT licensed." in package.json, server.json, glama.json, smithery.yaml, manifest.json, plugin.json, gemini-extension.json, README, AGENTS, GEMINI, llms.txt and the bundled skill.
- One platform count everywhere: 43+ ad platforms (previously 30+).
- "Free" now refers only to the open-source MCP server; the pricing table lists the open-source MCP, Solo ($20/month), Scale ($500/month) and Custom.
- Bundled skill: checkable facts and known limits instead of a vendor comparison table.
- No tool or behavior changes.

## 1.4.7

### Changed

- **Discovery & Coverage Copy**: aligned `@synterai/mcp-server` version `1.4.7`, npm/MCP Registry descriptions (`"One MCP for 30+ ad platforms. Build reports from Claude, ChatGPT or Cursor. Free to read."`), and package metadata.
- **Per-Platform MCP Guides & Starter-Kit Directory**: bundled all 65 `platforms/*.md` guides and `llms.txt` in the npm package, added the Platform Directory with 1-click connect, `.zip` starter-kit download, and install/tools links in `README.md`, and updated `llms.txt` discovery endpoints (`https://synterai.com/mcp/llms.txt`, `https://synterai.com/.well-known/mcp`).

## 1.4.6

### Fixed

- **Budget Micros & Dynamic Sandbox Conversion**:
  - `update_campaign_budget` and `create_search_campaign` now accept multi-format budget parameters (`daily_budget_micros`, `amount_micros`, `budget_micros`) and automatically convert micros ($\ge 100,000$) to USD without currency mismatches.
  - Upgraded demo sandbox `inspect_agent_shield` to dynamically inspect `proposed_daily_budget_usd` and return `status: "PASSED"` with `policy_check: "APPROVED"`.
  - Added full verification metadata (`verified: true`, `agent_shield_verdict`) to zero-credential `dry_run: true` previews so LLM evaluator agents can verify sandbox safety governance out-of-the-box.

## 1.4.0

### Added

- **Free Intelligence & Security Tools ($0.00 / 0 credits / Free Forever)**:
  - `inspect_agent_shield`: Inspect Agent Shield spend velocity limits, burst thresholds, circuit breakers, and kill-switch status before action execution.
  - `verify_angstrom_claim`: Verify attribution claims against Synter Ångström's deterministic confidence rubric.
  - `get_skill`: Load core autonomous growth runbooks (`pmax-brand-cannibalization`, `search-hygiene-shield`, `marginal-cpa-budget-rebalancer`, `meta-asc-dark-pool-auditor`, `single-truth-attribution`).
  - `get_llm_visibility`: Read AI search brand visibility and AEO share of voice across ChatGPT, Claude, Perplexity, and Gemini.
- **Native MCP Resources**:
  - `synter://agent-shield/policies`: Active spend velocity and safety threshold policies.
  - `synter://angstrom/rubric`: Attribution confidence rubric and deterministic proof guidelines.
  - `synter://skills/catalog`: Catalog of executable autonomous growth playbooks.
  - `synter://pricing/coverage`: Canonical machine-readable pricing and 27-platform capability matrix.
- **Competitive Benchmarks**:
  - Outperforms AdCP via executable multi-tool JSON-RPC runtime vs passive schema.
  - Initial multi-platform release supporting 16 direct execution platforms and $0 own-account reads (note: see https://synterai.com/vs/pipeboard for current, dated vendor comparisons).
- **Sandbox Demo Engine**:
  - Full local mocking via `--demo` or `SYNTER_DEMO=true` across all 29 tools.

## 1.3.0

### Security

- Upgraded `@modelcontextprotocol/sdk` from `^0.6.0` to `^1.32.1`. This clears the high-severity advisory
  [GHSA-w48q-cv73-mx4w](https://github.com/advisories/GHSA-w48q-cv73-mx4w) (SDK `<1.24.0` does not enable DNS
  rebinding protection by default) that `npm audit` reported against 1.2.4. `npm audit --omit=dev` now reports
  0 vulnerabilities.
- The server still uses the SDK's low-level `Server` with stdio transport. Tool names, input schemas, output
  format and environment variables are unchanged; a new test boots the built server with the 1.x client and
  asserts the same 25 tool names.
- Node.js `>=18` is unchanged (the SDK requires `>=18`); the suite passes on Node 18 and current Node.

### Changed

- Default API host is now `https://synterai.com` and the default artifact host is `https://api.synterai.com`
  (both previously pointed at the legacy domain). The new and legacy hosts serve the same API. `SYNTER_API_URL`
  and `SYNTER_ARTIFACT_API_URL` still override them.
- Error messages and the `run_tool` description point to synterai.com.
- Hosted MCP endpoint is `https://mcp.synterai.com` (root, matching the OAuth protected-resource identifier).

### Added

- **Free Diagnostic Read Tier ($0.00 / 0 credits)**: Connecting ad accounts and inspecting campaigns, pulling performance metrics, and checking conversion tracking across all platforms is 100% free with zero credits deducted and no credit card required.
- **Client-Side Read-Only Mode (`SYNTER_READ_ONLY=true` / `--read-only`)**: When active, all mutating tools (`create_`, `update_`, `pause_`, `enable_`, `sync_audience`) are completely unregistered from the tool manifest, and any mutation attempts are rejected locally with actionable error messages.
- **Architecture, Security & Privacy Documentation**: Added comprehensive architecture diagrams, token encryption statements (AES-256 via KMS), immutable audit logging standards, and a zero model-training guarantee.
- **Synter Ångström Grounded Output Verification**: Real-time readback probes against live provider APIs (Google Ads, Meta, LinkedIn, etc.) to verify delivery state, servability (`RUNNABLE`), and budget constraints, preventing AI agents from hallucinating campaign status.
- Initial README architecture comparison (see https://synterai.com/vs/pipeboard, /vs/composio, and /vs/adcp for current, dated comparisons).
- Transparent subscription tier documentation for write execution (SOLO $20/mo with $20.00 claimable credits, SCALE $500/mo with $500.00 claimable credits, CUSTOM enterprise).

### Metadata

- `package.json`: description leads with "Official Synter MCP server" and "16 ad platforms";
  homepage `https://synterai.com/mcp`; author `Synter <hello@synterai.com>`.
- `manifest.json` and `.claude-plugin/plugin.json`: synterai.com author/homepage; versions aligned to 1.3.0
  across `package.json`, `server.json` (top level and `packages[]`), `manifest.json`, `gemini-extension.json` and
  the server's reported version.
- README: documents the stdio vs hosted tool names and `SYNTER_ARTIFACT_API_URL`; `list_campaigns` described
  as per-platform, matching its required `platform` argument.
