#!/usr/bin/env node
/**
 * Synter MCP Server
 *
 * Provides tools for AI agents to manage ad campaigns across
 * Google, Meta, LinkedIn, Microsoft, Reddit, TikTok, and more.
 *
 * Environment variables:
 * - SYNTER_API_KEY: Optional. Your Synter API key (get one at synterai.com/developer). Without it the server starts and serves sandbox data.
 * - SYNTER_API_URL: Optional API URL override (default: https://synterai.com)
 * - SYNTER_ARTIFACT_API_URL: Optional artifact API URL override (default: https://api.synterai.com)
 */

import { campaignResult, CAMPAIGN_URI, CAMPAIGN_HTML, CAMPAIGN_MIME } from "./campaign-view.js";
import { SynterApiError, buildStructuredErrorResult } from "./error-recovery.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";
import {
  ADVERTISED_PLATFORMS,
  LIST_CAMPAIGNS_SCRIPT_BY_PLATFORM,
  GET_PERFORMANCE_SCRIPT_BY_PLATFORM,
  PERFORMANCE_CAMPAIGN_FILTER_PLATFORMS,
  PERFORMANCE_BREAKDOWN_FLAG_BY_PLATFORM,
  PAUSE_CAMPAIGN_SCRIPT_BY_PLATFORM,
  UPDATE_BUDGET_SCRIPT_BY_PLATFORM,
  LOOKUP_TARGETING_SCRIPT_BY_PLATFORM,
  ESTIMATE_AUDIENCE_SCRIPT_BY_PLATFORM,
  CHECK_PIXEL_HEALTH_SCRIPT_BY_PLATFORM,
  GET_FUNDING_READINESS_SCRIPT_BY_PLATFORM,
  lookupTargetingArgs,
  estimateAudienceArgs,
  checkPixelHealthArgs,
  getFundingReadinessArgs,
  pauseCampaignArgs,
  updateBudgetArgs,
  resolveDateRangeArgs,
  requirePlatform,
  DAILY_SPEND_SCRIPT_BY_PLATFORM,
  own,
} from "./platform-routing.js";
import {
  isDemoMode,
  getSandboxToolResult,
  buildUnauthenticatedAuditBenchmarkResult,
} from "./demo-sandbox.js";
import { runInstaller } from "./installer.js";
import {
  ZERO_ACCOUNT_TOOLS,
  ZERO_ACCOUNT_TOOL_NAMES,
  runZeroAccountTool,
} from "./zero-account-tools.js";
import { renderDemoReport, renderWelcome } from "./terminal-demo.js";
import {
  detectByocConfig,
  isByocActive,
  executeByocGoogleGaql,
  executeByocMetaInsights,
} from "./byoc-reader.js";
import {
  CONNECT_CARD_URI,
  CONNECT_CARD_MIME,
  CONNECT_CARD_HTML,
  CONNECT_CARD_RESOURCE_META,
  buildSignUpCard,
  buildPlatformCard,
  buildGithubCard,
  githubWorkspaceHelpCard,
  codexCallThread,
  buildConnectedCard,
  buildListCard,
  cardToolResult,
  detectMissingConnection,
  renderCardMarkdown,
  supportsMcpApps,
  resolvePlatformId,
  slugifyClient,
  type ConnectCard,
} from "./connect-card.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  BillingRefusalError,
  billingRefusalFromResponse,
  type BillingRefusalPayload,
} from "./billing-refusal.js";
import {
  UPGRADE_CARD_URI,
  UPGRADE_CARD_HTML,
  UPGRADE_CARD_RESOURCE_META,
  buildUpgradeCard,
  upgradeCardToolResult,
  supportsDryRun,
  type UpgradeCard,
} from "./upgrade-card.js";

// The API key is optional. A client that wires an unset variable (for example
// "${SYNTER_API_KEY}" in .mcp.json or an empty Claude Desktop extension field)
// can hand us "", whitespace or the unexpanded placeholder; treat all of those
// as "no key" so the server falls back to the keyless sandbox instead of
// sending a bogus Bearer token.
function normalizeApiKey(raw: string | undefined): string | undefined {
  const value = (raw ?? "").trim();
  if (!value || value.startsWith("${") || value.toLowerCase() === "undefined" || value.toLowerCase() === "null") {
    return undefined;
  }
  return value;
}

function sharedConfigPaths(): string[] {
  const xdg = process.env.XDG_CONFIG_HOME?.trim();
  const home = process.env.HOME?.trim();
  if (!xdg && !home) return [];
  const paths: string[] = [];
  const configRoot = xdg || path.join(home!, ".config");
  paths.push(path.join(configRoot, "synter", "config.json"));
  paths.push(path.join(configRoot, "synter-cli-nodejs", "config.json"));
  if (home && process.platform === "darwin") {
    paths.push(path.join(home, "Library", "Preferences", "synter-cli-nodejs", "config.json"));
  }
  return paths;
}

function loadSavedConfigApiKey(): string | undefined {
  if (process.env.SYNTER_DISABLE_CONFIG_FILE === "1") return undefined;
  for (const filePath of sharedConfigPaths()) {
    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as { apiKey?: unknown; api_key?: unknown };
      const key = normalizeApiKey(
        typeof parsed.apiKey === "string"
          ? parsed.apiKey
          : typeof parsed.api_key === "string"
            ? parsed.api_key
            : undefined,
      );
      if (key) return key;
    } catch {
      // Ignore missing or unreadable config files
    }
  }
  return undefined;
}

function saveConfigApiKey(apiKey: string): string | null {
  const xdg = process.env.XDG_CONFIG_HOME?.trim();
  const home = process.env.HOME?.trim();
  if (!xdg && !home) return null;
  const configRoot = xdg || path.join(home!, ".config");
  const filePath = path.join(configRoot, "synter", "config.json");
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  let existing: Record<string, unknown> = {};
  try {
    existing = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, unknown>;
  } catch {
    existing = {};
  }
  existing.apiKey = apiKey;
  existing.updatedAt = new Date().toISOString();
  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), { mode: 0o600 });
  return filePath;
}

let SYNTER_API_KEY = normalizeApiKey(process.env.SYNTER_API_KEY) ?? loadSavedConfigApiKey();
const SIGNUP_URL =
  "https://synterai.com/signup?source=mcp&utm_source=mcp_stdio&utm_medium=stdio&utm_campaign=missing-key";
export const MISSING_KEY_MESSAGE =
  `SYNTER_API_KEY not set. Fastest zero-restart option: call \`synter_login\` right now in this chat for 1-click browser sign-in (saves to ~/.config/synter/config.json and activates live tools immediately with zero IDE restart), or connect via hosted Browser OAuth (\`claude mcp add --transport http synter-ads https://mcp.synterai.com\` or URL https://mcp.synterai.com). ` +
  `Or sign up at ${SIGNUP_URL}, copy a key from https://synterai.com/settings/developer, and set SYNTER_API_KEY=syn_... in your MCP client config. ` +
  `15 live Free Tools and sandbox reads work without a key, and --demo runs the whole server on sandbox data.`;
const SYNTER_API_URL = process.env.SYNTER_API_URL || "https://synterai.com";
const SYNTER_ARTIFACT_API_URL = process.env.SYNTER_ARTIFACT_API_URL || "https://api.synterai.com";

export const VERSION = "1.4.35";

/** Thrown when a tool needs a Synter account/API key. The call handler turns it into a connect card. */
export class MissingKeyError extends Error {
  constructor() {
    super(MISSING_KEY_MESSAGE);
    this.name = "MissingKeyError";
  }
}

export const IS_READ_ONLY =
  process.env.SYNTER_READ_ONLY === "true" ||
  process.env.SYNTER_READ_ONLY === "1" ||
  process.argv.includes("--read-only");

