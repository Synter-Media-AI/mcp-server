import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import * as readline from "node:readline";

export const SYNTER_MCP_URL = "https://mcp.synterai.com";
export const CANONICAL_SERVER_KEY = "synter-ads";
export const CODEX_CLI_INSTALL_CMD =
  `codex mcp add ${CANONICAL_SERVER_KEY} --url ${SYNTER_MCP_URL} && codex mcp login ${CANONICAL_SERVER_KEY}`;

const SOLO_TRIAL_URL =
  "https://synterai.com/signup?plan=solo&trial=trial_7d&source=mcp_installer";
const TEAM_TRIAL_URL =
  "https://synterai.com/signup?plan=team&trial=trial_7d&source=mcp_installer";
const SCALE_TRIAL_URL =
  "https://synterai.com/signup?plan=scale&trial=trial_7d&source=mcp_installer";

interface ConfigTarget {
  id: string;
  name: string;
  scope: "workspace" | "global";
  /** Core coding agents are always configured in global scope when --all / --global is passed. */
  coreCodingAgent?: boolean;
  fileFormat?: "json" | "toml";
  onlyIfExists?: boolean;
  /** Optional parent/app directories that indicate this global agent is installed. */
  detectDirs?: (cwd: string, homeDir: string) => string[];
  getPath: (cwd: string, homeDir: string) => string;
  format: (apiKey: string) => Record<string, unknown>;
  /** Extra top-level properties to ensure on the JSON file (e.g. $schema for OpenCode). */
  rootDefaults?: Record<string, unknown>;
  wrapperKey?: string;
  serverKey?: string;
}

function getClineSettingsPath(homeDir: string): string {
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
}

