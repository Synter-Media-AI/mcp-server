/**
 * Terminal mode.
 *
 * An MCP stdio server has nothing to show a human: it waits for JSON-RPC on
 * stdin. Before 1.4.13, `npx -y @synterai/mcp-server --demo` pasted into a
 * terminal printed one line to stderr and then sat there silently. When stdin
 * is an interactive terminal, nobody is an MCP client on the other end, so we
 * print something useful and exit. MCP clients spawn the server with piped
 * stdin, so they are unaffected. Pass --stdio to force server mode.
 */

import { getSandboxToolResult } from "./demo-sandbox.js";

const SIGNUP_URL =
  "https://synterai.com/sign-up?source=mcp&utm_source=mcp-server&utm_medium=terminal&utm_campaign=demo";

const PLATFORMS: Array<[string, string]> = [
  ["google", "Google Ads"],
  ["meta", "Meta"],
  ["linkedin", "LinkedIn"],
  ["reddit", "Reddit"],
];

function money(n: number): string {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function int(n: number): string {
  return n.toLocaleString("en-US");
}

function pad(s: string, width: number, right = false): string {
  return right ? s.padStart(width) : s.padEnd(width);
}

function nextSteps(version: string): string[] {
  return [
    "Connect it to your AI client (pick one):",
    "",
    "  Claude Code   claude mcp add synter-ads -- npx -y @synterai/mcp-server",
    "  Codex         codex mcp add synter -- npx -y @synterai/mcp-server",
    "  Cursor/VS Code  add this to your MCP config:",
    '                {"mcpServers":{"synter-ads":{"command":"npx","args":["-y","@synterai/mcp-server"]}}}',
    "  Hosted (30+ ad platforms, OAuth, no install)   https://mcp.synterai.com",
    "",
    "No API key is needed to try it: reads return sandbox data until you add one.",
    "",
    "What it costs, plainly. Own-account reads and dry_run previews are $0.00:",
    "  reads, your own accounts        $0.00",
    "  dry_run preview                 $0.00",
    "  pause, keywords, negatives      $0.05 each",
    "  budget change                   $0.125 each",
    "  campaign launch                 $5.00 each",
    "Writes never run without a dry run first, and every one is read back from the platform.",
    `For your real ad accounts, sign up at ${SIGNUP_URL}`,
    `then set SYNTER_API_KEY. Docs: https://synterai.com/mcp  (v${version})`,
  ];
}

export function renderDemoReport(version: string): string {
  const lines: string[] = [];
  lines.push(`Synter MCP demo (v${version}). Sandbox data, no account or API key used.`);
  lines.push("");
  lines.push("Weekly cross-channel report (last 7 days)");
  lines.push("");
  lines.push(
    pad("Platform", 12) + pad("Spend", 12, true) + pad("Clicks", 9, true) + pad("Conv.", 8, true) + pad("CPA", 9, true),
  );
  lines.push("-".repeat(50));

  let spend = 0;
  let clicks = 0;
  let conversions = 0;
  for (const [id, label] of PLATFORMS) {
    const res = getSandboxToolResult("get_performance", { platform: id, date_range: "LAST_7_DAYS" }) as Record<string, any>;
    const s = res.summary ?? {};
    const rowSpend = Number(s.total_spend_usd ?? 0);
    const rowClicks = Number(s.total_clicks ?? 0);
    const rowConv = Number(s.total_conversions ?? 0);
    spend += rowSpend;
    clicks += rowClicks;
    conversions += rowConv;
    lines.push(
      pad(label, 12) +
        pad(money(rowSpend), 12, true) +
        pad(int(rowClicks), 9, true) +
        pad(int(rowConv), 8, true) +
        pad(rowConv > 0 ? money(rowSpend / rowConv) : "-", 9, true),
    );
  }
  lines.push("-".repeat(50));
  lines.push(
    pad("Total", 12) +
      pad(money(spend), 12, true) +
      pad(int(clicks), 9, true) +
      pad(int(conversions), 8, true) +
      pad(conversions > 0 ? money(spend / conversions) : "-", 9, true),
  );

  const g = getSandboxToolResult("list_campaigns", { platform: "google", limit: 3 }) as Record<string, any>;
  const campaigns: Array<Record<string, any>> = Array.isArray(g.campaigns) ? g.campaigns : [];
  if (campaigns.length > 0) {
    lines.push("");
    lines.push("Top Google Ads campaigns");
    for (const c of campaigns) {
      lines.push(
        `  ${pad(String(c.campaign_name ?? c.name ?? c.campaign_id), 42)} ${pad(String(c.status ?? ""), 8)} ${money(Number(c.cost ?? 0))}`,
      );
    }
  }

  lines.push("");
  lines.push("This is what your AI assistant sees when it calls get_performance and list_campaigns.");
  lines.push("");
  lines.push(...nextSteps(version));
  return lines.join("\n");
}

export function renderWelcome(version: string): string {
  return [
    `Synter MCP server v${version}`,
    "",
    "This is an MCP server. It is meant to be started by an AI client such as Claude, Cursor or Codex,",
    "not run by hand. To see what it does, run:",
    "",
    "  npx -y @synterai/mcp-server --demo",
    "",
    ...nextSteps(version),
  ].join("\n");
}