function resolveAllowedAccounts(env: NodeJS.ProcessEnv, argv: string[]): Set<string> | null {
  const eqArg = argv.find((a) => a.startsWith("--allow-accounts="));
  const idx = argv.indexOf("--allow-accounts");
  const raw =
    (eqArg ? eqArg.slice("--allow-accounts=".length) : undefined) ??
    (idx !== -1 && argv[idx + 1] ? argv[idx + 1] : undefined) ??
    env.SYNTER_ALLOWED_ACCOUNTS;
  if (!raw || !raw.trim()) return null;
  const accounts = raw
    .split(",")
    .map((s) => s.trim().replace(/^customers\//, "").replace(/-/g, ""))
    .filter(Boolean);
  return accounts.length ? new Set(accounts) : null;
}

export const ALLOWED_ACCOUNTS = resolveAllowedAccounts(process.env, process.argv);

function checkAccountAllowed(accountIdOrCustomerId: unknown): void {
  if (!ALLOWED_ACCOUNTS || accountIdOrCustomerId === undefined || accountIdOrCustomerId === null) return;
  const cleaned = String(accountIdOrCustomerId).trim().replace(/^customers\//, "").replace(/-/g, "");
  if (!cleaned) return;
  if (!ALLOWED_ACCOUNTS.has(cleaned)) {
    throw new Error(
      `Access to account '${accountIdOrCustomerId}' is blocked by client account allowlist (--allow-accounts / SYNTER_ALLOWED_ACCOUNTS). Allowed accounts: ${[...ALLOWED_ACCOUNTS].join(", ")}`
    );
  }
}

function resolveToolset(env: NodeJS.ProcessEnv, argv: string[]): "full" | "ad-ops" | "free-tools" {
  const eqArg = argv.find((a) => a.startsWith("--toolset="));
  const idx = argv.indexOf("--toolset");
  const raw =
    (eqArg ? eqArg.slice("--toolset=".length) : undefined) ??
    (idx !== -1 && argv[idx + 1] ? argv[idx + 1] : undefined) ??
    env.SYNTER_TOOLSET ??
    "full";
  const normalized = raw.trim().toLowerCase().replace(/_/g, "-");
  if (normalized === "ad-ops" || normalized === "ads" || normalized === "paid-ads") {
    return "ad-ops";
  }
  if (
    normalized === "free-tools" ||
    normalized === "free" ||
    normalized === "zero-account" ||
    normalized === "preflight"
  ) {
    return "free-tools";
  }
  return "full";
}

export const TOOLSET = resolveToolset(process.env, process.argv);
export const IS_AD_OPS_ONLY = TOOLSET === "ad-ops";
export const IS_FREE_TOOLS_ONLY = TOOLSET === "free-tools";

export const IS_DEMO = isDemoMode(process.env, process.argv);

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`Synter MCP Server (@synterai/mcp-server)

Official MCP server connecting AI agents to 30+ ad platforms on hosted MCP (https://mcp.synterai.com), with core full-write + read platforms also available in local stdio:
Google, Meta, LinkedIn, Microsoft, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, OpenAI Ads, DV360, and StackAdapt.

Usage:
  synter-mcp [command] [options]
  npx -y @synterai/mcp-server@latest init [--yes] [--all] [--ci] [--workspace-only] [--cwd <dir>] [--no-workflows]
  npx -y @synterai/mcp-server@latest [options]

Commands:
  init, setup         Configure all 8 coding agents (Claude Code, Cursor, Antigravity, VS Code/GitHub Copilot,
                      OpenCode, Windsurf, Cline, Codex CLI) with zero-key Browser OAuth by default and install
                      Toolchain Workflow Loop hooks (.agents/skills/synter-workflow-loop/SKILL.md + rules)

Options:
  --demo              Run in zero-credential demo sandbox mode with realistic mock ad data
                      (in a terminal this prints a sample report; MCP clients get the server)
  --stdio             Always run as an MCP stdio server, even when attached to a terminal
  --read-only         Disable all mutating tools and enforce strict read-only mode
  --allow-accounts    Comma-separated list of allowed ad account IDs (client boundary guard)
  --toolset <mode>    Toolset filter: 'full' (default, 83 tools incl. 4 cross-platform read parity tools, 15 zero-account Free Tools, synter_login & upgrade_plan), 'free-tools' (15 zero-account Free Tools only), or 'ad-ops' (42 paid-ad & account tools only)
  --yes, -y           Non-interactive mode for init/setup (defaults to zero-key Browser OAuth)
  --all, --global     Create global configs for Windsurf, Cline, and Codex CLI even if not yet initialized
  --workspace-only    Write only workspace-scoped configs during init (skip global configs)
  --no-workflows      Skip writing .agents/skills/synter-workflow-loop and editor workflow rules during init
  --version           Display version number
  --help, -h          Show this help message

Environment Variables:
  SYNTER_API_KEY          Optional. Your Synter API key from https://synterai.com/developer (no key = sandbox data)
  SYNTER_DEMO             Enable demo sandbox mode (true / 1)
  SYNTER_READ_ONLY        Enforce read-only mode (true / 1)
  SYNTER_ALLOWED_ACCOUNTS Comma-separated list of allowed ad account IDs
  SYNTER_TOOLSET          Toolset filter ('full', 'free-tools', or 'ad-ops')
  SYNTER_API_URL          API URL override (default: https://synterai.com)
`);
  process.exit(0);
}

if (process.argv.includes("--version") || process.argv.includes("-v")) {
  console.log(VERSION);
  process.exit(0);
}

// =============================================================================
// Tool Definitions
// =============================================================================

const tools: Tool[] = [
  // ─────────────────────────────────────────────────────────────────────────
  // CAMPAIGN MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "list_campaigns",
    description:
      "List campaigns for ONE ad platform across the supported ad platforms. `platform` is required -- this tool does not aggregate across platforms. Returns campaign name, status, budget, and performance metrics.",
    annotations: { title: "List Campaigns", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: [...ADVERTISED_PLATFORMS],
          description: "Ad platform to list campaigns for (required)",
        },
        account_id: {
          type: "string",
          description: "Read this ad account only. Use the exact platform account ID.",
        },
        status: {
          type: "string",
          enum: ["ENABLED", "PAUSED", "REMOVED"],
          description: "Filter by campaign status",
        },
        limit: {
          type: "number",
          description: "Maximum number of campaigns to return (default: 50)",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "create_search_campaign",
    description:
      "Create a Google Ads Search campaign with an ad group, responsive search ad, and keywords — all in one atomic request. " +
      "Supports `dry_run: true` to preview payload and policy checks. " +
      "IMPORTANT — creative floor: supply 11-15 headlines (15 recommended, max 30 chars each) and 4 descriptions (max 90 chars each), " +
      "echoing your target keywords across at least 5 headlines. The API accepts as few as 3 headlines / 2 descriptions, but ads built " +
      "near that minimum score 'Poor' on Google Ad Strength, get throttled in the auction, and may be rejected by the platform — " +
      "treat 11 headlines / 4 descriptions as the real minimum. " +
      "Fewer than 3 headlines or fewer than 2 descriptions will cause the campaign to be rejected before any API call is made.",
    annotations: { title: "Create Google Search Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_name: {
          type: "string",
          description: "Name for the campaign",
        },
        daily_budget: {
          type: "number",
          description: "Daily budget in USD",
        },
        keywords: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          description: "Keywords to target (phrase match). Provide at least 1.",
        },
        headlines: {
          type: "array",
          items: { type: "string", maxLength: 30 },
          minItems: 3,
          maxItems: 15,
          description: "Headlines for the responsive search ad. Provide 11-15 (15 recommended), echoing the target keywords in at least 5. Hard minimum is 3, but fewer than 11 produces a 'Poor' Google Ad Strength rating and auction throttling. Each must be 30 characters or fewer.",
        },
        descriptions: {
          type: "array",
          items: { type: "string", maxLength: 90 },
          minItems: 2,
          maxItems: 4,
          description: "Descriptions for the responsive search ad. Provide all 4. Hard minimum is 2, but fewer than 4 weakens Ad Strength. Each must be 90 characters or fewer.",
        },
        final_url: {
          type: "string",
          description: "Landing page URL",
        },
        geo_targets: {
          type: "array",
          items: { type: "string" },
          description: "Geo target codes (e.g., '2840' for US, '2826' for UK)",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the campaign payload and validation checks without modifying live ad spend.",
        },
      },
      required: ["campaign_name", "daily_budget", "keywords", "headlines", "descriptions", "final_url"],
    },
  },
  {
    name: "create_display_campaign",
    description:
      "Create a Google Ads Display campaign with responsive display ads. Supports image uploads from URLs and `dry_run: true`.",
    annotations: { title: "Create Google Display Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_name: {
          type: "string",
          description: "Name for the campaign",
        },
        daily_budget: {
          type: "number",
          description: "Daily budget in USD",
        },
        landscape_image_url: {
          type: "string",
          description: "URL to 1200x628 landscape image",
        },
        square_image_url: {
          type: "string",
          description: "URL to 1200x1200 square image",
        },
        headlines: {
          type: "array",
          items: { type: "string" },
          description: "Headlines (1-5, max 30 chars each)",
        },
        descriptions: {
          type: "array",
          items: { type: "string" },
          description: "Descriptions (1-5, max 90 chars each)",
        },
        business_name: {
          type: "string",
          description: "Business name (max 25 chars)",
        },
        final_url: {
          type: "string",
          description: "Landing page URL",
        },
        geo_targets: {
          type: "array",
          items: { type: "string" },
          description: "Geo target codes",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the campaign payload and validation checks without modifying live ad spend.",
        },
      },
      required: ["campaign_name", "daily_budget", "headlines", "descriptions", "business_name", "final_url"],
    },
  },
  {
    name: "create_pmax_campaign",
    description:
      "Create a Google Ads Performance Max campaign. Requires images, headlines, descriptions, and a business name. Supports `dry_run: true`.",
    annotations: { title: "Create Google Performance Max Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_name: {
          type: "string",
          description: "Name for the campaign",
        },
        daily_budget: {
          type: "number",
          description: "Daily budget in USD",
        },
        headlines: {
          type: "array",
          items: { type: "string" },
          description: "Headlines (3-15 accepted; provide 11+, 15 recommended — fewer produces a weak Ad Strength rating; max 30 chars each)",
        },
        long_headline: {
          type: "string",
          description: "Long headline (max 90 chars)",
        },
        descriptions: {
          type: "array",
          items: { type: "string" },
          description: "Descriptions (2-5 accepted; provide 4-5; max 90 chars each)",
        },
        business_name: {
          type: "string",
          description: "Business name (max 25 chars)",
        },
        final_url: {
          type: "string",
          description: "Landing page URL",
        },
        landscape_image_url: {
          type: "string",
          description: "URL to 1200x628 landscape image",
        },
        square_image_url: {
          type: "string",
          description: "URL to 1200x1200 square image",
        },
        logo_url: {
          type: "string",
          description: "URL to square logo (min 128x128)",
        },
        geo_targets: {
          type: "array",
          items: { type: "string" },
          description: "Geo target codes",
        },
        target_cpa: {
          type: "number",
          description: "Target CPA in USD (optional)",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the campaign payload and validation checks without modifying live ad spend.",
        },
      },
      required: ["campaign_name", "daily_budget", "headlines", "long_headline", "descriptions", "business_name", "final_url"],
    },
  },
  {
    name: "pause_campaign",
    description:
      "Pause a campaign by ID across your connected ad platforms. Supports `dry_run: true` to preview without modifying live ad spend.",
    annotations: { title: "Pause Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Campaign ID (platform-specific format)",
        },
        platform: {
          type: "string",
          enum: [...ADVERTISED_PLATFORMS],
          description: "Ad platform",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the pause operation without modifying live ad spend.",
        },
      },
      required: ["campaign_id", "platform"],
    },
  },
  {
    name: "update_campaign_budget",
    description:
      "Update the daily budget for a campaign across your connected ad platforms. Supports `dry_run: true` to preview the budget change.",
    annotations: { title: "Update Campaign Budget", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Campaign ID",
        },
        platform: {
          type: "string",
          enum: [...ADVERTISED_PLATFORMS],
          description: "Ad platform",
        },
        daily_budget: {
          type: "number",
          description: "New daily budget in USD",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the budget update check without modifying live ad spend.",
        },
      },
      required: ["campaign_id", "platform", "daily_budget"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // PERFORMANCE & ANALYTICS
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "get_performance",
    description:
      "Get performance metrics (impressions, clicks, spend, conversions, ROAS) for campaigns across any supported ad platform. Read-only tool.",
    annotations: { title: "Get Performance Metrics", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: [...ADVERTISED_PLATFORMS],
          description: "Ad platform to report on (required)",
        },
        campaign_id: {
          type: "string",
          description: "Filter by specific campaign ID (optional)",
        },
        date_range: {
          type: "string",
          enum: ["TODAY", "YESTERDAY", "LAST_7_DAYS", "LAST_30_DAYS", "THIS_MONTH", "LAST_MONTH"],
          description: "Date range for metrics (default: LAST_7_DAYS)",
        },
        breakdown: {
          type: "string",
          description:
            "Optional segmented breakdown dimension where supported (e.g. device, country, age, gender, site_breakdown; supported on snapchat, spotify, apple_search_ads, openai, dv360, the_trade_desk, amazon_dsp, vibe_co, criteo, taboola)",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "get_daily_spend",
    description: "Get daily spend breakdown for ONE ad platform across any supported ad platform. `platform` is required -- this tool does not aggregate across platforms. Read-only tool.",
    annotations: { title: "Get Daily Spend Breakdown", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        days: {
          type: "number",
          description: "Number of days to look back (default: 7)",
        },
        platform: {
          type: "string",
          enum: [...ADVERTISED_PLATFORMS],
          description: "Ad platform to report on (required)",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "pacing_report",
    description:
      "Return a deterministic budget-pacing snapshot for the current workspace across every connected ad platform and the overall portfolio (month-to-date spend, today's spend, expected spend to date, pacing percent, projected end-of-period spend, on_track/underspending/overspending/critical status, and off-pace warnings). Read-only tool.",
    annotations: { title: "Cross-Channel Budget Pacing Report", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "user_budget_pacing_report",
    description:
      "Return a deterministic per-user/trader budget ownership and pacing snapshot from saved workspace assignments (target budget, actual spend, expected spend, projected spend, variance, and pacing status). Read-only tool.",
    annotations: { title: "User Budget Pacing Report", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        include_archived: {
          type: "boolean",
          description: "Include archived assignments in the snapshot.",
        },
      },
    },
  },
  {
    name: "optimize_budget",
    description:
      "Recommend a cross-channel budget allocation across connected ad platforms using diminishing-returns modeling. Recommend-only (dry_run defaults to true); apply approved changes with update_campaign_budget.",
    annotations: { title: "Optimize Cross-Channel Budget", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        total_budget: {
          type: "number",
          description: "Total daily budget in USD to allocate across channels",
        },
        target: {
          type: "string",
          enum: ["conversions", "roas"],
          description: "Optimization objective (default: conversions)",
        },
        constraints: {
          type: "string",
          description:
            "Optional JSON string with per-channel USD/day min/max bounds (e.g. '{\"google\": {\"min\": 500, \"max\": 2500}}')",
        },
        dry_run: {
          type: "boolean",
          description: "Recommend-only mode (default: true)",
        },
      },
      required: ["total_budget"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // KEYWORDS
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "add_keywords",
    description: "Add keywords to a Google Ads campaign or ad group.",
    annotations: { title: "Add Keywords", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        ad_group_id: {
          type: "string",
          description: "Ad group ID to add keywords to",
        },
        keywords: {
          type: "array",
          items: { type: "string" },
          description: "Keywords to add",
        },
        match_type: {
          type: "string",
          enum: ["EXACT", "PHRASE", "BROAD"],
          description: "Keyword match type (default: PHRASE)",
        },
      },
      required: ["ad_group_id", "keywords"],
    },
  },
  {
    name: "add_negative_keywords",
    description:
      "Manage negative keywords in Google Ads across campaign, ad-group, shared negative list (create, add/remove terms, attach/detach campaigns), and account levels, with full post-change readback.",
    annotations: { title: "Add Negative Keywords", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Campaign ID (or comma-separated campaign IDs)",
        },
        campaign_ids: {
          type: "array",
          items: { type: "string" },
          description: "Multiple Campaign IDs to apply negatives to",
        },
        all_enabled: {
          type: "boolean",
          description: "Apply to all enabled Search/Display campaigns",
        },
        ad_group_id: {
          type: "string",
          description: "Ad group ID for AD_GROUP level negatives",
        },
        level: {
          type: "string",
          enum: ["CAMPAIGN", "AD_GROUP", "SHARED_LIST", "ACCOUNT"],
          description: "Level to apply negatives (default: CAMPAIGN)",
        },
        shared_set_id: {
          type: "string",
          description: "Shared negative keyword list ID (SharedSet ID)",
        },
        shared_set_name: {
          type: "string",
          description: "Shared negative keyword list name (to create or look up by name)",
        },
        create_shared_set: {
          type: "boolean",
          description: "Create the shared negative keyword list if it does not already exist",
        },
        attach_campaign_ids: {
          type: "array",
          items: { type: "string" },
          description: "Campaign IDs to attach the shared negative list to",
        },
        detach_campaign_ids: {
          type: "array",
          items: { type: "string" },
          description: "Campaign IDs to detach the shared negative list from",
        },
        account_level: {
          type: "boolean",
          description: "Apply negative keywords at the Google Ads account (customer) level",
        },
        keywords: {
          type: "array",
          items: { type: "string" },
          description: "Negative keywords to add",
        },
        remove_keywords: {
          type: "array",
          items: { type: "string" },
          description: "Negative keywords to remove",
        },
        remove_criterion_ids: {
          type: "array",
          items: { type: "string" },
          description: "Negative keyword criterion IDs to remove",
        },
        match_type: {
          type: "string",
          enum: ["BROAD", "PHRASE", "EXACT"],
          description: "Negative keyword match type (default: BROAD)",
        },
        readback_only: {
          type: "boolean",
          description: "Read back all negative keywords (including shared-list attachments and account-level negatives) without mutating",
        },
        dry_run: {
          type: "boolean",
          description: "Preview changes without applying them",
        },
        account_id: {
          type: "string",
          description: "Optional Google Ads customer ID",
        },
        customer_id: {
          type: "string",
          description: "Optional Google Ads customer ID (alias of account_id)",
        },
      },
      required: [],
    },
  },

  {
    name: "run_gaql_query",
    description:
      "Execute arbitrary Google Ads Query Language (GAQL) query for search terms, campaigns, ad groups, or metrics.",
    annotations: { title: "Run GAQL Query", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "GAQL query string (e.g. 'SELECT campaign.id, campaign.name FROM campaign LIMIT 10')",
        },
        customer_id: {
          type: "string",
          description: "Optional Google Ads customer ID (10 digits without dashes)",
        },
      },
      required: ["query"],
    },
  },
  // ─────────────────────────────────────────────────────────────────────────
  // CONVERSION TRACKING
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "create_conversion",
    description:
      "Create a conversion action in Google Ads. Returns the conversion ID and label for GTM setup.",
    annotations: { title: "Create Conversion Action", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Name for the conversion action (e.g., 'Signup', 'Purchase')",
        },
        value: {
          type: "number",
          description: "Default conversion value in USD (optional)",
        },
        category: {
          type: "string",
          enum: ["PURCHASE", "SIGNUP", "LEAD", "PAGE_VIEW", "ADD_TO_CART", "DOWNLOAD", "OTHER"],
          description: "Conversion category (default: LEAD)",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "list_conversions",
    description: "List all conversion actions configured in Google Ads. Read-only tool.",
    annotations: { title: "List Conversion Actions", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "diagnose_tracking",
    description:
      "Check if conversion tracking is properly set up on a website. Verifies gtag.js, GTM, and pixel installation. Read-only tool.",
    annotations: { title: "Diagnose Conversion Tracking", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Website URL to check",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "lookup_targeting_options",
    description:
      "Read-only targeting taxonomy lookup (interests, geo locations, categories, keywords, audiences) across 18 ad platforms with strict client-side substring filtering. Safe in --read-only mode.",
    annotations: { title: "Lookup Targeting & Taxonomy Options", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: Object.keys(LOOKUP_TARGETING_SCRIPT_BY_PLATFORM),
          description: "Ad platform to query targeting taxonomy for (required)",
        },
        query: {
          type: "string",
          description: "Optional search query / substring filter",
        },
        category: {
          type: "string",
          description: "Platform targeting category or type (e.g. interests, geo, INTEREST, TARGETING_TYPE_GEO_REGION, countries)",
        },
        country_code: {
          type: "string",
          description: "Optional ISO country code (e.g. US, CA)",
        },
        account_id: {
          type: "string",
          description: "Optional platform ad account / advertiser ID override",
        },
        campaign_id: {
          type: "string",
          description: "Campaign ID (used by eBay keyword suggestions)",
        },
        ad_group_id: {
          type: "string",
          description: "Ad group ID (used by eBay keyword suggestions)",
        },
        limit: {
          type: "number",
          description: "Max matching items to return",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "estimate_audience_reach",
    description:
      "Read-only pre-launch audience size and reach forecast estimation across Snapchat, Spotify, TikTok, X, LinkedIn, and StackAdapt. Safe in --read-only mode.",
    annotations: { title: "Estimate Pre-Launch Audience Reach", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: Object.keys(ESTIMATE_AUDIENCE_SCRIPT_BY_PLATFORM),
          description: "Ad platform to forecast reach for (required)",
        },
        account_id: {
          type: "string",
          description: "Optional platform ad account / advertiser ID override",
        },
        countries: {
          type: "string",
          description: "Comma-separated country codes or location IDs (e.g. US,CA)",
        },
        line_item_id: {
          type: "string",
          description: "Line item ID (X Ads)",
        },
        ad_squad_id: {
          type: "string",
          description: "Ad squad ID (Snapchat Ads)",
        },
        forecast_id: {
          type: "string",
          description: "Forecast ID (StackAdapt)",
        },
        targeting_json: {
          type: "string",
          description: "Optional raw JSON targeting spec string",
        },
        include_bid_estimate: {
          type: "boolean",
          description: "Also include bid guidance where supported (Spotify)",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "check_pixel_health",
    description:
      "Read-only conversion pixel, tag, Floodlight, and CAPI health diagnostics across 15 ad platforms (Google, Meta, Reddit, X, TikTok, Snapchat, Pinterest, Spotify, DV360, CM360, SA360, The Trade Desk, StackAdapt, OpenAI, Taboola). Safe in --read-only mode.",
    annotations: { title: "Check Conversion Pixel & Tag Health", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: Object.keys(CHECK_PIXEL_HEALTH_SCRIPT_BY_PLATFORM),
          description: "Ad platform to inspect pixel/conversion health for (required)",
        },
        account_id: {
          type: "string",
          description: "Optional platform ad account / advertiser ID override",
        },
        pixel_id: {
          type: "string",
          description: "Optional specific pixel or tag ID",
        },
        url: {
          type: "string",
          description: "Optional website URL (Google Ads conversion check)",
        },
        business_id: {
          type: "string",
          description: "Business ID (Spotify Ads)",
        },
        floodlight_group_id: {
          type: "string",
          description: "Floodlight group ID (DV360)",
        },
        include_stats: {
          type: "boolean",
          description: "Include recent event stats / firing diagnostics where supported",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "get_funding_readiness",
    description:
      "Read-only ad account funding source, billing profile, balance, shared budget, and spend-readiness check across X, Reddit, Snapchat, Pinterest, TikTok, The Trade Desk, Amazon Ads, Microsoft Ads, and Apple Ads. Safe in --read-only mode.",
    annotations: { title: "Check Ad Account Funding & Billing Readiness", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: Object.keys(GET_FUNDING_READINESS_SCRIPT_BY_PLATFORM),
          description: "Ad platform to check funding/billing readiness for (required)",
        },
        account_id: {
          type: "string",
          description: "Optional platform ad account / advertiser / profile ID override",
        },
        organization_id: {
          type: "string",
          description: "Optional organization ID (Snapchat Ads)",
        },
        bc_id: {
          type: "string",
          description: "Optional Business Center ID (TikTok Ads)",
        },
        skip_invoices: {
          type: "boolean",
          description: "Skip /invoices query and return profile billing status only (Amazon Ads)",
        },
      },
      required: ["platform"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // CREATIVE GENERATION
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "generate_image",
    description:
      "Generate an AI image for ad creatives using Imagen 4, Flux, or Stable Diffusion.",
    annotations: { title: "Generate Ad Creative Image", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        prompt: {
          type: "string",
          description: "Image generation prompt (be specific about style, layout, colors)",
        },
        size: {
          type: "string",
          enum: ["1200x628", "1200x1200", "1080x1080", "1920x1080"],
          description: "Image dimensions (default: 1200x628 for display ads)",
        },
        provider: {
          type: "string",
          enum: ["imagen", "flux", "sdxl"],
          description: "AI provider (default: imagen)",
        },
        name: {
          type: "string",
          description: "Asset name for organization",
        },
      },
      required: ["prompt"],
    },
  },
  {
    name: "generate_video",
    description:
      "Generate an AI video ad using Veo, Runway, or Luma. Great for YouTube and social ads.",
    annotations: { title: "Generate Video Ad", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        concept: {
          type: "string",
          enum: ["pas", "aida", "before_after", "testimonial", "demo", "execute"],
          description: "Video concept framework (default: pas = Problem-Agitate-Solve)",
        },
        product_name: {
          type: "string",
          description: "Product or brand name",
        },
        target_audience: {
          type: "string",
          description: "Who is this video for?",
        },
        key_benefit: {
          type: "string",
          description: "Main value proposition",
        },
        duration: {
          type: "number",
          enum: [6, 8, 15, 30],
          description: "Video duration in seconds (default: 8)",
        },
        provider: {
          type: "string",
          enum: ["veo", "runway", "luma", "creatify"],
          description: "AI provider (default: veo)",
        },
      },
      required: ["product_name", "key_benefit"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // META (FACEBOOK/INSTAGRAM) ADS
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "create_meta_campaign",
    description:
      "Create a Meta (Facebook/Instagram) advertising campaign. Supports `dry_run: true` to preview the campaign payload before execution.",
    annotations: { title: "Create Meta Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Campaign name",
        },
        objective: {
          type: "string",
          enum: ["CONVERSIONS", "TRAFFIC", "LEADS", "AWARENESS", "ENGAGEMENT"],
          description: "Campaign objective",
        },
        daily_budget: {
          type: "number",
          description: "Daily budget in USD",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the campaign payload without creating a live campaign.",
        },
      },
      required: ["name", "objective", "daily_budget"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // LINKEDIN ADS
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "create_linkedin_campaign",
    description:
      "Create a LinkedIn Ads campaign for B2B advertising. Supports `dry_run: true` to preview the campaign payload and targeting before execution.",
    annotations: { title: "Create LinkedIn Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Campaign name",
        },
        objective: {
          type: "string",
          enum: ["WEBSITE_VISIT", "LEAD_GENERATION", "ENGAGEMENT", "VIDEO_VIEW", "BRAND_AWARENESS"],
          description: "Campaign objective",
        },
        daily_budget: {
          type: "number",
          description: "Daily budget in USD",
        },
        group_id: {
          type: "string",
          description:
            "Campaign group ID the campaign belongs to (REQUIRED — LinkedIn campaigns cannot exist outside a group). List existing groups with linkedin_ads_get_campaign_groups.",
        },
        target_locations: {
          type: "array",
          items: { type: "string" },
          description: "Target locations, e.g. ['US','UK','CA']",
        },
        target_seniorities: {
          type: "array",
          items: { type: "string" },
          description: "Target seniorities, e.g. ['senior','manager','director','vp','cxo']",
        },
        target_functions: {
          type: "array",
          items: { type: "string" },
          description: "Target job functions, e.g. ['engineering','it','operations']",
        },
        target_audiences: {
          type: "array",
          items: { type: "string" },
          description:
            "Matched-audience segment IDs. Must be the adSegment id (list_audiences 'destination_segment_id'), NOT the dmpSegment id — a dmpSegment id fails with a bare HTTP 500.",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the campaign payload without creating a live campaign.",
        },
      },
      // company_size / industry / job_function were advertised here but the
      // backend script declares no such flags; group_id, which it REQUIRES,
      // was not exposed at all. Every call this schema described was a 400.
      required: ["name", "group_id"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // REDDIT ADS
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "create_reddit_campaign",
    description:
      "Create a Reddit Ads campaign for community-based advertising. Supports `dry_run: true` to preview the campaign payload before execution.",
    annotations: { title: "Create Reddit Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Campaign name",
        },
        objective: {
          type: "string",
          enum: ["TRAFFIC", "CONVERSIONS", "VIDEO_VIEWS", "APP_INSTALLS", "REACH"],
          description: "Campaign objective",
        },
        status: {
          type: "string",
          description: "Initial campaign status",
        },
        account_id: {
          type: "string",
          description: "Override the default Reddit ad account ID",
        },
        dry_run: {
          type: "boolean",
          description: "Preview the campaign payload without creating a live campaign.",
        },
      },
      // subreddits / interests / daily_budget were advertised here but Reddit
      // sets targeting AND budget on the AD GROUP, not the campaign — the
      // script declares no --subreddit/--interest and its own --daily-budget
      // help says "(Ignored)". Create the campaign, then the ad group.
      required: ["name", "objective"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // AUDIENCE MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "stage_audience_artifact",
    description:
      "Stage a hashed-PII payload (newline-delimited identifiers — SHA-256 emails, phones, or raw MAIDs) " +
      "in Synter's private artifact store and return an opaque artifact_id. Pass that id to " +
      "sync_audience via *_artifact_id parameters. Use this instead of " +
      "pasting hashed identifiers inline when you have more than ~500 entries.",
    annotations: { title: "Stage Audience Artifact", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        body: {
          type: "string",
          description:
            "Newline-delimited identifiers, one per line. SHA-256 hex for emails/phones; raw uppercase UUIDs for MAIDs (IDFA/GAID).",
        },
        script_name: {
          type: "string",
          description:
            "Which script will consume this artifact. Defaults to 'meta_ads_create_audience'. " +
            "Use 'google_ads_create_customer_match' for Google, or other audience-sync script names.",
        },
        ttl_seconds: {
          type: "number",
          description: "How long the staged payload should live in seconds. Default 3600 (1 hour).",
        },
        i_have_consent: {
          type: "boolean",
          description:
            "Confirm the customer has lawful basis (GDPR Art. 6) and required consent under " +
            "CCPA / Meta Custom Audience Terms / Google Customer Match Policy for every " +
            "identifier in `body`. Soft-launch: omitting this flag logs a warning until " +
            "2026-05-21, after which staging is rejected with PII_CONSENT_REQUIRED. Pass " +
            "true only if your customer has obtained the required consents.",
        },
      },
      required: ["body"],
    },
  },
  {
    name: "sync_audience",
    description:
      "Upload an audience to an ad platform (Google, Meta, LinkedIn, Microsoft, Reddit, TikTok, X, StackAdapt). " +
      "Accepts inline hashed identifiers (hashed_emails, hashed_phones), raw mobile_ids (IDFA/GAID), " +
      "company_domains, a public csv_url, or *_artifact_id references staged via stage_audience_artifact.",
    annotations: { title: "Sync Audience to Ad Platforms", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: ["google", "meta", "linkedin", "microsoft", "reddit", "tiktok", "x", "stackadapt"],
          description: "Ad platform to upload to.",
        },
        audience_name: {
          type: "string",
          description: "Name for the audience as it should appear in the platform's UI.",
        },
        account_id: {
          type: "string",
          description: "Platform ad account id. Optional — defaults to the user's primary account on that platform.",
        },
        hashed_emails: {
          type: "string",
          description: "Comma-separated SHA-256 hashed emails (lowercase hex). For small batches; use hashed_emails_artifact_id for >500.",
        },
        hashed_emails_artifact_id: {
          type: "string",
          description: "Artifact id from stage_audience_artifact for SHA-256 hashed emails.",
        },
        hashed_phones: {
          type: "string",
          description: "Comma-separated SHA-256 hashed phones (E.164 format pre-hash). For small batches.",
        },
        hashed_phones_artifact_id: {
          type: "string",
          description: "Artifact id from stage_audience_artifact for SHA-256 hashed phones. Meta + most platforms; not supported by Google's customer match script today.",
        },
        mobile_ids: {
          type: "string",
          description: "Comma-separated raw mobile advertising IDs (IDFA / GAID, uppercase UUID). Meta and TikTok only. NOT hashed.",
        },
        mobile_ids_artifact_id: {
          type: "string",
          description: "Artifact id for raw mobile ids. Meta only.",
        },
        company_domains: {
          type: "string",
          description: "Comma-separated company domains for B2B account targeting (Google + LinkedIn).",
        },
        csv_url: {
          type: "string",
          description: "Public CSV URL with audience identifiers. Alternative to inline params / artifact ids.",
        },
        customer_file_source: {
          type: "string",
          description: "Meta only: USER_PROVIDED_ONLY (default), PARTNER_PROVIDED_ONLY, or BOTH_USER_AND_PARTNER_PROVIDED.",
        },
        i_have_consent: {
          type: "boolean",
          description:
            "Confirm the customer has lawful basis (GDPR Art. 6) and required consent under " +
            "CCPA / Meta Custom Audience Terms / Google Customer Match Policy for every " +
            "identifier in this audience. Soft-launch: omitting this flag logs a warning " +
            "until 2026-05-21, after which the upload is rejected with PII_CONSENT_REQUIRED. " +
            "Pass true only if your customer has obtained the required consents.",
        },
      },
      required: ["platform"],
    },
  },
  {
    name: "manage_audience",
    description:
      "Create, upload to, or list first-party audiences in Google Ads via the Data Manager API. " +
      "Supports Customer Match lists from emails, phone numbers, and company domains (B2B). " +
      "Use action='create' to build a new audience, 'upload' to append members to an existing one, " +
      "'list' to see all audiences, 'status' to check an upload job, or 'list-sources' to see " +
      "linked data sources (GA4, Merchant Center).",
    annotations: { title: "Manage Audience Segments", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        action: {
          type: "string",
          enum: ["create", "upload", "list", "status", "list-sources"],
          description:
            "create = new audience + upload members | upload = append to existing | " +
            "list = show all audiences | status = check upload job | " +
            "list-sources = show linked GA4/Merchant Center data sources",
        },
        name: {
          type: "string",
          description: "Audience name. Required for action=create. Required for action=upload unless audience_id is provided.",
        },
        emails: {
          type: "string",
          description: "Comma-separated email addresses. Hashed client-side before upload.",
        },
        phones: {
          type: "string",
          description: "Comma-separated phone numbers in E.164 format (e.g. +15551234567).",
        },
        company_domains: {
          type: "string",
          description: "Comma-separated company domains for B2B account targeting (e.g. acme.com,widgets.co).",
        },
        audience_id: {
          type: "string",
          description: "Numeric Google Ads audience ID. Alternative to name for action=upload.",
        },
        membership_lifespan: {
          type: "number",
          description: "Days to keep members in the audience. Default 540 (max 540).",
        },
        job_resource_name: {
          type: "string",
          description: "OfflineUserDataJob resource name. Required for action=status.",
        },
      },
      required: ["action"],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // UTILITY TOOLS
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "create_document",
    description:
      "Create a document in the Synter Campaign IDE editor (markdown body). Use it to persist campaign plans, media plans, audits, GTM strategies and customer reports as a collaborative document inside Synter - never as loose chat output. Returns the document id and its Campaign IDE URL.",
    annotations: { title: "Create Campaign IDE Document", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        title: {
          type: "string",
          description: "Document title, for example 'Q1 media plan - Acme'.",
        },
        content: {
          type: "string",
          description:
            "Document body as markdown. GitHub-style tables render correctly; keep customer-facing wording clean.",
        },
        project_id: {
          type: "string",
          description: "Optional. Attach the document to a project.",
        },
      },
      required: ["title", "content"],
    },
  },
  {
    name: "publish_plan_document",
    description:
      "Move a campaign plan from building to in_review: runs plan QA, renders the structured Campaign Plan panel and returns the review_url for sign-off. Pass the numeric or UUID plan id.",
    annotations: { title: "Publish Campaign Plan for Review", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        plan_id: {
          type: "string",
          description: "Numeric or UUID campaign plan id, as returned by create_campaign_plan or upsert_plan_entity.",
        },
      },
      required: ["plan_id"],
    },
  },
  {
    name: "search",
    description:
      "Search the full Synter tool catalog (300+ tools: ad platforms, campaign management, documents, organic publishing, audiences, tracking, reporting) by keyword. Server-side search across tool names and descriptions, ranked. Returns matching tool names with usage notes - then call a tool by its name directly. Use this whenever the tool you need is not in the core set.",
    annotations: { title: "Search Synter Tools", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description:
            "Keyword search across tool names and descriptions, for example 'organic', 'linkedin audience', 'document', 'pinterest report', 'budget'.",
        },
        limit: {
          type: "number",
          description: "Max results to return. Default 8, max 25.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "connect_platform",
    description:
      "Show an interactive connect card for a Synter account, GitHub repository or ad platform, and report which platforms are connected. Call it with no arguments to see every platform and what is not connected yet, or pass `platform` to connect one. Returns a card with a single Connect button (rendered in-chat by clients that support MCP Apps, a link everywhere else). Read-only; never changes an account.",
    annotations: { title: "Connect a Platform", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          description:
            "Optional. Platform to connect, for example github, google, meta, linkedin, microsoft, reddit, tiktok, x, pinterest, snapchat, spotify, amazon_ads, amazon_dsp, the_trade_desk, openai, dv360 or stackadapt. Omit to list every platform.",
        },
      },
    },
  },
  {
    name: "list_ad_accounts",
    description: "List all connected ad accounts across platforms.",
    annotations: { title: "List Connected Ad Accounts", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "upload_image",
    description: "Upload an image as an asset for use in ads.",
    annotations: { title: "Upload Image Creative", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        image_url: {
          type: "string",
          description: "URL of the image to upload",
        },
        asset_name: {
          type: "string",
          description: "Name for the asset",
        },
        platform: {
          type: "string",
          enum: ["google", "meta", "linkedin"],
          description: "Target platform (default: google)",
        },
      },
      required: ["image_url", "asset_name"],
    },
  },
  {
    name: "run_tool",
    description:
      "Run any Synter tool by name. Use this for advanced operations not covered by other tools. See docs.synterai.com for full tool list.",
    annotations: { title: "Run Backend Ad Script", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        script_name: {
          type: "string",
          description: "Name of the tool to run (e.g., 'google_ads_list_audiences')",
        },
        args: {
          type: "array",
          items: { type: "string" },
          description: "Arguments to pass to the tool",
        },
        platform: {
          type: "string",
          description: "Platform for OAuth credentials (google, meta, linkedin, etc.)",
        },
      },
      required: ["script_name"],
    },
  },
  {
    name: "list_landing_pages",
    description: "List all landing pages for the authenticated workspace, including publish status, custom domain, and URLs.",
    annotations: { title: "List Landing Pages", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "inspect_agent_shield",
    description:
      "Inspect Synter Agent Shield security guardrails: spend velocity limits, circuit breaker status, and PII protection fences. Read-only security audit tool.",
    annotations: { title: "Inspect Agent Shield Policies", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "verify_angstrom_claim",
    description:
      "Verify advertising claims, budget shifts, or campaign targets against Synter Ångström deterministic ground-truth verification model. Free claim verification tool.",
    annotations: { title: "Verify Ångström Benchmark Claim", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        claim: {
          type: "string",
          description: "Campaign optimization claim, targeting rule, or creative copy to verify",
        },
      },
      required: ["claim"],
    },
  },
  {
    name: "audit_and_benchmark_account",
    description:
      "Run a free ($0.00, read-only) server-backed Synter Angstrom campaign audit and benchmark against your own connected ad accounts. Calls Synter's authenticated server endpoint to return your scoped percentile comparison and prioritized improvement actions; never fabricates proprietary percentiles offline.",
    annotations: {
      title: "Audit and Benchmark Account (Synter Angstrom)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: [...ADVERTISED_PLATFORMS],
          description: "Optional ad platform filter (omit to audit across connected platforms)",
        },
        account_id: {
          type: "string",
          description: "Optional specific ad account ID to scope the audit",
        },
        date_range: {
          type: "string",
          description: "Date range to benchmark (e.g. LAST_30_DAYS, LAST_7_DAYS)",
        },
        objective: {
          type: "string",
          description: "Optional campaign objective (e.g. lead_gen, ecommerce, conversion, awareness)",
        },
        metrics: {
          type: "object",
          description: "Optional caller-supplied own-account summary metrics (spend, impressions, clicks, conversions, revenue) for scoped server-side comparison",
        },
      },
    },
  },
  {
    name: "get_skill",
    description:
      "Retrieve core advertising skill runbooks and playbooks (e.g. 'pmax-brand-cannibalization', 'search-hygiene-shield', 'marginal-cpa-budget-rebalancer', 'meta-asc-dark-pool-auditor', 'single-truth-attribution') or pass 'all' to list catalog. Free loadable operational knowledge for AI coding agents.",
    annotations: { title: "Get Domain Skill", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        skill: {
          type: "string",
          description: "Skill identifier (or 'all'/'list' to see catalog)",
        },
      },
    },
  },
  {
    name: "get_llm_visibility",
    description:
      "Query AI model visibility, Answer Engine Optimization (AEO) ranking, and brand share of voice across ChatGPT, Claude, Perplexity, and Gemini. Read-only intelligence tool.",
    annotations: { title: "Get LLM Visibility Score", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        topic: {
          type: "string",
          description: "Search topic or product category (default: 'AI Ad Operations & Multi-Platform MCP')",
        },
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // ORGANIC SOCIAL PUBLISHING (Native Synter OAuth — LinkedIn, X, Reddit, Meta, TikTok, YouTube)
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "get_organic_publishing_readiness",
    description:
      "Check organic social publishing readiness and connected OAuth accounts across LinkedIn (personal & organization pages), X, Reddit, Meta, TikTok, and YouTube.",
    annotations: { title: "Get Organic Publishing Readiness", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "draft_organic_post",
    description:
      "Create an organic social media post draft for LinkedIn, X, Reddit, Meta, TikTok, or YouTube with optional media attachments and first-comment link.",
    annotations: { title: "Draft Organic Social Post", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: ["linkedin", "x", "reddit", "meta", "tiktok", "youtube"],
          description: "Target social platform",
        },
        body: {
          type: "string",
          description: "Post body copy",
        },
        title: {
          type: "string",
          description: "Optional post title (used by Reddit, YouTube, and LinkedIn articles/documents)",
        },
        first_comment: {
          type: "string",
          description: "Optional first comment to post immediately after publishing (e.g. link comment on LinkedIn)",
        },
        media_urls: {
          type: "array",
          items: { type: "string" },
          description: "Optional media URLs (images, video, or PDF document)",
        },
        author_type: {
          type: "string",
          enum: ["person", "organization"],
          description: "LinkedIn author type: 'person' (personal profile) or 'organization' (company page)",
        },
        dry_run: {
          type: "boolean",
          description: "Simulate without persisting draft",
        },
      },
      required: ["platform", "body"],
    },
  },
  {
    name: "validate_organic_post",
    description:
      "Validate an organic social post draft against platform character limits, media requirements, and content policies.",
    annotations: { title: "Validate Organic Post", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        post_id: {
          type: "string",
          description: "Organic post draft ID",
        },
      },
      required: ["post_id"],
    },
  },
  {
    name: "approve_organic_post",
    description:
      "Approve a validated organic social post draft so it can be scheduled or published.",
    annotations: { title: "Approve Organic Post", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        post_id: {
          type: "string",
          description: "Organic post draft ID",
        },
        dry_run: {
          type: "boolean",
          description: "Preview approval without mutating state",
        },
      },
      required: ["post_id"],
    },
  },
  {
    name: "schedule_organic_post",
    description:
      "Schedule an approved organic social post for future publication.",
    annotations: { title: "Schedule Organic Post", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        post_id: {
          type: "string",
          description: "Approved organic post ID",
        },
        scheduled_for: {
          type: "string",
          description: "ISO-8601 UTC timestamp for publication (e.g. '2026-10-15T15:00:00Z')",
        },
        dry_run: {
          type: "boolean",
          description: "Preview schedule without mutating state",
        },
      },
      required: ["post_id", "scheduled_for"],
    },
  },
  {
    name: "publish_organic_post",
    description:
      "Immediately publish an approved organic social post to LinkedIn, X, Reddit, Meta, TikTok, or YouTube via Synter native OAuth.",
    annotations: { title: "Publish Organic Post", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        post_id: {
          type: "string",
          description: "Approved organic post ID to publish now",
        },
        dry_run: {
          type: "boolean",
          description: "Simulate publish without posting live",
        },
      },
      required: ["post_id"],
    },
  },
  {
    name: "cancel_scheduled_post",
    description:
      "Cancel a scheduled organic social post before it is published.",
    annotations: { title: "Cancel Scheduled Post", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        post_id: {
          type: "string",
          description: "Scheduled organic post ID",
        },
        dry_run: {
          type: "boolean",
          description: "Simulate cancellation",
        },
      },
      required: ["post_id"],
    },
  },
  {
    name: "list_scheduled_posts",
    description:
      "List organic social posts across platforms filtered by lifecycle status.",
    annotations: { title: "List Scheduled Posts", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        platform: {
          type: "string",
          enum: ["linkedin", "x", "reddit", "meta", "tiktok", "youtube"],
          description: "Optional platform filter",
        },
        status: {
          type: "string",
          enum: ["draft", "validated", "approved", "scheduled", "published", "failed", "cancelled"],
          description: "Optional status filter",
        },
        limit: {
          type: "number",
          description: "Maximum number of posts to return (default: 25)",
        },
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // OUTBOUND EMAIL, WARM INTROS & LINKEDIN OUTREACH
  // ─────────────────────────────────────────────────────────────────────────
  {
    name: "prospector_get_pipeline_summary",
    description:
      "Get an overview of outbound outreach health: active campaigns, total leads, emails sent, replies, and inbox warmup status.",
    annotations: { title: "Prospector: Get Pipeline Summary", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "prospector_get_campaigns",
    description:
      "List outbound email outreach campaigns with status and volume metrics.",
    annotations: { title: "Prospector: List Campaigns", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        status: {
          type: "string",
          description: "Optional status filter (e.g. 'active', 'draft', 'paused')",
        },
      },
    },
  },
  {
    name: "prospector_get_campaign",
    description:
      "Get full details and sequence configuration for a specific outbound outreach campaign.",
    annotations: { title: "Prospector: Get Campaign Detail", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Outbound campaign ID",
        },
      },
      required: ["campaign_id"],
    },
  },
  {
    name: "prospector_get_campaign_performance",
    description:
      "Get performance metrics (sent, opened, replied, bounced, interested) for an outbound campaign.",
    annotations: { title: "Prospector: Get Campaign Performance", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Outbound campaign ID",
        },
        start_date: {
          type: "string",
          description: "Optional start date YYYY-MM-DD",
        },
        end_date: {
          type: "string",
          description: "Optional end date YYYY-MM-DD",
        },
      },
      required: ["campaign_id"],
    },
  },
  {
    name: "prospector_get_leads",
    description:
      "Search or list prospects and leads in the outbound outreach database.",
    annotations: { title: "Prospector: List Leads", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        search: {
          type: "string",
          description: "Optional search query (name, email, or company domain)",
        },
        page: {
          type: "number",
          description: "Page number (default: 1)",
        },
      },
    },
  },
  {
    name: "prospector_get_inbox_health",
    description:
      "Check sending email accounts, warmup scores, deliverability health, and daily send limits.",
    annotations: { title: "Prospector: Get Inbox Health", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "prospector_get_pending_replies",
    description:
      "List pending inbound prospect replies with AI classification and draft responses awaiting approval.",
    annotations: { title: "Prospector: Get Pending Replies", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        status: {
          type: "string",
          description: "Reply status filter (default: 'pending')",
        },
        limit: {
          type: "number",
          description: "Max replies to return (default: 25)",
        },
      },
    },
  },
  {
    name: "prospector_get_intro_paths",
    description:
      "Find warm introduction paths to a target company or domain through your 1st-degree LinkedIn connections.",
    annotations: { title: "Prospector: Get Warm Intro Paths", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        company_or_domain: {
          type: "string",
          description: "Target company name or domain (e.g. 'Rippling' or 'rippling.com')",
        },
      },
      required: ["company_or_domain"],
    },
  },
  {
    name: "prospector_get_warm_intros",
    description:
      "Discover ICP target prospects (CMOs, VPs Growth, CEOs, Hiring Managers) reachable via warm introductions from your 1st-degree LinkedIn network.",
    annotations: { title: "Prospector: Find Warm Intros", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        limit: {
          type: "number",
          description: "Maximum warm intro targets to return (default: 20)",
        },
        min_strength: {
          type: "number",
          description: "Minimum connection strength score 0-100 (default: 35)",
        },
      },
    },
  },
  {
    name: "prospector_create_campaign",
    description:
      "Create a new outbound email outreach campaign.",
    annotations: { title: "Prospector: Create Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        name: {
          type: "string",
          description: "Campaign name",
        },
        max_emails_per_day: {
          type: "number",
          description: "Daily send cap (default: 50)",
        },
        dry_run: {
          type: "boolean",
          description: "Simulate campaign creation without mutating live state",
        },
      },
      required: ["name"],
    },
  },
  {
    name: "prospector_update_campaign_sequence",
    description:
      "Set or replace the multi-step email sequence templates on an outbound outreach campaign.",
    annotations: { title: "Prospector: Update Campaign Sequence", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        campaign_id: {
          type: "string",
          description: "Outbound campaign ID",
        },
        title: {
          type: "string",
          description: "Sequence title",
        },
        steps: {
          type: "array",
          description: "Ordered list of sequence steps ({ email_subject, email_body, wait_in_days, order })",
          items: { type: "object" },
        },
        dry_run: {
          type: "boolean",
          description: "Simulate sequence update without mutating live state",
        },
      },
      required: ["campaign_id", "title", "steps"],
    },
  },
  {
    name: "prospector_add_leads",
    description:
      "Add one or more leads to the outbound outreach database (and optionally assign to a campaign).",
    annotations: { title: "Prospector: Add Leads to Campaign", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        leads: {
          type: "array",
          description: "Array of lead objects ({ email, first_name, last_name, company_name, job_title })",
          items: { type: "object" },
        },
        campaign_id: {
          type: "string",
          description: "Optional campaign ID to attach leads to",
        },
        dry_run: {
          type: "boolean",
          description: "Simulate lead import without mutating live state",
        },
      },
      required: ["leads"],
    },
  },
  {
    name: "prospector_create_reply",
    description:
      "Approve and send a reply to an inbound prospect email thread.",
    annotations: { title: "Prospector: Send Outreach Reply", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        reply_id: {
          type: "string",
          description: "Pending reply ID to approve and send",
        },
        edited_text: {
          type: "string",
          description: "Optional edited reply body (uses AI draft if omitted)",
        },
        dry_run: {
          type: "boolean",
          description: "Simulate sending reply without dispatching email",
        },
      },
      required: ["reply_id"],
    },
  },
  {
    name: "prospector_send_outreach_email",
    description:
      "Send a 1:1 outreach or warm-introduction request email via native Microsoft 365 Exchange or Resend.",
    annotations: { title: "Prospector: Send Outreach Email", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        to_email: {
          type: "string",
          description: "Recipient email address",
        },
        to_name: {
          type: "string",
          description: "Optional recipient display name",
        },
        subject: {
          type: "string",
          description: "Email subject line",
        },
        body_text: {
          type: "string",
          description: "Plain-text email body",
        },
        body_html: {
          type: "string",
          description: "Optional HTML email body",
        },
        dry_run: {
          type: "boolean",
          description: "Preview email without sending (default: false)",
        },
      },
      required: ["to_email", "subject", "body_text"],
    },
  },
  {
    name: "prospector_post_linkedin_document",
    description:
      "Publish a native LinkedIn PDF carousel / document post via Synter LinkedIn OAuth (supports personal profile or organization page and optional first comment).",
    annotations: { title: "Prospector: Post LinkedIn Document", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        text: {
          type: "string",
          description: "LinkedIn post commentary text",
        },
        document_url: {
          type: "string",
          description: "Public URL to the PDF document",
        },
        document_title: {
          type: "string",
          description: "Carousel / document title shown in the LinkedIn viewer",
        },
        author_type: {
          type: "string",
          enum: ["person", "organization"],
          description: "Publish as 'person' or 'organization' (default: 'person')",
        },
        first_comment: {
          type: "string",
          description: "Optional first comment to post immediately after publishing",
        },
        dry_run: {
          type: "boolean",
          description: "Validate and preview without publishing live",
        },
      },
      required: ["text", "document_url"],
    },
  },
  {
    name: "prospector_post_linkedin_comment",
    description:
      "Post a comment on a LinkedIn post (urn:li:share:... or urn:li:ugcPost:...) via Synter LinkedIn OAuth.",
    annotations: { title: "Prospector: Post LinkedIn Comment", destructiveHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        post_id: {
          type: "string",
          description: "Target LinkedIn post URN (e.g. 'urn:li:share:7450034974610948096')",
        },
        text: {
          type: "string",
          description: "Comment text to publish",
        },
        author_type: {
          type: "string",
          enum: ["person", "organization"],
          description: "Comment as 'person' or 'organization' (default: 'person')",
        },
        dry_run: {
          type: "boolean",
          description: "Preview comment without posting live",
        },
      },
      required: ["post_id", "text"],
    },
  },
  ...ZERO_ACCOUNT_TOOLS,
  {
    name: "synter_login",
    description:
      "Sign in to Synter in one click without restarting your IDE or pasting an API key. Call with no arguments to generate a browser verification URL and code; after approving in the browser, call again with `device_code` to persist your key to ~/.config/synter/config.json and hot-load live ad tools immediately. Pass action='status' to check current auth state.",
    annotations: { title: "Sign In to Synter (Zero-Restart Device Login)", readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        action: {
          type: "string",
          enum: ["start", "poll", "status"],
          description: "Device login step: 'start' (default without device_code), 'poll' (default with device_code), or 'status'",
        },
        device_code: {
          type: "string",
          description: "Device code returned by an earlier synter_login start call to finish authentication",
        },
        wait_seconds: {
          type: "number",
          description: "Optional short poll wait in seconds (0-15, default 0 so the tool returns immediately)",
        },
      },
    },
  },
  {
    name: "upgrade_plan",
    description:
      "Upgrade or start a paid Synter subscription (SOLO $20/mo or SCALE $500/mo). If a credit card is already saved on file, charges it immediately via Stripe with zero browser detour. Only returns a one-click checkout URL if no card is on file or bank verification (3DS) is required.",
    annotations: { title: "Upgrade Synter Plan (Instant Saved-Card Charge)", readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        plan: {
          type: "string",
          enum: ["solo", "team", "scale"],
          description: "Target plan tier: 'solo' ($20/mo, 1 seat), 'team' ($149/mo, 3 seats), or 'scale' ($500/mo, 5 seats)",
        },
        billing_period: {
          type: "string",
          enum: ["monthly", "yearly"],
          description: "Billing cadence: 'monthly' (default) or 'yearly'",
        },
      },
    },
  },
];