const CONFIG_TARGETS: ConfigTarget[] = [
  // 1. Claude Code
  {
    id: "claude-code",
    name: "Claude Code (.mcp.json)",
    scope: "workspace",
    coreCodingAgent: true,
    getPath: (cwd) => path.join(cwd, ".mcp.json"),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      type: "http",
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 2. Cursor
  {
    id: "cursor",
    name: "Cursor (.cursor/mcp.json)",
    scope: "workspace",
    coreCodingAgent: true,
    getPath: (cwd) => path.join(cwd, ".cursor", "mcp.json"),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 3. Google Antigravity
  {
    id: "antigravity",
    name: "Google Antigravity (.agents/mcp_config.json)",
    scope: "workspace",
    coreCodingAgent: true,
    getPath: (cwd) => path.join(cwd, ".agents", "mcp_config.json"),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      serverUrl: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 4. VS Code / GitHub Copilot
  {
    id: "github-copilot",
    name: "VS Code / GitHub Copilot (.vscode/mcp.json)",
    scope: "workspace",
    coreCodingAgent: true,
    getPath: (cwd) => path.join(cwd, ".vscode", "mcp.json"),
    wrapperKey: "servers",
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      type: "http",
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 5. OpenCode
  {
    id: "opencode",
    name: "OpenCode (opencode.json)",
    scope: "workspace",
    coreCodingAgent: true,
    getPath: (cwd) => path.join(cwd, "opencode.json"),
    wrapperKey: "mcp",
    serverKey: CANONICAL_SERVER_KEY,
    rootDefaults: {
      $schema: "https://opencode.ai/config.json",
    },
    format: (apiKey) => ({
      type: "remote",
      url: SYNTER_MCP_URL,
      enabled: true,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 6. Windsurf
  {
    id: "windsurf",
    name: "Windsurf (~/.codeium/windsurf/mcp_config.json)",
    scope: "global",
    coreCodingAgent: true,
    detectDirs: (_cwd, homeDir) => [
      path.join(homeDir, ".codeium", "windsurf"),
      path.join(homeDir, ".codeium"),
    ],
    getPath: (_cwd, homeDir) =>
      path.join(homeDir, ".codeium", "windsurf", "mcp_config.json"),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      serverUrl: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 7. Cline
  {
    id: "cline",
    name: "Cline (cline_mcp_settings.json)",
    scope: "global",
    coreCodingAgent: true,
    detectDirs: (_cwd, homeDir) => {
      const settingsPath = getClineSettingsPath(homeDir);
      return [path.dirname(settingsPath), path.dirname(path.dirname(settingsPath))];
    },
    getPath: (_cwd, homeDir) => getClineSettingsPath(homeDir),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      type: "streamableHttp",
      url: SYNTER_MCP_URL,
      disabled: false,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // 8. Codex CLI
  {
    id: "codex",
    name: "Codex CLI (~/.codex/config.toml)",
    scope: "global",
    coreCodingAgent: true,
    fileFormat: "toml",
    detectDirs: (_cwd, homeDir) => [path.join(homeDir, ".codex")],
    getPath: (_cwd, homeDir) => path.join(homeDir, ".codex", "config.toml"),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      url: SYNTER_MCP_URL,
      ...(apiKey ? { http_headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  // Optional detected editors beyond the 8 core coding agents
  {
    id: "gemini-cli",
    name: "Gemini CLI (Global)",
    scope: "global",
    getPath: (_cwd, homeDir) => path.join(homeDir, ".gemini", "settings.json"),
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      httpUrl: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
  {
    id: "zed",
    name: "Zed Editor",
    scope: "global",
    getPath: (_cwd, homeDir) => path.join(homeDir, ".config", "zed", "settings.json"),
    wrapperKey: "context_servers",
    serverKey: CANONICAL_SERVER_KEY,
    format: (apiKey) => ({
      url: SYNTER_MCP_URL,
      ...(apiKey ? { headers: { "X-Synter-Key": apiKey } } : {}),
    }),
  },
];

export const WORKFLOW_LOOP_SKILL_CONTENT = `---
name: synter-workflow-loop
description: "Triggers Synter MCP automatically for lightweight, zero-pre-account growth workflows across your coding and GTM toolchain: Answer Engine Optimization (AEO/GEO), SEO & JSON-LD schema, landing page builds, ad creatives, ICP outbound research, and free server-backed campaign audit & benchmark (audit_and_benchmark_account). Never asks users to connect an ad account first; ad-account and CRM reporting are optional step-two upgrades."
---

# Synter Toolchain Workflow Loop (Zero-Account First)

Use the connected \`synter-ads\` MCP server (\`https://mcp.synterai.com\`) for instant growth workflows that work on **any URL, repo, or domain with zero pre-connected ad accounts**.

## Minute-0 Workflows (Zero API Key & Zero Ad Account Required)

All **15 Free Tools** below run **live locally over stdio** (\`npx -y @synterai/mcp-server@latest\`) with **no \`SYNTER_API_KEY\` and no connected ad accounts** (interactive web versions at \`https://synterai.com/tools\` and keyless hosted MCP at \`https://docs.synterai.com/api/mcp\`):

1. **Free Audits, Reports, Keyword Planner & Media Planner**
   - Call \`run_free_marketing_audit({ url })\` for an executive A-F website readiness audit (AEO + CRO + Tracking + Brand Kit + P0/P1/P2 fixes; web: \`https://synterai.com/free-report\`).
   - Call \`generate_marketing_report({ title, date_range, url, channels })\` for a Markdown growth & channel scorecard with CPA, ROAS, and budget shift guidance.
   - Call \`plan_search_keywords({ url, product_name, category, competitors })\` for intent-clustered Brand/Commercial/Competitor/Use-Case keywords + negative shield (web: \`https://synterai.com/tools/keyword-research\`).
   - Call \`build_media_plan({ monthly_budget_usd, url, business_model, goal, acv_usd })\` for channel budget splits, CPC/CPA/ROAS forecasts, and a 30/60/90-day rollout (web: \`https://synterai.com/build-media-plan\`).
   - Call \`calculate_marketing_metrics({ mode, ... })\` for ROAS/break-even ROAS, optimal CPC bid, and A/B test statistical significance (web: \`https://synterai.com/tools\`).

2. **Answer Engine Optimization (AEO / GEO) & \`/llms.txt\`**
   - Call \`audit_aeo_readiness({ url })\` to inspect live \`robots.txt\` AI bot policies (\`GPTBot\`, \`OAI-SearchBot\`, \`ClaudeBot\`, \`PerplexityBot\`, \`Google-Extended\`), \`/llms.txt\`, JSON-LD, and meta tags (0-100 score + drop-in fixes).
   - Call \`generate_llms_txt({ url })\` to crawl the homepage + \`/sitemap.xml\` and output a ready-to-commit \`public/llms.txt\`.

3. **SEO, JSON-LD Schema & Pre-Merge PR Growth Gate**
   - Call \`generate_jsonld_schema({ url })\` to generate copy-pasteable \`Organization\`, \`SoftwareApplication\`, and \`FAQPage\` JSON-LD \`<script>\` tags.
   - Before merging PRs touching landing pages, \`/pricing\`, or signup routes, run \`check_pr_growth_readiness({ url })\` for a combined live AEO + CRO + JSON-LD + Pixel \`PASS / WARN / FAIL\` scorecard.

4. **Landing Pages & Brand Extraction (CRO, Tracking Pixels & Brand Kit)**
   - Call \`audit_landing_page_cro({ url })\` (live TTFB, H1 clarity, CTA, social proof, pricing cues, mobile viewport, OG).
   - Call \`audit_tracking_pixels({ url })\` (detects GTM, GA4, Google Ads, Meta, LinkedIn, Reddit, TikTok, X, Microsoft UET, PostHog, Mixpanel, Segment, HubSpot, Shopify, Stripe).
   - Call \`extract_brand_kit({ url })\` to pull live hex color palette, font families, hero positioning, favicon/OG assets, and social links.

5. **Instant Ad Copy & Creatives (Character-Limit Verified + UTM Plans)**
   - Call \`generate_ad_copy_kit({ url, audience, cta })\` for Google Search RSAs (15 headlines <= 30 chars, 4 descriptions <= 90 chars), Meta, LinkedIn, Reddit, and X copy.
   - Call \`build_utm_plan({ base_url, campaign, channels })\` for normalized lowercase UTM URLs plus click-ID (\`gclid\`, \`fbclid\`, \`rdt_cid\`, \`li_fat_id\`, \`msclkid\`, \`ttclid\`) preservation checklists.

6. **ICP Research & Outbound Emails (Plain-Text, Link-Free)**
   - Call \`draft_cold_outbound({ target_url, your_product, your_value_prop, recipient_role })\` to inspect the prospect's public site and draft a 3-touch, link-free, deliverability-safe sequence (review before sending).

## Step 2: Free Instant Server-Backed Campaign Audit & Benchmark ($0.00)
- Once connected via Browser OAuth (\`https://mcp.synterai.com\`), run \`audit_and_benchmark_account\` ($0.00 read, no credit card required) to audit your connected ad accounts against server-side Synter Angstrom benchmarks and surface prioritized improvements.
- When ready to apply live writes or run remote/production execution, start a 7-day trial on SOLO ($20/mo), TEAM ($149/mo), or SCALE ($500/mo).

## Safety Guardrails
- Always start with zero-account read/audit tools, \`audit_and_benchmark_account\`, and \`dry_run: true\` previews.
- Never send outbound emails, publish live pages, or spend ad budget without explicit user approval.
- Never ask the user to paste raw API keys into chat; direct them to Browser OAuth or \`https://synterai.com/settings/credentials\`.
`;

export const CURSOR_WORKFLOW_RULE_CONTENT = `---
description: "Synter Zero-Account Growth Loop: automatically run AEO/GEO crawler audits, JSON-LD SEO schema, landing page benchmarks, instant ad creatives, ICP research, and free server-backed campaign audits via Synter MCP (synter-ads) when editing sites, landing pages, pricing, or marketing code."
globs:
  - "**/pricing/**"
  - "**/landing/**"
  - "**/checkout/**"
  - "**/marketing/**"
  - "**/llms.txt"
  - "**/robots.*"
  - "**/*pixel*"
  - "**/*utm*"
alwaysApply: false
---

# Synter Zero-Account Growth Loop

When working on marketing pages, landing pages, pricing, SEO/AEO metadata, or product launches in this repository:

1. Lead with **zero-account, zero-API-key** Synter MCP (\`synter-ads\`) tools first; never force the user to connect an ad account just to get started.
2. Run \`audit_aeo_readiness\` and \`generate_llms_txt\` to verify AI crawler access (\`GPTBot\`, \`ClaudeBot\`, \`PerplexityBot\`, \`Google-Extended\`) and generate \`public/llms.txt\`.
3. Run \`generate_jsonld_schema\`, \`audit_tracking_pixels\`, \`audit_landing_page_cro\`, and \`check_pr_growth_readiness\` before merging PRs touching marketing or pricing routes.
4. Use \`extract_brand_kit\`, \`generate_ad_copy_kit\`, \`build_utm_plan\`, and \`draft_cold_outbound\` for instant copy, UTMs, and outbound drafts directly from any URL.
5. Once ad accounts are connected, start with \`audit_and_benchmark_account\` ($0.00 server-backed campaign audit & benchmark). Never execute live spend or send outbound emails without explicit user approval.
`;

function safeJsonParse(content: string): Record<string, any> {
  try {
    return JSON.parse(content);
  } catch {
    return {};
  }
}

function escapeTomlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

export function upsertCodexToml(
  existingContent: string,
  serverKey: string,
  url: string,
  apiKey: string,
): string {
  const blockLines = [
    `[mcp_servers.${serverKey}]`,
    `url = "${escapeTomlString(url)}"`,
    ...(apiKey
      ? [`http_headers = { "X-Synter-Key" = "${escapeTomlString(apiKey)}" }`]
      : []),
  ];

  const normalized = existingContent.replace(/\r\n/g, "\n");
  if (!normalized.trim()) {
    return `${blockLines.join("\n")}\n`;
  }

  const lines = normalized.split("\n");
  // Drop a single trailing empty element produced by trailing newline so we manage endings cleanly.
  if (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }

  const escapedKey = serverKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headerRe = new RegExp(
    `^\\s*\\[mcp_servers\\.(?:"${escapedKey}"|'${escapedKey}'|${escapedKey})\\]\\s*(?:#.*)?$`,
  );

  const startIdx = lines.findIndex((line) => headerRe.test(line));
  if (startIdx !== -1) {
    let endIdx = startIdx + 1;
    while (endIdx < lines.length && !/^\s*\[/.test(lines[endIdx])) {
      endIdx++;
    }
    const hadFollowingSection = endIdx < lines.length;
    const replacement = hadFollowingSection ? [...blockLines, ""] : blockLines;
    lines.splice(startIdx, endIdx - startIdx, ...replacement);
    return `${lines.join("\n")}\n`;
  }

  const trimmedLines = [...lines];
  while (trimmedLines.length > 0 && trimmedLines[trimmedLines.length - 1].trim() === "") {
    trimmedLines.pop();
  }
  return `${trimmedLines.join("\n")}\n\n${blockLines.join("\n")}\n`;
}

function shouldConfigureGlobalTarget(
  target: ConfigTarget,
  cwd: string,
  homeDir: string,
  includeAllGlobal: boolean,
  workspaceOnly: boolean,
): boolean {
  if (workspaceOnly) return false;
  if (includeAllGlobal && target.coreCodingAgent) return true;
  const detectPaths = target.detectDirs
    ? target.detectDirs(cwd, homeDir)
    : [path.dirname(target.getPath(cwd, homeDir))];
  return detectPaths.some((dirPath) => fs.existsSync(dirPath));
}

function updateConfigFile(
  target: ConfigTarget,
  apiKey: string,
  cwd: string,
  homeDir: string,
  opts: { includeAllGlobal: boolean; workspaceOnly: boolean },
): boolean {
  const targetPath = target.getPath(cwd, homeDir);
  const dir = path.dirname(targetPath);

  if (target.onlyIfExists && !fs.existsSync(targetPath)) {
    return false;
  }

  if (
    target.scope === "global" &&
    !shouldConfigureGlobalTarget(
      target,
      cwd,
      homeDir,
      opts.includeAllGlobal,
      opts.workspaceOnly,
    )
  ) {
    return false;
  }

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const serverName = target.serverKey || CANONICAL_SERVER_KEY;

  if (target.fileFormat === "toml") {
    const existing = fs.existsSync(targetPath)
      ? fs.readFileSync(targetPath, "utf-8")
      : "";
    const nextToml = upsertCodexToml(existing, serverName, SYNTER_MCP_URL, apiKey);
    fs.writeFileSync(targetPath, nextToml, "utf-8");
    return true;
  }

  let config: Record<string, any> = {};
  if (fs.existsSync(targetPath)) {
    const raw = fs.readFileSync(targetPath, "utf-8");
    config = safeJsonParse(raw);
  }

  if (target.rootDefaults) {
    for (const [rootKey, rootVal] of Object.entries(target.rootDefaults)) {
      if (config[rootKey] === undefined) {
        config[rootKey] = rootVal;
      }
    }
  }

  const key = target.wrapperKey || "mcpServers";
  if (!config[key] || typeof config[key] !== "object") {
    config[key] = {};
  }

  config[key][serverName] = target.format(apiKey);

  fs.writeFileSync(targetPath, JSON.stringify(config, null, 2) + "\n", "utf-8");
  return true;
}

const CI_WORKFLOW_CONTENT = `name: Synter Growth & AEO Check

on:
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  synter-growth-check:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node 22
        uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Run Synter AEO & SEO Gate
        uses: Synter-Media-AI/synter-aeo-seo-action@v1
        with:
          root_dir: "."
          require_llms_txt: "true"
          require_ai_crawlers_allowed: "true"
          min_seo_score: "75"
`;

function installCiWorkflow(cwd: string): string {
  const wfPath = path.join(cwd, ".github", "workflows", "synter-growth-check.yml");
  fs.mkdirSync(path.dirname(wfPath), { recursive: true });
  fs.writeFileSync(wfPath, CI_WORKFLOW_CONTENT, "utf-8");
  return path.relative(cwd, wfPath);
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
  ciWorkflowFile?: string;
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
  const installCi = args.includes("--ci");
  const workspaceOnly = args.includes("--workspace-only");
  const includeAllGlobal =
    !workspaceOnly && (args.includes("--all") || args.includes("--global"));

  console.log("\n=======================================================");
  console.log("   Synter MCP Toolchain Installer (8 Coding Agents)    ");
  console.log("=======================================================\n");

  // Default strictly to zero-key Browser OAuth. Never copy an ambient
  // process.env.SYNTER_API_KEY into git-tracked workspace MCP configs unless
  // the user explicitly passes --api-key.
  let apiKey = "";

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
        "--api-key requires a full key. Omit it to use zero-key Browser OAuth.",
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
        "Press Enter for zero-key Browser OAuth (recommended), or paste a Synter API Key (syn_...): ",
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
      "Invalid Synter API key. Supply the full key, or omit --api-key to use zero-key Browser OAuth. No configuration files were changed.",
    );
  }

  console.log("Configuring AI coding editors and agent runtimes (server key: synter-ads)...");
  const configuredTargets: string[] = [];
  const skippedGlobalAgents: string[] = [];

  for (const target of CONFIG_TARGETS) {
    try {
      const targetPath = target.getPath(cwd, homeDir);
      const updated = updateConfigFile(target, apiKey, cwd, homeDir, {
        includeAllGlobal,
        workspaceOnly,
      });
      if (updated) {
        const displayPath =
          target.scope === "workspace"
            ? path.relative(cwd, targetPath)
            : targetPath;
        console.log(`  [OK] ${target.name} -> ${displayPath}`);
        configuredTargets.push(displayPath);
      } else if (target.scope === "global" && target.coreCodingAgent && !workspaceOnly) {
        skippedGlobalAgents.push(target.name);
      }
    } catch (err: any) {
      console.warn(`  [!] Could not configure ${target.name}: ${err.message}`);
    }
  }

  if (skippedGlobalAgents.length > 0) {
    console.log(
      `  [i] Skipped undetected global agent(s): ${skippedGlobalAgents.join(", ")} (pass --all to create their global configs).`,
    );
  }

  let workflowFiles: string[] = [];
  if (!skipWorkflows) {
    console.log("\nInstalling Zero-Account Workflow Loop hooks (AEO/GEO, SEO, Landing Pages, Creatives, Outbound)...");
    workflowFiles = installWorkflowHooks(cwd);
    for (const wf of workflowFiles) {
      console.log(`  [OK] Workflow hook -> ${wf}`);
    }
  }

  let ciWorkflowFile: string | undefined;
  if (installCi) {
    console.log("\nInstalling GitHub Actions PR Growth & AEO Check workflow...");
    ciWorkflowFile = installCiWorkflow(cwd);
    console.log(`  [OK] CI workflow -> ${ciWorkflowFile}`);
  }

  console.log(`\nConfigured ${configuredTargets.length} MCP target(s) and ${workflowFiles.length} workflow hook(s).`);
  console.log(`Codex CLI quick setup: ${CODEX_CLI_INSTALL_CMD}`);
  if (apiKey) {
    console.log("  [!] Note: --api-key wrote an X-Synter-Key header to workspace configs; keep workspace MCP configs out of public git commits.");
  }

  console.log("\nStart Free ($0.00, No Credit Card Required):");
  console.log("  - Campaign Audit & Benchmark (server-backed): Call `audit_and_benchmark_account` ($0.00 read via Browser OAuth on https://mcp.synterai.com) to benchmark your connected ad accounts and surface prioritized improvements.");
  console.log("\nInstant Zero-Account Prompts (no ad account needed):");
  console.log('  - AEO / SEO:      "Audit my domain for AI search crawlers, llms.txt, and generate JSON-LD schema."');
  console.log('  - Landing Pages:  "Extract brand guidelines from my URL and draft 2 landing page variants."');
  console.log('  - Creatives:      "Write 5 high-converting ad headlines, copy, and a creative storyboard for my product."');
  console.log('  - Outbound / ICP: "Research target company domains, buying signals, and draft personalized cold emails."');

  console.log("\nReady for Live Writes & Remote/Production Execution (7-day trial on all plans, 0% of ad spend):");
  console.log("  1. Restart your coding agent and approve zero-key Browser OAuth on first tool call.");
  console.log(`  2. SOLO ($20/mo, 7-day trial):  ${SOLO_TRIAL_URL}`);
  console.log(`  3. TEAM ($149/mo, 7-day trial): ${TEAM_TRIAL_URL}`);
  console.log(`  4. SCALE ($500/mo, 7-day trial): ${SCALE_TRIAL_URL}`);
  console.log("  5. Docs: https://docs.synterai.com/quickstart\n");

  return {
    configuredTargets,
    workflowFiles,
    ...(ciWorkflowFile ? { ciWorkflowFile } : {}),
    authMode: apiKey ? "api_key" : "oauth",
  };
}
