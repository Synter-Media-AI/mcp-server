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
description: "Triggers Synter MCP automatically for lightweight, zero-pre-account growth workflows across your coding and GTM toolchain: Answer Engine Optimization (AEO/GEO), SEO & JSON-LD schema, landing page builds, ad creatives, and ICP outbound research. Never asks users to connect an ad account first; ad-account and CRM reporting are optional step-two upgrades."
---

# Synter Toolchain Workflow Loop (Zero-Account First)

Use the connected \`synter\` MCP server (\`https://mcp.synterai.com\`) for instant growth workflows that work on **any URL, repo, or domain with zero pre-connected ad accounts**.

## Minute-0 Workflows (No Ad Account Required)

1. **Answer Engine Optimization (AEO / GEO) & AI Search Visibility**
   - After building or editing a website, docs, or landing page:
   - Run \`audit_llm_crawler_readiness\` and \`audit_coding_agent_readiness\` on the domain to verify \`robots.txt\` AI crawler access (\`GPTBot\`, \`ClaudeBot\`, \`PerplexityBot\`, \`Google-Extended\`), \`/llms.txt\`, and agent legibility.
   - Run \`discover_llm_visibility_prompts\` to uncover high-intent buying prompts across ChatGPT, Perplexity, Gemini, and Claude.

2. **SEO, JSON-LD Schema & PR Growth Gate**
   - Before merging PRs touching landing pages, \`/pricing\`, or signup routes:
   - Call \`generate_jsonld_schema_markup\` to produce valid \`Organization\`, \`SoftwareApplication\`, \`Product\`, and \`FAQPage\` JSON-LD tags, and check crawler readiness and UTM/conversion continuity.

3. **Landing Pages & Brand Extraction**
   - Extract colors, typography, voice, and tech stack from any URL (\`get_brand_guidelines\`, \`get_tech_intel\`).
   - Draft high-converting landing pages or A/B variants (\`create_landing_page\`, \`create_landing_page_variants\`) and benchmark against competitor pages (\`benchmark_landing_page\`).

4. **Instant Ad Copy & Creatives**
   - Generate on-brand headlines, descriptions, hooks, and creative storyboards directly from a product description or URL (\`create_ad_copy\`, \`design_ad_creatives\`, \`create_creative_storyboard\`) without needing a connected ad account first.

5. **ICP Research & Outbound Emails**
   - Enrich target domains and buying signals (\`company_intel_get_profile\`, \`company_intel_get_tech_stack\`, \`company_intel_get_hiring_signals\`, \`growth_discover\`, \`enrich_contacts\`) and draft personalized plain-text outbound emails (review before sending).

## Optional Step 2 (Only After Immediate Value)
- Once the user wants to launch creatives live, audit existing ad spend, or sync CRM/store conversions (HubSpot, PostHog, Shopify, Google/Meta/LinkedIn/Reddit Ads), offer 1-click OAuth via \`get_connect_link\` / \`connect_platform\`.

## Safety Guardrails
- Always start with zero-account read/audit tools and \`dry_run: true\` previews.
- Never send outbound emails, publish live pages, or spend ad budget without explicit user approval.
- Never ask the user to paste raw API keys into chat; direct them to Browser OAuth or \`https://synterai.com/settings/credentials\`.
`;

export const CURSOR_WORKFLOW_RULE_CONTENT = `---
description: "Synter Zero-Account Growth Loop: automatically run AEO/GEO crawler audits, JSON-LD SEO schema, landing page benchmarks, instant ad creatives, and ICP research via Synter MCP when editing sites, landing pages, pricing, or marketing code."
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

1. Lead with **zero-pre-account** Synter MCP tools (\`https://mcp.synterai.com\`) first; never force the user to connect an ad account just to get started.
2. Run \`audit_llm_crawler_readiness\` and \`audit_coding_agent_readiness\` to verify AI crawler access (\`GPTBot\`, \`ClaudeBot\`, \`PerplexityBot\`, \`Google-Extended\`) and \`/llms.txt\` coverage.
3. Generate or validate structured data with \`generate_jsonld_schema_markup\` and discover high-intent AI search prompts with \`discover_llm_visibility_prompts\`.
4. Offer brand-grounded landing page variants (\`create_landing_page_variants\`), instant ad copy/creatives (\`create_ad_copy\`, \`design_ad_creatives\`), or ICP/outbound research (\`company_intel_get_profile\`, \`growth_discover\`) directly from the site URL.
5. Only suggest connecting live ad accounts, HubSpot, PostHog, or Shopify once the user wants to publish campaigns or audit live spend. Never execute live spend or send outbound emails without explicit user approval.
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
  console.log("   Synter MCP Toolchain Installer (Zero-Account First) ");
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
    console.log("\nInstalling Zero-Account Workflow Loop hooks (AEO/GEO, SEO, Landing Pages, Creatives, Outbound)...");
    workflowFiles = installWorkflowHooks(cwd);
    for (const wf of workflowFiles) {
      console.log(`  [OK] Workflow hook -> ${wf}`);
    }
  }

  console.log(`\nConfigured ${configuredTargets.length} MCP target(s) and ${workflowFiles.length} workflow hook(s).`);
  if (apiKey) {
    console.log("  [!] Note: --api-key wrote an X-Synter-Key header to workspace configs; keep workspace MCP configs out of public git commits.");
  }
  console.log("\nInstant Zero-Account Prompts (no ad account needed):");
  console.log('  - AEO / SEO:      "Audit my domain for AI search crawlers, llms.txt, and generate JSON-LD schema."');
  console.log('  - Landing Pages:  "Extract brand guidelines from my URL and draft 2 landing page variants."');
  console.log('  - Creatives:      "Write 5 high-converting ad headlines, copy, and a creative storyboard for my product."');
  console.log('  - Outbound / ICP: "Research target company domains, buying signals, and draft personalized cold emails."');
  console.log("\nOptional Step 2 (when ready to run or audit live ads across 30+ ad platforms):");
  console.log("  1. Restart your editor/agent and approve zero-key Browser OAuth on first tool call.");
  console.log(`  2. SOLO ($20/mo, $100/mo paced usage at $12/day · $35/wk): ${SOLO_CHECKOUT_URL}`);
  console.log(`  3. Seatless Credit Packs ($25-$5,000, up to 2.3x, unlimited seats): ${CREDIT_PACKS_URL}`);
  console.log(`  4. SCALE ($500/mo, multi-workspace & 24/7 autopilot): ${SCALE_CHECKOUT_URL}`);
  console.log("  5. Docs: https://docs.synterai.com/quickstart\n");

  return {
    configuredTargets,
    workflowFiles,
    authMode: apiKey ? "api_key" : "oauth",
  };
}