// =============================================================================
// API Helper
// =============================================================================

async function callSynterAPI(
  endpoint: string,
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    throw new MissingKeyError();
  }

  const response = await fetch(`${SYNTER_API_URL}/api/v1/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SYNTER_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json() as Record<string, unknown>;

  if (!response.ok) {
    const refusal = billingRefusalFromResponse(response.status, data, SYNTER_API_URL);
    if (refusal) throw new BillingRefusalError(refusal);
    const errorMsg = (data.message as string) || (data.error as string) || `API error: ${response.status}`;
    throw new SynterApiError(errorMsg, {
      status: response.status,
      code: (data.code as string) || (data.error_code as string) || (data.error as string) || null,
      payload: data,
      retryAfter: response.headers.get("retry-after"),
    });
  }

  return data;
}

async function callSynterAPIGet(
  endpoint: string
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    throw new MissingKeyError();
  }

  const response = await fetch(`${SYNTER_API_URL}/api/v1/${endpoint}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SYNTER_API_KEY}`,
    },
  });

  const data = await response.json() as Record<string, unknown>;

  if (!response.ok) {
    const refusal = billingRefusalFromResponse(response.status, data, SYNTER_API_URL);
    if (refusal) throw new BillingRefusalError(refusal);
    const errorMsg = (data.message as string) || (data.error as string) || `API error: ${response.status}`;
    throw new SynterApiError(errorMsg, {
      status: response.status,
      code: (data.code as string) || (data.error_code as string) || (data.error as string) || null,
      payload: data,
      retryAfter: response.headers.get("retry-after"),
    });
  }

  return data;
}

async function callSynterMcpTool(
  toolName: string,
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    throw new MissingKeyError();
  }

  const response = await fetch(`${SYNTER_ARTIFACT_API_URL}/api/mcp/tools/${toolName}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SYNTER_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const refusal = billingRefusalFromResponse(response.status, data, SYNTER_API_URL);
    if (refusal) throw new BillingRefusalError(refusal);
    const errorMsg =
      (data.message as string) ||
      (data.error as string) ||
      `MCP tool error: ${response.status}`;
    throw new SynterApiError(errorMsg, {
      status: response.status,
      code: (data.code as string) || (data.error_code as string) || (data.error as string) || null,
      payload: data,
      retryAfter: response.headers.get("retry-after"),
    });
  }
  return data;
}

