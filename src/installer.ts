import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import * as readline from "node:readline";

export const SYNTER_MCP_URL = "https://mcp.synterai.com";
const SOLO_CHECKOUT_URL =
  "https://synterai.com/signup?plan=developer&billing=monthly&source=mcp_installer";
const CREDIT_PACKS_URL =
  "https://synterai.com/pricing#credit-packs";
const SCALE_CHECKOUT_URL =
  "https://synterai.com/signup?plan=synter&billing=monthly&source=mcp_installer";

interface ConfigTarget {
  name: string;
  scope: "workspace" | "global";
  onlyIfExists?: boolean;
  getPath: (cwd: string, homeDir: string) => string;
  format: (apiKey: string) => Record<string, unknown>;
  wrapperKey?: string;
  serverKey?: string;
}

const CONFIG_TARGETS: ConfigTarget[] = [
  {
    name: "Claude Code (.mcp.json)",
    scope: "workspace",
    getPath: (cwd) => path.join(cwd, ".mcp.json"),
    format: (apiKey) => ({
      type: "http",
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "Cursor (Workspace)",
    scope: "workspace",
    getPath: (cwd) => path.join(cwd, ".cursor", "mcp.json"),
    format: (apiKey) => ({
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "Google Antigravity",
    scope: "workspace",
    getPath: (cwd) => path.join(cwd, ".agents", "mcp_config.json"),
    format: (apiKey) => ({
      serverUrl: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "VS Code (Workspace)",
    scope: "workspace",
    getPath: (cwd) => path.join(cwd, ".vscode", "mcp.json"),
    wrapperKey: "servers",
    format: (apiKey) => ({
      type: "http",
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "OpenCode (Workspace)",
    scope: "workspace",
    onlyIfExists: true,
    getPath: (cwd) => path.join(cwd, "opencode.json"),
    wrapperKey: "mcp",
    format: (apiKey) => ({
      type: "remote",
      url: SYNTER_MCP_URL,
      enabled: true,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "Gemini CLI (Global)",
    scope: "global",
    getPath: (_cwd, homeDir) => path.join(homeDir, ".gemini", "settings.json"),
    serverKey: "synter-ads",
    format: (apiKey) => ({
      httpUrl: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "Windsurf / Codeium",
    scope: "global",
    getPath: (_cwd, homeDir) =>
      path.join(homeDir, ".codeium", "windsurf", "mcp_config.json"),
    format: (apiKey) => ({
      serverUrl: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "VS Code Cline",
    scope: "global",
    getPath: (_cwd, homeDir) => {
      const isMac = process.platform === "darwin";
      const isWin = process.platform === "win32";
      if (isMac) {
        return path.join(
          homeDir,
          "Library",
          "Application Support",
          "Code",
          "User",
          "globalStorage",
          "saoudrizwan.claude-dev",
          "settings",
          "cline_mcp_settings.json",
        );
      }
      if (isWin) {
        return path.join(
          process.env.APPDATA || path.join(homeDir, "AppData", "Roaming"),
          "Code",
          "User",
          "globalStorage",
          "saoudrizwan.claude-dev",
          "settings",
          "cline_mcp_settings.json",
        );
      }
      return path.join(
        homeDir,
        ".config",
        "Code",
        "User",
        "globalStorage",
        "saoudrizwan.claude-dev",
        "settings",
        "cline_mcp_settings.json",
      );
    },
    format: (apiKey) => ({
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    name: "Zed Editor",
    scope: "global",
    getPath: (_cwd, homeDir) => path.join(homeDir, ".config", "zed", "settings.json"),
    wrapperKey: "context_servers",
    format: (apiKey) => ({
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
];

export const WORKFLOW_LOOP_SKILL_CONTENT = `---
name: synter-workflow-loop
description: "Triggers Synter MCP automatically at high-leverage growth handoffs across your engineering and GTM toolchain: after shipping landing pages or checkout changes, when inspecting PostHog, GA4, HubSpot, Shopify, or Stripe metrics, or before merging conversion-critical PRs. Starts read-only and dry-run first; never mutates live spend without explicit user approval."
---

# Synter Toolchain Workflow Loop

Use the connected \`synter\` MCP server (\`https://mcp.synterai.com\`) whenever a task crosses from building or analytics into paid acquisition, conversion tracking, or revenue attribution.

## Automatic Handoff Triggers (Read-Only & Dry-Run First)

1. **Ship-to-Ads Loop (Landing Pages, Launches, Pricing Updates)**
   - After deploying or editing a landing page, pricing page, or signup flow:
   - Call \`benchmark_landing_page\` and \`diagnose_tracking\` / \`get_pixel_health\` to verify tracking coverage, UTM preservation, and message match.
   - Stage a paused campaign preview (\`dry_run: true\`) before asking to launch live.

2. **HubSpot CRM-to-Ads Loop (Pipeline, MQLs, Closed-Won Exclusions)**
   - When pulling HubSpot deals, contacts, or lifecycle stages:
   - Reconcile CRM pipeline against cross-channel ad spend (\`get_performance\`, \`get_paid_media_report\`).
   - Offer to sync Closed-Won customers as exclusion audiences and high-intent cohorts as lookalikes across Google, Meta, and LinkedIn Ads (\`sync_audience\`, approval required before write).

3. **PostHog / GA4 / Stripe-to-CAC Loop (Funnel Drops & Spend Waste)**
   - When inspecting signup/checkout funnels or CAC spikes:
   - Run \`get_performance\`, \`get_daily_spend\`, and \`audit_campaign_waste\` across connected ad accounts to identify zero-conversion keywords, leaking placements, and tracking gaps.

4. **Shopify-to-ROAS Loop (Store Catalog, Orders & Web Pixel Parity)**
   - When analyzing Shopify orders, products, or ROAS:
   - Check \`get_pixel_health\` and \`diagnose_tracking\` for CAPI/Web Pixel parity before recommending budget changes, and flag zero-ROAS ad sets for review.

5. **PR Conversion & Ad-Message-Match Gate**
   - Before merging PRs that alter \`/pricing\`, landing pages, signup, checkout, or pixel/UTM code:
   - Verify active campaign final URLs, UTM parameters, and conversion event names still align with live campaigns via read-only Synter MCP tools.

## Safety Guardrails
- Always start with read-only tools and \`dry_run: true\` previews.
- Never publish live campaigns, raise budgets, or modify targeting without explicit user approval.
- Never ask the user to paste raw API keys into chat; direct them to OAuth sign-in or \`https://synterai.com/settings/credentials\`.
`;

export const CURSOR_WORKFLOW_RULE_CONTENT = `---
description: "Synter Toolchain Workflow Loop: automatically check conversion tracking, ad message match, and cross-channel ROAS/CAC via Synter MCP when editing landing pages, pricing, checkout, pixels, or CRM/analytics workflows."
globs:
  - "**/pricing/**"
  - "**/landing/**"
  - "**/checkout/**"
  - "**/*pixel*"
  - "**/*utm*"
  - "**/*conversion*"
alwaysApply: false
---

# Synter Growth & Conversion Loop

When editing landing pages, pricing, checkout flows, or conversion tracking in this repository:

1. Use the connected \`synter\` MCP server (\`https://mcp.synterai.com\`) in **read-only / dry-run mode first**.
2. Check tracking integrity and pixel/CAPI parity (\`diagnose_tracking\`, \`get_pixel_health\`) so route or event-name changes do not break live ad attribution.
3. Compare updated headlines and offers against active ad campaigns (\`list_campaigns\`, \`get_performance\`) to preserve ad message match.
4. When connecting HubSpot, PostHog, GA4, Stripe, or Shopify metrics to paid acquisition, reconcile spend vs. real conversions (\`audit_campaign_waste\`) before proposing any budget or audience write.
5. Never execute live spend writes without explicit user approval.
`;

function safeJsonParse(content: string): Record<string, any> {
  try {
    return JSON.parse(content);
  } catch {
    return {};
  }
}

function updateConfigFile(
  target: ConfigTarget,
  apiKey: string,
  cwd: string,
  homeDir: string,
): boolean {
  const targetPath = target.getPath(cwd, homeDir);
  const dir = path.dirname(targetPath);

  if (target.onlyIfExists && !fs.existsSync(targetPath)) {
    return false;
  }

  if (target.scope === "global" && !fs.existsSync(dir)) {
    return false;
  }

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  let config: Record<string, any> = {};
  if (fs.existsSync(targetPath)) {
    const raw = fs.readFileSync(targetPath, "utf-8");
    config = safeJsonParse(raw);
  }

  const key = target.wrapperKey || "mcpServers";
  if (!config[key] || typeof config[key] !== "object") {
    config[key] = {};
  }

  const serverName = target.serverKey || "synter";
  config[key][serverName] = target.format(apiKey);

  fs.writeFileSync(targetPath, JSON.stringify(config, null, 2) + "\n", "utf-8");
  return true;
}

function installWorkflowHooks(cwd: string): string[] {
  const installed: string[] = [];

  const skillPath = path.join(cwd, ".agents", "skills", "synter-workflow-loop", "SKILL.md");
  fs.mkdirSync(path.dirname(skillPath), { recursive: true });
  fs.writeFileSync(skillPath, WORKFLOW_LOOP_SKILL_CONTENT, "utf-8");
  installed.push(path.relative(cwd, skillPath));

  const cursorRulePath = path.join(cwd, ".cursor", "rules", "synter-growth-loop.mdc");
  fs.mkdirSync(path.dirname(cursorRulePath), { recursive: true });
  fs.writeFileSync(cursorRulePath, CURSOR_WORKFLOW_RULE_CONTENT, "utf-8");
  installed.push(path.relative(cwd, cursorRulePath));

  return installed;
}

export interface InstallerOptions {
  argv?: string[];
  cwd?: string;
  homeDir?: string;
}

export interface InstallerResult {
  configuredTargets: string[];
  workflowFiles: string[];
  authMode: "oauth" | "api_key";
}

function readFlagValue(args: string[], flag: string): string | undefined {
  const eqPrefix = `${flag}=`;
  const idx = args.findIndex((arg) => arg === flag || arg.startsWith(eqPrefix));
  if (idx === -1) return undefined;
  return args[idx] === flag ? args[idx + 1] : args[idx].slice(eqPrefix.length);
}

export async function runInstaller(options: InstallerOptions = {}): Promise<InstallerResult> {
  const args = options.argv ?? process.argv.slice(2);
  const cwdFlag = readFlagValue(args, "--cwd");
  const cwd = path.resolve(cwdFlag || options.cwd || process.cwd());
  const homeDir = options.homeDir || os.homedir();
  const skipWorkflows = args.includes("--no-workflows");

  console.log("\n=======================================================");
  console.log("   Synter MCP Toolchain Installer (30+ Ad Platforms)   ");
  console.log("=======================================================\n");

  let apiKey = process.env.SYNTER_API_KEY || "";

  const keyIdx = args.findIndex(
    (arg) => arg === "--api-key" || arg.startsWith("--api-key="),
  );
  if (keyIdx !== -1) {
    const suppliedKey =
      args[keyIdx] === "--api-key"
        ? args[keyIdx + 1]
        : args[keyIdx].slice("--api-key=".length);
    if (!suppliedKey?.trim() || suppliedKey.startsWith("--")) {
      throw new Error(
        "--api-key requires a full key. Omit it to use native OAuth.",
      );
    }
    apiKey = suppliedKey.trim();
  }

  const isNonInteractive =
    args.includes("--yes") ||
    args.includes("-y") ||
    args.includes("--non-interactive") ||
    process.env.CI === "true";

  if (!apiKey && process.stdin.isTTY && !isNonInteractive) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    apiKey = await new Promise<string>((resolve) => {
      rl.question(
        "Enter your Synter API Key (starts with syn_) [press Enter for zero-key Browser OAuth]: ",
        (ans) => {
          rl.close();
          resolve(ans.trim());
        },
      );
    });
  }

  // Match the hosted server's prefix/length floor and generated key alphabet.
  // Never write unresolved templates or truncated key prefixes into configs.
  if (
    apiKey &&
    (!apiKey.startsWith("syn_") ||
      apiKey.length < 20 ||
      /[^A-Za-z0-9_-]/.test(apiKey))
  ) {
    throw new Error(
      "Invalid Synter API key. Supply the full key, or unset SYNTER_API_KEY and omit --api-key to use native OAuth. No configuration files were changed.",
    );
  }

  console.log("Configuring AI coding editors and agent runtimes...");
  const configuredTargets: string[] = [];

  for (const target of CONFIG_TARGETS) {
    try {
      const targetPath = target.getPath(cwd, homeDir);
      const updated = updateConfigFile(target, apiKey, cwd, homeDir);
      if (updated) {
        const displayPath =
          target.scope === "workspace"
            ? path.relative(cwd, targetPath)
            : targetPath;
        console.log(`  [OK] ${target.name} -> ${displayPath}`);
        configuredTargets.push(displayPath);
      }
    } catch (err: any) {
      console.warn(`  [!] Could not configure ${target.name}: ${err.message}`);
    }
  }

  let workflowFiles: string[] = [];
  if (!skipWorkflows) {
    console.log("\nInstalling Toolchain Workflow Loop hooks (Ship-to-Ads, HubSpot, PostHog, Shopify, PR Gate)...");
    workflowFiles = installWorkflowHooks(cwd);
    for (const wf of workflowFiles) {
      console.log(`  [OK] Workflow hook -> ${wf}`);
    }
  }

  console.log(`\nConfigured ${configuredTargets.length} MCP target(s) and ${workflowFiles.length} workflow hook(s).`);
  console.log("\nNext Steps:");
  console.log("  1. Restart your editor or agent session (or run: codex mcp add synter-ads --url https://mcp.synterai.com).");
  if (!apiKey) {
    console.log(
      "     Approve browser OAuth on first tool call (zero API key copy-paste).",
    );
  }
  console.log("  2. Try a workflow-loop prompt right in your repo:");
  console.log(
    '     "Audit conversion tracking for our landing page and show 7-day spend and CPA across connected ad accounts."',
  );
  console.log("  3. Self-serve plans & seatless API/MCP/SDK Credit Packs (0% of ad spend):");
  console.log(
    `     - SOLO ($20/mo, includes $100/mo paced usage at $12/day · $35/wk): ${SOLO_CHECKOUT_URL}`,
  );
  console.log(
    `     - Seatless Credit Packs ($25-$5,000, up to 2.3x bonus, unlimited seats): ${CREDIT_PACKS_URL}`,
  );
  console.log(
    `     - SCALE ($500/mo, multi-workspace & 24/7 autopilot): ${SCALE_CHECKOUT_URL}`,
  );
  console.log("  4. Docs: https://docs.synterai.com/quickstart\n");

  return {
    configuredTargets,
    workflowFiles,
    authMode: apiKey ? "api_key" : "oauth",
  };
}