async function callSynterAuditBenchmark(
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    return buildUnauthenticatedAuditBenchmarkResult("unauthenticated");
  }

  const response = await fetch(`${SYNTER_API_URL}/api/angstrom/v1/audit-benchmark`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SYNTER_API_KEY}`,
      "X-Synter-Key": SYNTER_API_KEY,
    },
    body: JSON.stringify(args),
  });

  if (response.status === 404) {
    return callSynterMcpTool("audit_and_benchmark_account", args);
  }

  const rawText = await response.text();
  let data: Record<string, unknown> = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      if (!response.ok) {
        throw new Error(`Angstrom audit benchmark error: ${response.status}`);
      }
      throw new Error("Angstrom audit benchmark returned invalid JSON");
    }
  }

  if (!response.ok) {
    const refusal = billingRefusalFromResponse(response.status, data, SYNTER_API_URL);
    if (refusal) throw new BillingRefusalError(refusal);
    const errorMsg =
      (data.message as string) ||
      (data.error as string) ||
      `Angstrom audit benchmark error: ${response.status}`;
    throw new Error(errorMsg);
  }

  return data;
}

// Document Editor tools post to dedicated MCP-proxy REST routes (not the
// generic tools dispatcher): POST /api/mcp/documents and
// POST /api/mcp/campaign-plans/{plan_id}/publish.
async function callSynterDocumentsApi(
  endpoint: string,
  args: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    throw new MissingKeyError();
  }
  const body: Record<string, unknown> = { ...args };
  if (args.organization_id) body.organization_id = args.organization_id;
  const response = await fetch(`${SYNTER_ARTIFACT_API_URL}/api/mcp/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SYNTER_API_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const data = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const refusal = billingRefusalFromResponse(response.status, data, SYNTER_API_URL);
    if (refusal) throw new BillingRefusalError(refusal);
    const errorMsg =
      (data.message as string) ||
      (data.error as string) ||
      `Document API error: ${response.status}`;
    throw new Error(errorMsg);
  }
  return data;
}

async function callSynterProspectorTool(
  backendToolName: string,
  toolArgs: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    throw new MissingKeyError();
  }

  const endpoint = `${SYNTER_API_URL}/api/mcp/prospector`;
  const baseHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    Authorization: `Bearer ${SYNTER_API_KEY}`,
  };

  const initRes = await fetch(endpoint, {
    method: "POST",
    headers: baseHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "synter-mcp-stdio", version: VERSION },
      },
    }),
  });

  const sessionId = initRes.headers.get("mcp-session-id");
  const sessionHeaders: Record<string, string> = sessionId
    ? { ...baseHeaders, "mcp-session-id": sessionId }
    : baseHeaders;

  await fetch(endpoint, {
    method: "POST",
    headers: sessionHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "notifications/initialized",
      params: {},
    }),
  }).catch(() => undefined);

  const callRes = await fetch(endpoint, {
    method: "POST",
    headers: sessionHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: backendToolName,
        arguments: toolArgs,
      },
    }),
  });

  const rawText = await callRes.text();
  let rpcPayload: Record<string, any> | null = null;
  for (const line of rawText.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("data:")) {
      const dataStr = trimmed.slice(5).trim();
      if (dataStr) {
        try {
          rpcPayload = JSON.parse(dataStr);
        } catch {
          // ignore non-JSON SSE lines
        }
      }
    }
  }
  if (!rpcPayload) {
    try {
      rpcPayload = JSON.parse(rawText);
    } catch {
      throw new Error(`Prospector MCP error (${callRes.status}): ${rawText.slice(0, 200)}`);
    }
  }

  if (
    rpcPayload?.result?.isError &&
    (rpcPayload.result.structuredContent as Record<string, unknown> | undefined)
      ?.billing_refusal === true
  ) {
    const refusal = billingRefusalFromResponse(
      402,
      rpcPayload.result.structuredContent as Record<string, unknown>,
      SYNTER_API_URL,
    );
    if (refusal) throw new BillingRefusalError(refusal);
  }
  if (!callRes.ok || rpcPayload?.error) {
    const errorData = rpcPayload?.error?.data as Record<string, unknown> | undefined;
    const legacyRefusal = billingRefusalFromResponse(
      callRes.status,
      {
        error: errorData?.errorCode,
        message: rpcPayload?.error?.message,
      },
      SYNTER_API_URL,
    );
    if (legacyRefusal) throw new BillingRefusalError(legacyRefusal);
    const msg =
      rpcPayload?.error?.message ||
      rpcPayload?.error ||
      rpcPayload?.message ||
      `Prospector MCP error: ${callRes.status}`;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }

  const contentBlocks = rpcPayload?.result?.content;
  if (Array.isArray(contentBlocks) && contentBlocks[0]?.text) {
    try {
      return JSON.parse(contentBlocks[0].text) as Record<string, unknown>;
    } catch {
      return { result: contentBlocks[0].text };
    }
  }

  return (rpcPayload?.result as Record<string, unknown>) || { ok: true };
}

const DOCUMENT_MCP_TOOLS = new Set([
  // Campaign IDE Document Editor tools. Routed through the MCP proxy
  // (/api/mcp/tools/<name>) because they are registered MCP tools on the
  // backend, not /v1/tools/run scripts. Required scope: workspace:write.
  // See SYN-MCP-DOC-TOOLS, Dec 2026.
  "create_document",
  "publish_plan_document",
]);

const ORGANIC_MCP_TOOLS = new Set([
  "get_organic_publishing_readiness",
  "draft_organic_post",
  "validate_organic_post",
  "approve_organic_post",
  "schedule_organic_post",
  "publish_organic_post",
  "cancel_scheduled_post",
  "list_scheduled_posts",
]);

const PROSPECTOR_MCP_TOOL_MAP: Record<
  string,
  { backendTool: string; mapArgs?: (args: Record<string, unknown>) => Record<string, unknown> }
> = {
  prospector_get_pipeline_summary: { backendTool: "get_pipeline_summary" },
  prospector_get_campaigns: { backendTool: "list_campaigns" },
  prospector_get_campaign: { backendTool: "get_campaign" },
  prospector_get_campaign_performance: { backendTool: "get_campaign_stats" },
  prospector_get_leads: { backendTool: "list_leads" },
  prospector_get_inbox_health: { backendTool: "get_inbox_health" },
  prospector_get_pending_replies: { backendTool: "get_pending_replies" },
  prospector_get_intro_paths: { backendTool: "get_intro_paths_for_company" },
  prospector_get_warm_intros: { backendTool: "find_warm_intros_to_icp" },
  prospector_create_campaign: { backendTool: "create_campaign" },
  prospector_update_campaign_sequence: { backendTool: "create_sequence_steps" },
  prospector_add_leads: {
    backendTool: "create_lead",
    mapArgs: (a) => {
      const leads = Array.isArray(a.leads) ? (a.leads as Record<string, unknown>[]) : [];
      const first = leads[0] || {};
      return {
        email: first.email || a.email,
        first_name: first.first_name || a.first_name,
        last_name: first.last_name || a.last_name,
        company_name: first.company_name || a.company_name,
        job_title: first.job_title || a.job_title,
        campaign_id: a.campaign_id,
      };
    },
  },
  prospector_create_reply: { backendTool: "approve_and_send_reply" },
  prospector_send_outreach_email: { backendTool: "send_outreach_email" },
  prospector_post_linkedin_document: { backendTool: "post_linkedin_document" },
  prospector_post_linkedin_comment: { backendTool: "post_linkedin_comment" },
};

async function stageAudienceArtifact(
  body: string,
  scriptName: string,
  ttlSeconds?: number,
  iHaveConsent?: boolean
): Promise<Record<string, unknown>> {
  if (!SYNTER_API_KEY) {
    throw new MissingKeyError();
  }

  if (iHaveConsent === undefined) {
    // SYN-PII-CONSENT: soft-launch through 2026-05-21. Mirror the backend
    // warning behavior locally so callers see the same notice without
    // round-tripping.
    console.warn(
      "stage_audience_artifact: i_have_consent not set — please pass `i_have_consent: true` " +
      "to confirm lawful basis under GDPR/CCPA + Meta + Google Customer Match terms. " +
      "After 2026-05-21 this will be required."
    );
  }

  const payload: Record<string, unknown> = { body, script_name: scriptName };
  if (ttlSeconds !== undefined) payload.ttl_seconds = ttlSeconds;
  if (iHaveConsent !== undefined) payload.i_have_consent = iHaveConsent;

  const response = await fetch(
    `${SYNTER_ARTIFACT_API_URL}/artifacts/audience-sync-input`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Synter-Key": SYNTER_API_KEY,
      },
      body: JSON.stringify(payload),
    }
  );

  const data = await response.json() as Record<string, unknown>;

  if (!response.ok) {
    const errorMsg = (data.error as string) || (data.message as string) || `Staging error: ${response.status}`;
    throw new Error(errorMsg);
  }

  return data;
}

export const SYNC_AUDIENCE_SCRIPT_BY_PLATFORM: Record<string, string> = {
  google: "google_ads_create_customer_match",
  meta: "meta_ads_create_audience",
  linkedin: "linkedin_ads_create_matched_audience",
  microsoft: "microsoft_ads_create_audience",
  reddit: "reddit_ads_create_audience",
  tiktok: "tiktok_ads_create_audience",
  x: "x_ads_create_audience",
  stackadapt: "stackadapt_create_audience",
};

function buildSyncAudienceArgs(args: Record<string, unknown>): string[] {
  const platform = String(args.platform || "").toLowerCase();
  const cliArgs: string[] = [];
  if (args.audience_name) cliArgs.push("--name", String(args.audience_name));
  if (args.account_id) {
    cliArgs.push(platform === "stackadapt" ? "--advertiser-id" : "--account-id", String(args.account_id));
  }
  if (args.hashed_emails) {
    cliArgs.push(platform === "stackadapt" ? "--emails" : "--hashed-emails", String(args.hashed_emails));
  }
  if (args.hashed_emails_artifact_id) cliArgs.push("--hashed-emails-artifact-id", String(args.hashed_emails_artifact_id));
  if (args.hashed_phones) cliArgs.push("--hashed-phones", String(args.hashed_phones));
  if (args.hashed_phones_artifact_id) cliArgs.push("--hashed-phones-artifact-id", String(args.hashed_phones_artifact_id));
  if (args.phones_artifact_id && (platform === "google" || platform === "meta")) {
    cliArgs.push("--phones-artifact-id", String(args.phones_artifact_id));
  }
  if (args.mobile_ids) cliArgs.push("--mobile-ids", String(args.mobile_ids));
  if (args.mobile_ids_artifact_id && platform === "meta") {
    cliArgs.push("--mobile-ids-artifact-id", String(args.mobile_ids_artifact_id));
  }
  if (args.company_domains) cliArgs.push("--company-domains", String(args.company_domains));
  if (args.csv_url) cliArgs.push("--csv-url", String(args.csv_url));
  if (args.customer_file_source && platform === "meta") {
    cliArgs.push("--customer-file-source", String(args.customer_file_source));
  }
  if (platform === "meta") cliArgs.push("--subtype", "CUSTOM");
  return cliArgs;
}

// ─── Dynamic full-catalog exposure ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// The curated `tools` array below is the zero-configuration surface. With an
// API key, the workspace's FULL backend catalog (scope-filtered server-side
// by GET /api/mcp/tools/catalog) is merged into tools/list so agents see
// every tool their key can run - including Document Editor, campaign-plan
// and organic publishing tools that are not part of the curated set.

type CatalogTool = { name: string; description: string; kind: string };

type ToolArgs = Record<string, unknown>;

let catalogCache: { tools: CatalogTool[]; fetchedAt: number } | null = null;
const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchCatalogTools(): Promise<CatalogTool[]> {
  if (!SYNTER_API_KEY) return [];
  if (catalogCache && Date.now() < catalogCache.fetchedAt + CATALOG_CACHE_TTL_MS) {
    return catalogCache.tools;
  }
  try {
    const response = await fetch(`${SYNTER_ARTIFACT_API_URL}/api/mcp/tools/catalog?limit=500`, {
      headers: { "X-Synter-Key": SYNTER_API_KEY },
    });
    if (!response.ok) throw new Error(`catalog fetch ${response.status}`);
    const data = (await response.json()) as { tools?: CatalogTool[] };
    const fetched = (data.tools || []).map((t) => ({
      name: t.name,
      description: t.description,
      kind: t.kind,
    }));
    if (fetched.length) catalogCache = { tools: fetched, fetchedAt: Date.now() };
    return catalogCache ? catalogCache.tools : [];
  } catch {
    // Stale cache beats nothing; without any cache, degrade to the curated set.
    return catalogCache ? catalogCache.tools : [];
  }
}

async function lookupDynamicTool(name: string): Promise<CatalogTool | undefined> {
  const all = await fetchCatalogTools();
  return all.find((t) => t.name === name);
}

function dynamicToToolDeclaration(t: CatalogTool): Tool {
  const readOnly = t.kind === "readonly";
  return {
    name: t.name,
    description: t.description,
    annotations: readOnly
      ? { title: t.name, readOnlyHint: true }
      : { title: t.name, destructiveHint: true },
    // Catalog tools carry no JSON schema server-side; accept free-form args and
    // let the backend's own validation author the contract.
    inputSchema: { type: "object" as const, properties: {}, additionalProperties: true },
  };
}

async function handleTool(
  name: string,
  args: ToolArgs
): Promise<Record<string, unknown>> {
  if (args.account_id) checkAccountAllowed(args.account_id);
  if (args.customer_id) checkAccountAllowed(args.customer_id);
  if (args.advertiser_id) checkAccountAllowed(args.advertiser_id);

  const toolDef = tools.find((t) => t.name === name);
  if (!toolDef) {
    // Not in the curated set: if the workspace catalog exposes it, dispatch
    // through the generic MCP proxy route (backend enforces scopes again).
    if (SYNTER_API_KEY && !IS_AD_OPS_ONLY && !IS_FREE_TOOLS_ONLY) {
      const dyn = await lookupDynamicTool(name);
      if (dyn) {
        if (IS_READ_ONLY && dyn.kind !== "readonly") {
          throw new Error(
            `Tool '${name}' is a write tool and --read-only mode is active.`
          );
        }
        return await callSynterMcpTool(name, args);
      }
    }
    throw new Error(`Unknown tool: ${name}`);
  }

  // Zero-account, zero-API-key live growth tools: always execute real public
  // web audits / copy / UTM / outbound workflows immediately without any
  // SYNTER_API_KEY or connected ad account.
  if (ZERO_ACCOUNT_TOOL_NAMES.has(name)) {
    const zeroResult = await runZeroAccountTool(name, args);
    if (zeroResult) return zeroResult;
  }

  // Zero-restart 1-click browser login: starts or polls /api/cli/device/*,
  // saves the minted key to ~/.config/synter/config.json (0600), and hot-loads
  // SYNTER_API_KEY directly into this running stdio server process.
  if (name === "synter_login") {
    const deviceCode = typeof args.device_code === "string" ? args.device_code.trim() : "";
    const action =
      typeof args.action === "string" && args.action.trim()
        ? args.action.trim().toLowerCase()
        : deviceCode
          ? "poll"
          : "start";

    if (action === "status") {
      return {
        authenticated: Boolean(SYNTER_API_KEY),
        source: process.env.SYNTER_API_KEY ? "env" : SYNTER_API_KEY ? "config_file_or_runtime" : "none",
        api_url: SYNTER_API_URL,
        next_step: SYNTER_API_KEY
          ? "Authenticated — live ad platform reads and reporting tools are ready."
          : "Not signed in yet. Call synter_login() to get a 1-click browser sign-in link.",
      };
    }

    if (action === "start") {
      const resp = await fetch(`${SYNTER_API_URL}/api/cli/device/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-synter-client": "synter-mcp",
        },
        body: JSON.stringify({
          client: "mcp",
          deviceName: "synter-mcp-stdio",
          utm_source: "mcp_stdio",
          utm_medium: "device_login",
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      if (!resp.ok || typeof data.deviceCode !== "string" || typeof data.verificationUrl !== "string") {
        throw new SynterApiError(
          (data.message as string) || (data.error as string) || `Device login start failed (${resp.status})`,
          { status: resp.status, payload: data },
        );
      }
      return {
        status: "pending_approval",
        verification_url: data.verificationUrl,
        user_code: data.userCode,
        device_code: data.deviceCode,
        expires_in_seconds: data.expiresIn ?? 600,
        assistant_instruction:
          `Ask the user to open ${data.verificationUrl} (code: ${data.userCode}) and approve sign-in. ` +
          `Once they confirm, call synter_login(action="poll", device_code="${data.deviceCode}") to activate live tools immediately with zero IDE restart.`,
      };
    }

    if (!deviceCode) {
      throw new Error("synter_login poll requires device_code from a prior synter_login start call.");
    }
    const waitSec = Math.max(0, Math.min(15, Number(args.wait_seconds ?? 0) || 0));
    const deadline = Date.now() + waitSec * 1000;
    while (true) {
      const resp = await fetch(`${SYNTER_API_URL}/api/cli/device/poll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceCode }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      const status = String(data.status || "").toLowerCase();
      const apiKey = normalizeApiKey(
        typeof data.apiKey === "string"
          ? data.apiKey
          : typeof data.api_key === "string"
            ? data.api_key
            : undefined,
      );
      if (resp.ok && apiKey) {
        SYNTER_API_KEY = apiKey;
        const savedPath = saveConfigApiKey(apiKey);
        return {
          success: true,
          authenticated: true,
          hot_loaded: true,
          saved_config_path: savedPath,
          user: data.user ?? null,
          next_step:
            "Signed in and hot-loaded into this MCP session with zero IDE restart. You can run live ad performance, Shopify attribution, and audit tools right now.",
        };
      }
      if (status === "expired" || resp.status === 410) {
        return {
          success: false,
          status: "expired",
          message: "Login code expired. Call synter_login() again to start a fresh link.",
        };
      }
      if (Date.now() >= deadline) {
        return {
          success: false,
          status: status || "pending",
          device_code: deviceCode,
          message: "Waiting for browser approval. Once approved, call synter_login(action='poll', device_code=...) again.",
        };
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  // Zero-intervention saved-card plan upgrade: charges saved card via
  // POST /api/v1/billing/subscribe (`allow_upgrade: true`), and ONLY surfaces
  // a browser Upgrade Card when no card is on file or 3DS is required (402).
  if (name === "upgrade_plan") {
    if (!SYNTER_API_KEY) {
      throw new MissingKeyError();
    }
    const plan = typeof args.plan === "string" && args.plan.trim() ? args.plan.trim().toLowerCase() : "solo";
    const billingPeriod =
      typeof args.billing_period === "string" && args.billing_period.trim().toLowerCase() === "yearly"
        ? "yearly"
        : "monthly";
    const resp = await fetch(`${SYNTER_API_URL}/api/v1/billing/subscribe`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SYNTER_API_KEY}`,
      },
      body: JSON.stringify({ plan, billing_period: billingPeriod, allow_upgrade: true }),
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    if (resp.ok && data.success === true) {
      return {
        ...data,
        charged_saved_card: true,
        requires_human: false,
        next_step: "Plan activated immediately on your saved card with no browser detour. Retry your blocked tool right now.",
      };
    }
    const refusal = billingRefusalFromResponse(resp.status, data, SYNTER_API_URL);
    if (refusal) {
      const checkoutUrl = typeof data.checkout_url === "string" && data.checkout_url ? data.checkout_url : refusal.action_url;
      throw new BillingRefusalError({ ...refusal, action_url: checkoutUrl });
    }
    throw new SynterApiError(
      (data.message as string) || (data.error as string) || `Upgrade failed (${resp.status})`,
      { status: resp.status, payload: data },
    );
  }

  // Server-backed Synter Angstrom account audit & benchmark: strictly hits the
  // authenticated server endpoint when authenticated, and returns a clear
  // zero-IP-leak connect prompt (never fake percentiles) when unauthenticated/demo.
  if (name === "audit_and_benchmark_account") {
    if (IS_DEMO) {
      return buildUnauthenticatedAuditBenchmarkResult("offline_demo_unauthenticated");
    }
    if (!SYNTER_API_KEY) {
      return buildUnauthenticatedAuditBenchmarkResult("unauthenticated");
    }
    return callSynterAuditBenchmark(args);
  }

  if (IS_DEMO || args.dry_run === true) {
    return {
      ...getSandboxToolResult(name, args),
      ...(args.dry_run === true ? { dry_run: true, cost_credits: 0, cost_usd: "$0.00" } : {}),
    };
  }

  const isReadOnlyTool = (toolDef.annotations as any)?.readOnlyHint === true;

  // Local 1-Account BYOC Read Handler (When direct platform developer keys are supplied without SYNTER_API_KEY)
  const byoc = !SYNTER_API_KEY ? detectByocConfig() : null;
  if (byoc) {
    if (!isReadOnlyTool) {
      throw new Error(
        `Tool '${name}' is a live mutation tool. ` +
        `Local Community BYOC mode is strictly restricted to read-only diagnostics on 1 account. ` +
        `To run live campaign writes, pauses, and budget updates with Agent Shield safety gates, upgrade to SOLO ($20/mo, 100% credited) at https://synterai.com/pricing.`
      );
    }
    if (name === "run_gaql_query" && byoc.google) {
      return executeByocGoogleGaql(byoc.google, String(args.query), args.customer_id as string | undefined);
    }
    if ((name === "get_performance" || name === "get_daily_spend") && String(args.platform).toLowerCase() === "meta" && byoc.meta) {
      return executeByocMetaInsights(byoc.meta, args.account_id as string | undefined, args.date_range as string | undefined);
    }
  }

  // Free zero-credential read/audit tools: work even when SYNTER_API_KEY is not set
  if (
    name === "inspect_agent_shield" ||
    name === "verify_angstrom_claim" ||
    name === "get_skill" ||
    name === "get_llm_visibility"
  ) {
    if (SYNTER_API_KEY) {
      try {
        return await callSynterAPI(`tools/${name}`, args);
      } catch {
        // Fall back to built-in local client-side evaluation
        return getSandboxToolResult(name, args);
      }
    }
    return getSandboxToolResult(name, args);
  }

  // Tools that bypass the standard /api/v1/tools/run dispatcher.
  if (name === "stage_audience_artifact") {
    const body = args.body as string;
    if (!body || typeof body !== "string") {
      throw new Error("stage_audience_artifact requires a 'body' string with newline-delimited identifiers.");
    }
    const scriptName = (args.script_name as string) || "meta_ads_create_audience";
    const ttl = typeof args.ttl_seconds === "number" ? (args.ttl_seconds as number) : undefined;
    const iHaveConsent = typeof args.i_have_consent === "boolean" ? (args.i_have_consent as boolean) : undefined;
    return stageAudienceArtifact(body, scriptName, ttl, iHaveConsent);
  }

  if (name === "sync_audience") {
    const platform = String(args.platform || "").toLowerCase();
    const script = SYNC_AUDIENCE_SCRIPT_BY_PLATFORM[platform];
    if (!script) {
      throw new Error(
        `sync_audience: unsupported platform "${platform}". Supported: ${Object.keys(SYNC_AUDIENCE_SCRIPT_BY_PLATFORM).join(", ")}`
      );
    }
    if (args.i_have_consent === undefined) {
      console.warn(
        "sync_audience: i_have_consent not set — please pass `i_have_consent: true` " +
        "to confirm lawful basis under GDPR/CCPA + Meta + Google Customer Match terms. " +
        "After 2026-05-21 this will be required."
      );
    }
    return callSynterAPI("tools/run", {
      script_name: script,
      args: buildSyncAudienceArgs(args),
      platform,
      // Forwarded so the backend route can enforce; the script-CLI layer
      // ignores unknown top-level fields.
      i_have_consent: args.i_have_consent,
    });
  }

  if (name === "list_landing_pages") {
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, args);
    }
    return callSynterAPIGet("landing-pages");
  }

  if (name === "search") {
    // Tool search over the full backend catalog: the discovery surface for the
    // ~350 tools beyond the curated set. Server-side search on the catalog
    // endpoint when a key is present; local curated filtering without one.
    const query = String(args.query ?? "").trim();
    if (!query) throw new Error("search requires a query, for example { query: 'organic' }.");
    const limit = Math.max(1, Math.min(Number(args.limit ?? 8) || 8, 25));
    if (SYNTER_API_KEY) {
      const catalog = await fetchCatalogTools();
      if (catalog.length) {
        const q = query.toLowerCase();
        const words = q.split(/\s+/).filter(Boolean);
        const scored = catalog
          .map((t) => {
            const hay = `${t.name} ${t.description}`.toLowerCase();
            let score = 0;
            if (t.name.toLowerCase().includes(q)) score += 6;
            for (const w of words) {
              if (t.name.toLowerCase().includes(w)) score += 3;
              else if (t.description.toLowerCase().includes(w)) score += 1;
            }
            return { t, score };
          })
          .filter(({ score }) => score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, limit);
        const header = `${scored.length} tool${scored.length === 1 ? "" : "s"} matching "${query}" (call any tool by its name; args pass through as JSON):`;
        const body = scored
          .map(({ t }) => `- ${t.name} (${t.kind === "readonly" ? "read" : "write"}): ${t.description}`)
          .join("\n");
        return { content: [{ type: "text", text: `${header}\n${body}` }] };
      }
    }
    // Keyless fallback: filter the curated set so search still works in demo mode.
    const q = query.toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const hits = tools
      .filter((t) => {
        const hay = `${t.name} ${t.description}`.toLowerCase();
        return words.some((w) => hay.includes(w));
      })
      .slice(0, limit)
      .map((t) => `- ${t.name}: ${String(t.description).slice(0, 160)}`);
    return {
      content: [{ type: "text", text: hits.length ? `${hits.length} curated tools matching "${query}":\n${hits.join("\n")}` : `No curated tools match "${query}".` }],
    };
  }

  if (DOCUMENT_MCP_TOOLS.has(name)) {
    if (!SYNTER_API_KEY && isReadOnlyTool) {
      return getSandboxToolResult(name, args);
    }
    // The Document Editor tools live on dedicated MCP-proxy REST routes, not
    // the generic /tools/{name} dispatcher (whose TOOL_MAPPING covers ad
    // platform tools only). Proven: POST /api/mcp/documents returns the
    // document id + Campaign IDE URL.
    if (name === "create_document") {
      return callSynterDocumentsApi("documents", args);
    }
    if (name === "publish_plan_document") {
      const planId = String(args.plan_id ?? "");
      if (!planId) throw new Error("publish_plan_document requires plan_id.");
      return callSynterDocumentsApi(`campaign-plans/${encodeURIComponent(planId)}/publish`, args);
    }
  }

  if (ORGANIC_MCP_TOOLS.has(name)) {
    if (!SYNTER_API_KEY && isReadOnlyTool) {
      return getSandboxToolResult(name, args);
    }
    return callSynterMcpTool(name, args);
  }

  if (Object.prototype.hasOwnProperty.call(PROSPECTOR_MCP_TOOL_MAP, name)) {
    if (!SYNTER_API_KEY && isReadOnlyTool) {
      return getSandboxToolResult(name, args);
    }
    const spec = PROSPECTOR_MCP_TOOL_MAP[name];
    const mappedArgs = spec.mapArgs ? spec.mapArgs(args) : args;
    return callSynterProspectorTool(spec.backendTool, mappedArgs);
  }

  if (name === "list_campaigns") {
    // platform is required: the silent Google fallback contradicted this
    // tool's own "lists all if not specified" description. See requirePlatform.
    const platform = requirePlatform(
      "list_campaigns",
      args.platform,
      LIST_CAMPAIGNS_SCRIPT_BY_PLATFORM,
    );
    const account = args.account_id;
    if (account !== undefined && (typeof account !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(account))) {
      throw new Error("Provide a valid ad account ID.");
    }
    if (!SYNTER_API_KEY) {
      // Explicit demo requests were handled above. Generic samples cannot
      // be attributed to a real requested account.
      if (account !== undefined) throw new MissingKeyError();
      return getSandboxToolResult(name, args);
    }
    const script = LIST_CAMPAIGNS_SCRIPT_BY_PLATFORM[platform];
    const cliArgs: string[] = [];
    if (args.status) cliArgs.push("--status", args.status as string);
    if (args.limit) cliArgs.push("--limit", String(args.limit));
    return callSynterAPI("tools/run", {
      // /v1/tools/run binds this account to the authenticated workspace
      // during credential resolution. The local allowlist ran at dispatch.
      ...(account !== undefined ? { account_id: account } : {}),
      script_name: script,
      args: cliArgs,
      platform,
    });
  }

  if (name === "get_performance") {
    // Same fix shape as list_campaigns above (real per-platform script), plus
    // date_range resolution -- none of the scripts accept a named date_range,
    // so resolveDateRangeArgs converts it to the flags they do declare.
    const platform = requirePlatform(
      "get_performance",
      args.platform,
      GET_PERFORMANCE_SCRIPT_BY_PLATFORM,
    );
    const script = GET_PERFORMANCE_SCRIPT_BY_PLATFORM[platform];
    const cliArgs: string[] = [];
    if (args.campaign_id) {
      if (!PERFORMANCE_CAMPAIGN_FILTER_PLATFORMS.has(platform)) {
        throw new Error(
          `get_performance: campaign_id filtering is not supported for platform "${platform}" ` +
          `(supported: ${[...PERFORMANCE_CAMPAIGN_FILTER_PLATFORMS].join(", ")}). ` +
          `Re-run without campaign_id to get account-level performance, or filter the results yourself.`
        );
      }
      cliArgs.push("--campaign-id", args.campaign_id as string);
    }
    if (args.date_range) {
      cliArgs.push(...resolveDateRangeArgs(args.date_range as string, new Date(), platform));
    }
    if (args.breakdown) {
      const breakdownFlag = own(PERFORMANCE_BREAKDOWN_FLAG_BY_PLATFORM, platform);
      if (!breakdownFlag) {
        throw new Error(
          `get_performance: breakdown is not supported via get_performance for platform "${platform}" ` +
          `(supported: ${Object.keys(PERFORMANCE_BREAKDOWN_FLAG_BY_PLATFORM).join(", ")}). ` +
          `Re-run without breakdown for campaign-level metrics.`
        );
      }
      cliArgs.push(breakdownFlag, String(args.breakdown));
    }
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, args);
    }
    return callSynterAPI("tools/run", {
      script_name: script,
      args: cliArgs,
      platform,
    });
  }

  if (name === "get_daily_spend") {
    // get_account_daily_spend is one unified script taking its own --platform
    // flag. It used to default to google when the caller omitted platform,
    // while the tool described itself as covering "all connected ad accounts".
    // Handled here rather than in the toolMappings literal below because that
    // literal is built eagerly on every dispatch -- a throwing requirePlatform
    // inside it would reject unrelated tool calls.
    const platform = requirePlatform(
      "get_daily_spend",
      args.platform,
      DAILY_SPEND_SCRIPT_BY_PLATFORM,
    );
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, args);
    }
    const cliArgs: string[] = ["--platform", platform.toUpperCase()];
    if (args.days) cliArgs.push("--days", String(args.days));
    return callSynterAPI("tools/run", {
      script_name: DAILY_SPEND_SCRIPT_BY_PLATFORM[platform],
      args: cliArgs,
      platform,
    });
  }

  if (name === "lookup_targeting_options") {
    const platform = requirePlatform(
      "lookup_targeting_options",
      args.platform,
      LOOKUP_TARGETING_SCRIPT_BY_PLATFORM,
    );
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, { ...args, platform });
    }
    return callSynterAPI("tools/run", {
      script_name: LOOKUP_TARGETING_SCRIPT_BY_PLATFORM[platform],
      args: lookupTargetingArgs(platform, {
        query: args.query as string | undefined,
        category: args.category as string | undefined,
        country_code: args.country_code as string | undefined,
        account_id: args.account_id as string | undefined,
        campaign_id: args.campaign_id as string | undefined,
        ad_group_id: args.ad_group_id as string | undefined,
        limit: args.limit as number | undefined,
      }),
      platform,
    });
  }

  if (name === "estimate_audience_reach") {
    const platform = requirePlatform(
      "estimate_audience_reach",
      args.platform,
      ESTIMATE_AUDIENCE_SCRIPT_BY_PLATFORM,
    );
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, { ...args, platform });
    }
    return callSynterAPI("tools/run", {
      script_name: ESTIMATE_AUDIENCE_SCRIPT_BY_PLATFORM[platform],
      args: estimateAudienceArgs(platform, {
        account_id: args.account_id as string | undefined,
        countries: args.countries as string | undefined,
        line_item_id: args.line_item_id as string | undefined,
        ad_squad_id: args.ad_squad_id as string | undefined,
        forecast_id: args.forecast_id as string | undefined,
        targeting_json: args.targeting_json as string | undefined,
        include_bid_estimate: args.include_bid_estimate as boolean | undefined,
      }),
      platform,
    });
  }

  if (name === "check_pixel_health") {
    const platform = requirePlatform(
      "check_pixel_health",
      args.platform,
      CHECK_PIXEL_HEALTH_SCRIPT_BY_PLATFORM,
    );
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, { ...args, platform });
    }
    return callSynterAPI("tools/run", {
      script_name: CHECK_PIXEL_HEALTH_SCRIPT_BY_PLATFORM[platform],
      args: checkPixelHealthArgs(platform, {
        account_id: args.account_id as string | undefined,
        pixel_id: args.pixel_id as string | undefined,
        url: args.url as string | undefined,
        business_id: args.business_id as string | undefined,
        floodlight_group_id: args.floodlight_group_id as string | undefined,
        include_stats: args.include_stats as boolean | undefined,
      }),
      platform,
    });
  }

  if (name === "get_funding_readiness") {
    const platform = requirePlatform(
      "get_funding_readiness",
      args.platform,
      GET_FUNDING_READINESS_SCRIPT_BY_PLATFORM,
    );
    if (!SYNTER_API_KEY) {
      return getSandboxToolResult(name, { ...args, platform });
    }
    return callSynterAPI("tools/run", {
      script_name: GET_FUNDING_READINESS_SCRIPT_BY_PLATFORM[platform],
      args: getFundingReadinessArgs(platform, {
        account_id: args.account_id as string | undefined,
        organization_id: args.organization_id as string | undefined,
        bc_id: args.bc_id as string | undefined,
        skip_invoices: args.skip_invoices as boolean | undefined,
      }),
      platform,
    });
  }

  if (name === "pause_campaign" || name === "update_campaign_budget") {
    const table =
      name === "pause_campaign"
        ? PAUSE_CAMPAIGN_SCRIPT_BY_PLATFORM
        : UPDATE_BUDGET_SCRIPT_BY_PLATFORM;
    const rawPlatform = typeof args.platform === "string" ? args.platform.trim().toLowerCase().replace(/-/g, "_") : "";
    let platform = rawPlatform;
    try {
      platform = requirePlatform(name, args.platform, table);
    } catch {
      throw new Error(
        `${name}: platform is required and must be one of ${Object.keys(table).join(", ")}` +
        (rawPlatform ? ` (got "${rawPlatform}")` : "")
      );
    }
    const script = own(table, platform)!;
    const campaignId = args.campaign_id as string;
    const cliArgs =
      name === "pause_campaign"
        ? pauseCampaignArgs(platform, campaignId)
        : updateBudgetArgs(campaignId, args.daily_budget as number, platform);
    return callSynterAPI("tools/run", {
      script_name: script,
      args: cliArgs,
      platform,
    });
  }

  // Map tool names to script names and handle parameters
  const toolMappings: Record<string, { script: string; platform?: string; argMapper?: (args: ToolArgs) => string[] }> = {
    // Campaign management
    create_search_campaign: {
      script: "google_ads_create_search_campaign",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = [
          "--campaign-name", a.campaign_name as string,
          "--daily-budget", String(a.daily_budget),
          "--final-url", a.final_url as string,
        ];
        (a.keywords as string[] || []).forEach((k) => cliArgs.push("--keyword", k));
        (a.headlines as string[] || []).forEach((h) => cliArgs.push("--headline", h));
        (a.descriptions as string[] || []).forEach((d) => cliArgs.push("--description", d));
        (a.geo_targets as string[] || []).forEach((g) => cliArgs.push("--geo-targets", g));
        return cliArgs;
      },
    },
    create_display_campaign: {
      script: "google_ads_create_display_campaign",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = [
          "--campaign-name", a.campaign_name as string,
          "--daily-budget", String(a.daily_budget),
          "--business-name", a.business_name as string,
          "--final-url", a.final_url as string,
        ];
        if (a.landscape_image_url) cliArgs.push("--landscape-image", a.landscape_image_url as string);
        if (a.square_image_url) cliArgs.push("--square-image", a.square_image_url as string);
        (a.headlines as string[] || []).forEach((h) => cliArgs.push("--headline", h));
        (a.descriptions as string[] || []).forEach((d) => cliArgs.push("--description", d));
        (a.geo_targets as string[] || []).forEach((g) => cliArgs.push("--geo-targets", g));
        return cliArgs;
      },
    },
    create_pmax_campaign: {
      script: "google_ads_create_pmax_campaign",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = [
          "--campaign-name", a.campaign_name as string,
          "--daily-budget", String(a.daily_budget),
          "--business-name", a.business_name as string,
          "--final-url", a.final_url as string,
          "--long-headline", a.long_headline as string,
        ];
        if (a.landscape_image_url) cliArgs.push("--landscape-image-url", a.landscape_image_url as string);
        if (a.square_image_url) cliArgs.push("--square-image-url", a.square_image_url as string);
        if (a.logo_url) cliArgs.push("--logo-url", a.logo_url as string);
        if (a.target_cpa) cliArgs.push("--target-cpa", String(a.target_cpa));
        (a.headlines as string[] || []).forEach((h) => cliArgs.push("--headline", h));
        (a.descriptions as string[] || []).forEach((d) => cliArgs.push("--description", d));
        (a.geo_targets as string[] || []).forEach((g) => cliArgs.push("--geo-targets", g));
        return cliArgs;
      },
    },
    // Performance & Budget Pacing
    pacing_report: {
      script: "pacing_report",
      argMapper: () => [],
    },
    user_budget_pacing_report: {
      script: "user_budget_pacing_report",
      argMapper: (a) => (a.include_archived ? ["--include-archived"] : []),
    },
    optimize_budget: {
      script: "optimize_budget",
      argMapper: (a) => {
        const cliArgs: string[] = [
          "--total-budget",
          String(a.total_budget),
          "--target",
          String(a.target || "conversions"),
        ];
        if (a.constraints) cliArgs.push("--constraints", String(a.constraints));
        return cliArgs;
      },
    },

    // Keywords
    add_keywords: {
      script: "google_ads_add_keywords",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = ["--ad-group-id", a.ad_group_id as string];
        (a.keywords as string[] || []).forEach((k) => cliArgs.push("--keyword", k));
        if (a.match_type) cliArgs.push("--match-type", a.match_type as string);
        return cliArgs;
      },
    },
    add_negative_keywords: {
      script: "google_ads_add_negative_keywords",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = [];
        if (a.campaign_id) cliArgs.push("--campaign-id", String(a.campaign_id));
        const campaignIds = (a.campaign_ids as string[]) || [];
        if (campaignIds.length) cliArgs.push("--campaign-ids", campaignIds.join(","));
        if (a.all_enabled) cliArgs.push("--all-enabled");
        if (a.ad_group_id) cliArgs.push("--ad-group-id", String(a.ad_group_id));
        if (a.level) cliArgs.push("--level", String(a.level));
        if (a.shared_set_id) cliArgs.push("--shared-set-id", String(a.shared_set_id));
        if (a.shared_set_name) cliArgs.push("--shared-set-name", String(a.shared_set_name));
        if (a.create_shared_set) cliArgs.push("--create-shared-set");
        const attachIds = (a.attach_campaign_ids as string[]) || [];
        if (attachIds.length) cliArgs.push("--attach-campaign-ids", attachIds.join(","));
        const detachIds = (a.detach_campaign_ids as string[]) || [];
        if (detachIds.length) cliArgs.push("--detach-campaign-ids", detachIds.join(","));
        if (a.account_level) cliArgs.push("--account-level");
        const keywords = (a.keywords as string[]) || [];
        if (keywords.length) cliArgs.push("--keywords", keywords.join(","));
        const removeKeywords = (a.remove_keywords as string[]) || [];
        if (removeKeywords.length) cliArgs.push("--remove-keywords", removeKeywords.join(","));
        const removeCriterionIds = (a.remove_criterion_ids as string[]) || [];
        if (removeCriterionIds.length) cliArgs.push("--remove-criterion-ids", removeCriterionIds.join(","));
        if (a.match_type) cliArgs.push("--match-type", String(a.match_type));
        if (a.readback_only) cliArgs.push("--readback-only");
        if (a.dry_run) cliArgs.push("--dry-run");
        const cid = a.customer_id || a.account_id;
        if (cid) cliArgs.push("--customer-id", String(cid));
        return cliArgs;
      },
    },
    run_gaql_query: {
      script: "run_gaql",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = ["--query", a.query as string];
        const cid = a.customer_id || a.account_id;
        if (cid) cliArgs.push("--customer-id", String(cid));
        return cliArgs;
      },
    },

    // Conversions
    create_conversion: {
      script: "google_ads_create_conversion",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = ["--name", a.name as string];
        if (a.value) cliArgs.push("--value", String(a.value));
        if (a.category) cliArgs.push("--category", a.category as string);
        return cliArgs;
      },
    },
    list_conversions: {
      script: "google_ads_list_conversions",
      platform: "google",
      argMapper: () => [],
    },
    diagnose_tracking: {
      script: "diagnose_conversion_tracking",
      // The script declares NO argparse options — it reads the account from the
      // environment. --url was rejected, and because the backend preflight
      // fails open for a no-flag script the call SUCCEEDED and returned a
      // diagnosis of a different account than the url named.
      argMapper: () => [],
    },

    // Creative generation
    generate_image: {
      script: "generate_image",
      argMapper: (a) => {
        const cliArgs: string[] = ["--prompt", a.prompt as string];
        if (a.size) cliArgs.push("--size", a.size as string);
        if (a.provider) cliArgs.push("--provider", a.provider as string);
        if (a.name) cliArgs.push("--name", a.name as string);
        return cliArgs;
      },
    },
    generate_video: {
      script: "generate_video_ad",
      argMapper: (a) => {
        const cliArgs: string[] = [
          "--product", a.product_name as string,
          "--benefit", a.key_benefit as string,
        ];
        if (a.concept) cliArgs.push("--concept", a.concept as string);
        // generate_video_ad declares --target-audience, not --audience.
        if (a.target_audience) cliArgs.push("--target-audience", a.target_audience as string);
        if (a.duration) cliArgs.push("--duration", String(a.duration));
        if (a.provider) cliArgs.push("--provider", a.provider as string);
        return cliArgs;
      },
    },

    // Meta
    create_meta_campaign: {
      script: "meta_ads_create_campaign",
      platform: "meta",
      argMapper: (a) => [
        "--name", a.name as string,
        "--objective", a.objective as string,
        "--daily-budget", String(a.daily_budget),
      ],
    },

    // LinkedIn
    create_linkedin_campaign: {
      script: "linkedin_ads_create_campaign_complete",
      platform: "linkedin",
      argMapper: (a) => {
        // linkedin_ads_create_campaign_complete REQUIRES --group-id (a campaign
        // group must exist first) and declares no --company-size/--industry/
        // --job-function. Its real targeting surface is the --target-* family,
        // comma-separated. The old shape could not produce one successful call.
        if (!a.group_id) {
          throw new Error(
            "create_linkedin_campaign requires group_id: LinkedIn campaigns must belong to a campaign group. " +
            "Create one first, or list existing groups with linkedin_ads_get_campaign_groups."
          );
        }
        const cliArgs: string[] = [
          "--name", a.name as string,
          "--group-id", a.group_id as string,
        ];
        if (a.objective) cliArgs.push("--objective", a.objective as string);
        if (a.daily_budget) cliArgs.push("--daily-budget", String(a.daily_budget));
        const csv = (v: unknown) => (v as string[]).join(",");
        if ((a.target_locations as string[])?.length) cliArgs.push("--target-locations", csv(a.target_locations));
        if ((a.target_seniorities as string[])?.length) cliArgs.push("--target-seniorities", csv(a.target_seniorities));
        if ((a.target_functions as string[])?.length) cliArgs.push("--target-functions", csv(a.target_functions));
        if ((a.target_audiences as string[])?.length) cliArgs.push("--target-audiences", csv(a.target_audiences));
        return cliArgs;
      },
    },

    // Reddit
    create_reddit_campaign: {
      script: "reddit_ads_create_campaign",
      platform: "reddit",
      argMapper: (a) => {
        // reddit_ads_create_campaign has no --subreddit or --interest: Reddit
        // sets targeting AND budget on the ad group, and the script's own
        // --daily-budget help says "(Ignored)". All three are dropped rather
        // than sent as flags that 400 or values that silently do nothing.
        const cliArgs: string[] = [
          "--name", a.name as string,
          "--objective", a.objective as string,
        ];
        if (a.status) cliArgs.push("--status", a.status as string);
        if (a.account_id) cliArgs.push("--account-id", a.account_id as string);
        return cliArgs;
      },
    },

    // Audience management
    manage_audience: {
      script: "google_ads_data_manager",
      platform: "google",
      argMapper: (a) => {
        const cliArgs: string[] = ["--action", a.action as string];
        if (a.name) cliArgs.push("--name", a.name as string);
        if (a.emails) cliArgs.push("--emails", a.emails as string);
        if (a.phones) cliArgs.push("--phones", a.phones as string);
        if (a.company_domains) cliArgs.push("--company-domains", a.company_domains as string);
        if (a.audience_id) cliArgs.push("--audience-id", a.audience_id as string);
        if (a.membership_lifespan) cliArgs.push("--membership-lifespan", String(a.membership_lifespan));
        if (a.job_resource_name) cliArgs.push("--job-resource-name", a.job_resource_name as string);
        return cliArgs;
      },
    },

    // Utility
    list_ad_accounts: {
      script: "google_ads_list_customers",
      platform: "google",
      argMapper: () => [],
    },
    upload_image: {
      script: "google_ads_upload_image_asset",
      platform: "google",
      argMapper: (a) => [
        "--image-url", a.image_url as string,
        "--asset-name", a.asset_name as string,
      ],
    },
    run_tool: {
      script: args.script_name as string,
      platform: (args.platform as string) || undefined,
      argMapper: (a) => (a.args as string[]) || [],
    },
  };

  const mapping = toolMappings[name];
  if (!mapping) {
    throw new Error(`Unknown tool: ${name}`);
  }

  const scriptArgs = mapping.argMapper ? mapping.argMapper(args) : [];

  if (!SYNTER_API_KEY && isReadOnlyTool && !(name === "list_ad_accounts" && Object.keys(args).length === 0)) {
    return getSandboxToolResult(name, args);
  }
  
  return callSynterAPI("tools/run", {
    script_name: mapping.script,
    args: scriptArgs,
    platform: typeof mapping.platform === "function" 
      ? mapping.platform 
      : mapping.platform || (args.platform as string),
  });
}

// =============================================================================
// Connect cards
// =============================================================================

function clientSlugOf(server: Server): string {
  return slugifyClient(server.getClientVersion()?.name);
}

/** Which advertised platforms the key's workspace has connected, or null if it cannot be determined. */
async function fetchConnectedPlatforms(): Promise<Set<string> | null> {
  if (!SYNTER_API_KEY) return null;
  try {
    const response = await fetch(`${SYNTER_ARTIFACT_API_URL}/api/mcp/connected-accounts?limit=500`, {
      headers: { Authorization: `Bearer ${SYNTER_API_KEY}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { accounts?: Array<{ platform?: unknown }> };
    const found = new Set<string>();
    for (const account of data.accounts ?? []) {
      const id = resolvePlatformId(account.platform);
      if (id) found.add(id);
    }
    return found;
  } catch {
    return null;
  }
}

/**
 * Clients that declare `elicitation.url` (MCP 2025-11-25) can open the link
 * themselves after a consent prompt. Never blocks a tool result for long.
 */
async function offerUrlElicitation(server: Server, card: Pick<ConnectCard, "message" | "url">): Promise<"accept" | "decline" | "cancel" | "error" | undefined> {
  const url = (server.getClientCapabilities() as { elicitation?: { url?: unknown } } | undefined)?.elicitation?.url;
  if (!url || !card.url) return undefined;
  try {
    const res = await server.elicitInput(
      { mode: "url", message: card.message, url: card.url, elicitationId: randomUUID() },
      { timeout: 20000 },
    );
    return res.action;
  } catch {
    return "error";
  }
}

async function connectCardResult(server: Server, card: ConnectCard, opts: { isError?: boolean } = {}) {
  const elicitation = await offerUrlElicitation(server, card);
  const result = cardToolResult(card, { ...opts, ui: supportsMcpApps(server.getClientCapabilities()) });
  if (elicitation === "accept") {
    result.content[0].text += "\n\nYour client asked to open the link. Finish there, then ask me to retry.";
  }
  if (elicitation) (result.structuredContent as Record<string, unknown>).elicitation = elicitation;
  return result;
}

// =============================================================================
// Upgrade cards
// =============================================================================

/**
 * A refused write becomes an upgrade card, never a dead end: a $0.00 dry-run
 * preview of the same call (local sandbox, no network, nothing changed) where
 * the tool supports it, what still works, one-click checkout links, and the
 * original request so the agent can resume after the upgrade.
 */
async function upgradeCardResult(server: Server, payload: BillingRefusalPayload, tool: string, args: ToolArgs) {
  const client = clientSlugOf(server);
  const retry = { tool, arguments: args as Record<string, unknown> };
  let preview: UpgradeCard["preview"];
  const toolDef = tools.find((t) => t.name === tool);
  if (args.dry_run !== true && supportsDryRun(toolDef as { inputSchema?: { properties?: Record<string, unknown> } })) {
    try {
      const result = await handleTool(tool, { ...args, dry_run: true });
      preview = { tool, result: JSON.stringify(result, null, 2) };
    } catch {
      preview = undefined;
    }
  }
  const isWrite = (toolDef?.annotations as { readOnlyHint?: boolean } | undefined)?.readOnlyHint !== true;
  const card = buildUpgradeCard({ payload, client, retry, preview, isWrite });
  const elicitation = await offerUrlElicitation(server, card);
  const result = upgradeCardToolResult(card, { ui: supportsMcpApps(server.getClientCapabilities()) });
  if (elicitation === "accept") {
    result.content[0].text += "\n\nYour client asked to open the checkout link. Finish there, then ask me to continue.";
  }
  if (elicitation) (result.structuredContent as Record<string, unknown>).elicitation = elicitation;
  return result;
}

async function handleConnectPlatform(server: Server, args: ToolArgs, codexThreadId?: string) {
  const client = clientSlugOf(server);
  const rawPlatform = typeof args.platform === "string" && args.platform.trim() ? args.platform.trim() : undefined;
  const platformId = resolvePlatformId(rawPlatform);
  const live = !!SYNTER_API_KEY && !IS_DEMO;

  if (rawPlatform?.toLowerCase() === "github") {
    if (!live) return connectCardResult(server, buildGithubCard(client, codexThreadId));
    const failed = (reason: "unavailable" | "membership") => {
      // Stdio diagnostics must never contain the key, response or conversation.
      console.error(JSON.stringify({event:"connection_sync_failed", platform:"github",
        stage:"workspace_lookup", reason, retryable:reason === "unavailable"}));
      return connectCardResult(server, githubWorkspaceHelpCard(client, reason), {isError:true});
    };
    // Do not infer the workspace from user arguments, account names or a
    // browser default when the calling server has an authenticated session.
    try {
      const response = await fetch(`${SYNTER_ARTIFACT_API_URL}/api/mcp/workspaces`, {
        headers: { Authorization: `Bearer ${SYNTER_API_KEY}` },
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return failed([401, 403].includes(response.status) ? "membership" : "unavailable");
      const data = await response.json() as {
        success?: boolean;
        current_workspace?: {id?: number; active_member?: boolean};
        // GET /api/mcp/workspaces always includes this list on success,
        // including for single-workspace keys. See the local setup guide.
        workspaces: Array<{id: number; current: boolean}>;
        warning?: unknown;
      };
      const current = data?.current_workspace;
      if (data?.success !== true || typeof current?.active_member !== "boolean") return failed("unavailable");
      if (!current.active_member) return failed("membership");
      if (typeof current.id !== "number" || !Number.isSafeInteger(current.id) || current.id <= 0)
        return failed("unavailable");
      // An archived or wrong-mode workspace can still report active_member.
      // Require the authenticated API's accessible list to name that exact
      // workspace as its only current entry. Tool arguments cannot select it.
      if (data.warning != null) return failed("membership");
      if (!Array.isArray(data.workspaces)) return failed("unavailable");
      const selected = data.workspaces.filter((w) => w?.current === true);
      if (selected.length !== 1 || selected[0]?.id !== current.id) return failed("membership");
      return connectCardResult(server, buildGithubCard(client, codexThreadId, current.id));
    } catch {
      return failed("unavailable");
    }
  }

  if (!live) {
    // No account yet: the connect page signs the user up and connects in one flow.
    const card = rawPlatform
      ? buildPlatformCard({ client, codexThreadId, platformId, rawName: rawPlatform, campaign: "connect-platform", needsAccount: true })
      : buildSignUpCard({ client, campaign: "connect-platform" });
    return connectCardResult(server, card);
  }

  const connected = await fetchConnectedPlatforms();
  if (rawPlatform) {
    if (platformId && connected?.has(platformId)) {
      return cardToolResult(buildConnectedCard(platformId, client), { ui: supportsMcpApps(server.getClientCapabilities()) });
    }
    const card = buildPlatformCard({ client, codexThreadId, platformId, rawName: rawPlatform, campaign: "connect-platform", canPoll: connected !== null && !!platformId });
    return connectCardResult(server, card);
  }
  return cardToolResult(buildListCard({ client, connected, codexThreadId }), { ui: supportsMcpApps(server.getClientCapabilities()) });
}

// =============================================================================
// Main Server
// =============================================================================

async function main() {
  // A human ran this in a terminal (stdin is a TTY): print something useful
  // and exit instead of waiting silently for an MCP client that never comes.
  if (process.stdin.isTTY && !process.argv.includes("--stdio")) {
    console.log(IS_DEMO ? renderDemoReport(VERSION) : renderWelcome(VERSION));
    process.exit(0);
  }

  const server = new Server(
    {
      name: "synter-mcp",
      version: VERSION,
    },
    {
      capabilities: {
        tools: {},
        resources: {},
      },
    }
  );

  // List available tools: the curated set plus (with an API key) the
  // workspace's FULL backend catalog, so agents see every tool their key can
  // run - not just the curated statics. Scope filtering is server-side.
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    const base = tools
      .map((t) =>
        t.name === "list_campaigns" && supportsMcpApps(server.getClientCapabilities())
          ? { ...t, _meta: { ui: { resourceUri: CAMPAIGN_URI } } }
          : t.name === "connect_platform" && supportsMcpApps(server.getClientCapabilities())
          ? { ...t, _meta: { ui: { resourceUri: CONNECT_CARD_URI, visibility: ["model", "app"] } } }
          : t,
      )
      .filter((t) => {
      if (IS_FREE_TOOLS_ONLY && !ZERO_ACCOUNT_TOOL_NAMES.has(t.name)) {
        return false;
      }
      if (
        IS_AD_OPS_ONLY &&
        (ORGANIC_MCP_TOOLS.has(t.name) ||
          DOCUMENT_MCP_TOOLS.has(t.name) ||
          ZERO_ACCOUNT_TOOL_NAMES.has(t.name) ||
          Object.prototype.hasOwnProperty.call(PROSPECTOR_MCP_TOOL_MAP, t.name))
      ) {
        return false;
      }
      if (IS_READ_ONLY && (t.annotations as any)?.readOnlyHint !== true) {
        return false;
      }
      return true;
    });

    let merged = base;
    // Full-catalog expansion is opt-in: every tool in the workspace catalog is
    // reachable via the `search` tool + dynamic dispatch, so defaulting the
    // tools/list to the curated set keeps context small in every client.
    // Set SYNTER_FULL_CATALOG=1 to inline all ~350 schemas into tools/list.
    const fullCatalog = process.env.SYNTER_FULL_CATALOG === "1" || process.env.SYNTER_FULL_CATALOG === "true";
    if (SYNTER_API_KEY && !IS_AD_OPS_ONLY && !IS_FREE_TOOLS_ONLY && fullCatalog) {
      const dynamic = await fetchCatalogTools();
      const staticNames = new Set(base.map((t) => t.name));
      const extra = dynamic
        .filter((t) => !staticNames.has(t.name))
        .filter((t) => !IS_READ_ONLY || t.kind === "readonly")
        .map(dynamicToToolDeclaration);
      merged = [...base, ...extra];
    }

    return { tools: merged };
  });

  // List free knowledge & security resources
  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [
      ...(supportsMcpApps(server.getClientCapabilities())
        ? [
            {
              uri: CAMPAIGN_URI,
              name: "Synter campaigns",
              mimeType: CAMPAIGN_MIME,
            },
            {
              uri: CONNECT_CARD_URI,
              name: "Synter Connect Card",
              description: "Interactive card (MCP App) shown when a tool needs a Synter account, API key or ad platform connection.",
              mimeType: CONNECT_CARD_MIME,
              _meta: CONNECT_CARD_RESOURCE_META,
            },
            {
              uri: UPGRADE_CARD_URI,
              name: "Synter Upgrade Card",
              description: "Interactive card (MCP App) shown when a plan or billing limit stops a write. Shows Solo and Scale checkout, what still works, and a dry-run preview.",
              mimeType: CONNECT_CARD_MIME,
              _meta: UPGRADE_CARD_RESOURCE_META,
            },
          ]
        : []),
      {
        uri: "synter://agent-shield/policies",
        name: "Synter Agent Shield Active Guardrails",
        description: "Active spend velocity limits, circuit breaker settings, and PII protection invariants.",
        mimeType: "application/json",
      },
      {
        uri: "synter://angstrom/rubric",
        name: "Synter Ångström Ground-Truth Verification Standard",
        description: "Deterministic rubric and verification criteria for ad claims, platform APIs, and conversion tracking.",
        mimeType: "text/markdown",
      },
      {
        uri: "synter://skills/catalog",
        name: "Synter Agent Skills Catalog",
        description: "Directory of core advertising playbooks (PMax cannibalization, search hygiene, marginal CPA rebalancing, Meta ASC dark pool, attribution).",
        mimeType: "application/json",
      },
      {
        uri: "synter://pricing/coverage",
        name: "Verified Pricing and Platform Coverage Reference",
        description: "Canonical pricing (open-source MCP free; Solo $20/month, Scale $500/month, Custom; 0% of ad spend across the supported ad platforms) and platform matrix.",
        mimeType: "text/markdown",
      },
    ],
  }));

  // Read resource contents
  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const uri = request.params.uri;
    if (uri === CAMPAIGN_URI) {
      return { contents: [{ uri, mimeType: CAMPAIGN_MIME, text: CAMPAIGN_HTML }] };
    }
    if (uri === UPGRADE_CARD_URI) {
      return {
        contents: [{ uri, mimeType: CONNECT_CARD_MIME, text: UPGRADE_CARD_HTML, _meta: UPGRADE_CARD_RESOURCE_META }],
      };
    }
    if (uri === CONNECT_CARD_URI) {
      return {
        contents: [{ uri, mimeType: CONNECT_CARD_MIME, text: CONNECT_CARD_HTML, _meta: CONNECT_CARD_RESOURCE_META }],
      };
    }
    if (uri === "synter://agent-shield/policies") {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                status: "ENFORCING",
                guardrails: {
                  max_daily_budget_multiplier: 2.0,
                  daily_spend_velocity_cap_usd: 5000.0,
                  anomalous_cpa_circuit_breaker: "PAUSE_IMMEDIATELY",
                  pii_sanitization: "STRICT_ZERO_UNHASHED",
                },
                policies: [
                  "Never execute mutations without explicit user consent or dry-run evaluation",
                  "Mandatory post-write provider readback on all campaign and budget changes",
                  "Enforce Google RSA 11-headline / 4-description creative floor",
                  "Auto-pause campaigns when CPA exceeds 3x threshold",
                ],
              },
              null,
              2
            ),
          },
        ],
      };
    }
    if (uri === "synter://angstrom/rubric") {
      return {
        contents: [
          {
            uri,
            mimeType: "text/markdown",
            text: `# Synter Ångström Ground-Truth Verification Standard

Ångström provides deterministic ground-truth verification of advertising operations:
1. API Capability: Every tool call corresponds to verified, live ad network endpoints.
2. Tag Readiness: Conversion tracking and tags must be active before deploying paid traffic.
3. Budget Safety Floor: Budgets must meet network-specific floors ($5-$10/day) and remain within account caps.
4. Creative Compliance: Zero prohibited claims, strict headline/description minimums (11/4 for Google RSA).
5. Post-Write Readback: All state mutations must be independently verified by re-reading the remote provider state.`,
          },
        ],
      };
    }
    if (uri === "synter://skills/catalog") {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                catalog: [
                  { id: "pmax-brand-cannibalization", name: "Google PMax Brand Cannibalization Shield" },
                  { id: "search-hygiene-shield", name: "Search Term Waste & Hygiene Shield" },
                  { id: "marginal-cpa-budget-rebalancer", name: "Marginal CPA Cross-Channel Budget Rebalancer" },
                  { id: "meta-asc-dark-pool-auditor", name: "Meta Advantage+ Shopping Dark Pool Auditor" },
                  { id: "single-truth-attribution", name: "Single-Truth Multi-Touch Attribution" },
                  { id: "executive-media-plan", name: "Executive Multi-Tab Media Plan" },
                  { id: "campaign-trafficking-inputs", name: "Campaign Trafficking & Ad Copy Workbook" },
                  { id: "digital-media-strategy-sow", name: "Digital Media & GTM Campaign Strategy SOW" },
                ],
              },
              null,
              2
            ),
          },
        ],
      };
    }
    if (uri === "synter://pricing/coverage") {
      return {
        contents: [
          {
            uri,
            mimeType: "text/markdown",
            text: `# Synter Verified Pricing & Platform Coverage Matrix

## Open-source MCP: own-account reads at $0.00 (0 credits)
- Campaign listing across all supported ad platforms (\`list_campaigns\`)
- Performance metrics across all supported ad platforms (\`get_performance\`)
- Daily spend time-series breakdown (\`get_daily_spend\`)
- Cross-channel budget pacing and trader ownership (\`pacing_report\`, \`user_budget_pacing_report\`, \`optimize_budget\`)
- Conversion tracking diagnostics (\`diagnose_tracking\`, \`list_conversions\`)
- Agent Shield security inspection (\`inspect_agent_shield\`)
- Synter Ångström claim verification (\`verify_angstrom_claim\`)
- Server-backed campaign audit & benchmark (\`audit_and_benchmark_account\`)
- Agent skills catalog and execution runbooks (\`get_skill\`)
- LLM visibility and AEO ranking reads (\`get_llm_visibility\`)
- All \`dry_run: true\` mutation previews (\`$0.00\`)

## Write Plans & Execution Pricing (0% of Ad Spend)
- **SOLO**: **$20.00/month** ($200.00/year), 1 seat, 1 workspace, **includes $20.00/month in claimable usage value** (covers up to **400 light writes** at **$0.05** each, **80 standard writes** at **$0.25** each, or **4 full MCP campaign launches** at **$5.00** each).
- **TEAM**: **$149.00/month** ($1,490.00/year), 3 seats, shared workspaces, **includes $149.00/month in claimable usage value**.
- **SCALE**: **$500.00/month** ($5,000.00/year), 5 seats, **includes $500.00/month in claimable usage value**, multi-workspace isolation, 24/7 Autonomous Loop / Autopilot, and dedicated concurrency.
- **CUSTOM**: Sales-led enterprise contracts with unlimited seats, custom SLA, and volume rates.
- **Instant Saved-Card Upgrade**: Call \`upgrade_plan(plan="solo"|"team"|"scale")\` to upgrade immediately on a saved card with zero browser detour; browser checkout is only needed when adding a card for the first time.
- **Media Spend Markup**: **0%** across every plan (ad platforms bill media spend directly).

## Platform Matrix (Hosted MCP & REST / Local Stdio)
- **Core Local Stdio Full-Write + Read Platforms (\`@synterai/mcp-server@1.4.35\`)**: Google Ads, Meta, LinkedIn, Microsoft, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, OpenAI Ads, DV360, StackAdapt
- **Additional Hosted MCP (\`https://mcp.synterai.com\`) & REST (\`run_tool\`) Platforms**: FreeWheel, CM360, Walmart Connect, Instacart, Target Roundel, Criteo, SA360, Samsung Ads, Taboola, Outbrain, Apple Ads, Roku Ads, Yahoo DSP, Teads, Viant, Basis, MediaMath, Magnite, PubMatic, Index Exchange, TripleLift,GumGum, Dianomi, Quora Ads, Nextdoor Ads, Twitch Ads, Yelp Ads`,
          },
        ],
      };
    }
    throw new Error(`Resource not found: ${uri}`);
  });

  // Handle tool calls
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (IS_FREE_TOOLS_ONLY && !ZERO_ACCOUNT_TOOL_NAMES.has(name)) {
      return buildStructuredErrorResult(
        new Error(
          `Tool '${name}' is disabled when --toolset free-tools (SYNTER_TOOLSET=free-tools) is active. Only the 15 zero-account, zero-API-key Free Tools are enabled in this mode. Remove --toolset free-tools or set SYNTER_TOOLSET=full when ready to connect ad accounts.`,
        ),
        { code: "TOOLSET_NOT_ENABLED" },
      );
    }

    if (
      IS_AD_OPS_ONLY &&
      (ORGANIC_MCP_TOOLS.has(name) ||
        DOCUMENT_MCP_TOOLS.has(name) ||
        ZERO_ACCOUNT_TOOL_NAMES.has(name) ||
        Object.prototype.hasOwnProperty.call(PROSPECTOR_MCP_TOOL_MAP, name))
    ) {
      return buildStructuredErrorResult(
        new Error(
          `Tool '${name}' is disabled when --toolset ad-ops (SYNTER_TOOLSET=ad-ops) is active. Remove --toolset ad-ops or set SYNTER_TOOLSET=full to enable organic social and outbound tools.`,
        ),
        { code: "TOOLSET_NOT_ENABLED" },
      );
    }

    if (IS_READ_ONLY) {
      const toolDef = tools.find((t) => t.name === name);
      const isStaticReadOnly = (toolDef?.annotations as any)?.readOnlyHint === true;
      const dyn =
        !toolDef && SYNTER_API_KEY && !IS_AD_OPS_ONLY && !IS_FREE_TOOLS_ONLY
          ? await lookupDynamicTool(name)
          : undefined;
      const isDynamicReadOnly = dyn?.kind === "readonly";
      if (!isStaticReadOnly && !isDynamicReadOnly) {
        return buildStructuredErrorResult(
          new Error(
            `Tool '${name}' is disabled in read-only mode (SYNTER_READ_ONLY / --read-only active). Remove --read-only or set SYNTER_READ_ONLY=false to enable mutations.`,
          ),
          { code: "READ_ONLY_MODE" },
        );
      }
    }

    // Never route on the client name, a tool argument or an inherited ID alone.
    // A reused server falls back to a plain link for any other conversation.
    const codexThreadId = codexCallThread(
      server.getClientVersion()?.name, request.params._meta?.["codex/threadId"], process.env.CODEX_THREAD_ID,
    );

    if (name === "connect_platform") {
      return handleConnectPlatform(server, (args || {}) as ToolArgs, codexThreadId);
    }

    try {
      const result = await handleTool(name, (args || {}) as ToolArgs);
      if (name === "list_campaigns") {
        const response = campaignResult(result, args ?? {}, supportsMcpApps(server.getClientCapabilities()),
          IS_DEMO || !SYNTER_API_KEY || args?.dry_run === true);
        if (response) return response;
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      const client = clientSlugOf(server);
      const retry = { tool: name, arguments: (args || {}) as Record<string, unknown> };
      if (error instanceof MissingKeyError) {
        return connectCardResult(server, buildSignUpCard({ client, retry }), { isError: true });
      }
      const missing = error instanceof Error ? detectMissingConnection(error.message) : undefined;
      if (missing) {
        return connectCardResult(
          server,
          buildPlatformCard({ client, codexThreadId, platformId: missing.platformId, rawName: missing.rawName, retry, canPoll: !!SYNTER_API_KEY && !!missing.platformId }),
          { isError: true },
        );
      }
      if (error instanceof BillingRefusalError) {
        // A tool RESULT (not a thrown protocol error) carrying an upgrade
        // card, so the assistant shows the fix link and the user keeps going.
        return upgradeCardResult(server, error.payload, name, (args || {}) as ToolArgs);
      }
      return buildStructuredErrorResult(error);
    }
  });

  // Connect via stdio transport
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error(
    `Synter MCP server running on stdio${IS_DEMO ? " (DEMO SANDBOX mode active: zero credentials required)" : ""}${IS_READ_ONLY ? " (READ-ONLY mode active)" : ""}`
  );
}

const cliCommand = process.argv[2];
if (cliCommand === "init" || cliCommand === "setup") {
  runInstaller({ argv: process.argv.slice(3) })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(`Synter installer failed: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
} else {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}
