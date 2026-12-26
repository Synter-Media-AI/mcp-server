// Connect cards: what a tool call returns when it needs a Synter account, an
// API key or an ad platform connection. Pure module (no top-level side effects)
// so it can be imported by tests.
//
// A card is delivered three ways so every client gets the best it can render:
//   1. MCP Apps: the result carries `_meta.ui.resourceUri` plus
//      `structuredContent`, and the server serves the ui://synter/connect-card
//      HTML resource. Hosts that implement MCP Apps render a real card.
//   2. URL-mode elicitation: when the client declares `elicitation.url`, the
//      server asks the client to open the link (see index.ts).
//   3. Markdown fallback: content[0].text is a short card with exactly one
//      button-style link, which every client can show.

import { ADVERTISED_PLATFORMS } from "./platform-routing.js";
import { CONNECT_CARD_HTML } from "./connect-card-ui.js";
import { MCP_SERVER_VERSION, MCP_TRANSPORT } from "./version.js";

export const CONNECT_CARD_URI = "ui://synter/connect-card";
export const CONNECT_CARD_MIME = "text/html;profile=mcp-app";
export const CONNECT_CARD_SCHEMA = "synter.connect_card.v1";
export { CONNECT_CARD_HTML, MCP_SERVER_VERSION, MCP_TRANSPORT };

export const WEB_BASE = (process.env.SYNTER_WEB_URL || process.env.SYNTER_API_URL || "https://synterai.com").replace(/\/+$/, "");
export const LOGO_BASE = "https://synterai.com/logos/platforms";

export interface PlatformCard {
  id: string;
  label: string;
  /** Slug used by https://synterai.com/mcp/<slug>/connect */
  slug: string;
  logo: string;
}

const P = (id: string, label: string, slug: string, logoFile: string): PlatformCard => ({
  id,
  label,
  slug,
  logo: `${LOGO_BASE}/${logoFile}`,
});

export const PLATFORM_CARDS: Record<string, PlatformCard> = {
  google: P("google", "Google Ads", "google", "google_ads.svg"),
  meta: P("meta", "Meta Ads", "meta", "meta_ads.svg"),
  linkedin: P("linkedin", "LinkedIn Ads", "linkedin", "linkedin_ads.svg"),
  microsoft: P("microsoft", "Microsoft Ads", "microsoft", "microsoft_ads.svg"),
  reddit: P("reddit", "Reddit Ads", "reddit", "reddit_ads.svg"),
  tiktok: P("tiktok", "TikTok Ads", "tiktok", "tiktok_ads.svg"),
  x: P("x", "X Ads", "x", "x_ads.svg"),
  pinterest: P("pinterest", "Pinterest Ads", "pinterest", "pinterest_ads.svg"),
  snapchat: P("snapchat", "Snapchat Ads", "snapchat", "snapchat_ads.svg"),
  spotify: P("spotify", "Spotify Ads", "spotify", "spotify_ads.svg"),
  amazon_ads: P("amazon_ads", "Amazon Ads", "amazon", "amazon_ads.png"),
  amazon_dsp: P("amazon_dsp", "Amazon DSP", "amazon-dsp", "amazon_dsp.svg"),
  the_trade_desk: P("the_trade_desk", "The Trade Desk", "the-trade-desk", "thetradedesk.svg"),
  openai: P("openai", "OpenAI Ads", "openai", "openai_ads.svg"),
  dv360: P("dv360", "Display & Video 360", "dv360", "dv360.svg"),
  stackadapt: P("stackadapt", "StackAdapt", "stackadapt", "stackadapt.svg"),
  criteo: P("criteo", "Criteo Commerce Media", "criteo", "criteo.svg"),
  walmart_connect: P("walmart_connect", "Walmart Connect", "walmart-connect", "walmart_connect.svg"),
  instacart_ads: P("instacart_ads", "Instacart Ads", "instacart-ads", "instacart_ads.svg"),
  target_roundel: P("target_roundel", "Target Roundel", "target-roundel", "target_roundel.svg"),
  apple_search_ads: P("apple_search_ads", "Apple Search Ads", "apple-search-ads", "apple_search_ads.svg"),
  taboola: P("taboola", "Taboola", "taboola", "taboola.svg"),
  vibe_co: P("vibe_co", "Vibe.co CTV", "vibe-co", "vibe_co.png"),
  demandbase: P("demandbase", "Demandbase ABM", "demandbase", "demandbase.svg"),
  freewheel: P("freewheel", "FreeWheel", "freewheel", "freewheel.svg"),
  cm360: P("cm360", "Campaign Manager 360", "cm360", "cm360.svg"),
  sa360: P("sa360", "Search Ads 360", "sa360", "sa360.png"),
  ebay: P("ebay", "eBay Ads", "ebay", "ebay.svg"),
  applovin: P("applovin", "AppLovin", "applovin", "applovin.svg"),
  impact: P("impact", "impact.com", "impact", "impact.svg"),
  roku: P("roku", "Roku Ads", "roku", "roku_ads.svg"),
  samsung: P("samsung", "Samsung Ads", "samsung", "samsung_ads.svg"),
};

// Every advertised platform must have a card.
for (const id of ADVERTISED_PLATFORMS) {
  if (!PLATFORM_CARDS[id]) throw new Error(`connect-card: missing card for platform ${id}`);
}

const ALIASES: Record<string, string> = {
  google_ads: "google",
  meta_ads: "meta",
  facebook: "meta",
  facebook_ads: "meta",
  instagram: "meta",
  linkedin_ads: "linkedin",
  microsoft_ads: "microsoft",
  bing: "microsoft",
  bing_ads: "microsoft",
  reddit_ads: "reddit",
  tiktok_ads: "tiktok",
  x_ads: "x",
  twitter: "x",
  twitter_ads: "x",
  pinterest_ads: "pinterest",
  snap: "snapchat",
  snap_ads: "snapchat",
  snapchat_ads: "snapchat",
  spotify_ads: "spotify",
  amazon: "amazon_ads",
  trade_desk: "the_trade_desk",
  thetradedesk: "the_trade_desk",
  ttd: "the_trade_desk",
  openai_ads: "openai",
  chatgpt_ads: "openai",
  display_video_360: "dv360",
  stackadapt_ads: "stackadapt",
};

export function resolvePlatformId(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const key = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (!key) return undefined;
  if (PLATFORM_CARDS[key]) return key;
  return ALIASES[key];
}

/**
 * Stable client slug for utm_content. Known clients report different names per
 * release ("codex-mcp-client", "cursor-vscode", "Visual Studio Code"), so fold
 * the common ones; anything else is slugified as reported.
 */
export function slugifyClient(name: unknown): string {
  if (typeof name !== "string") return "unknown";
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  if (!slug) return "unknown";
  if (slug.startsWith("codex")) return "codex";
  if (slug.startsWith("cursor")) return "cursor";
  if (slug.includes("visual-studio-code") || slug === "vscode" || slug.startsWith("vscode")) return "vscode";
  if (slug.startsWith("claude-code")) return "claude-code";
  if (slug.startsWith("claude-ai") || slug.startsWith("claude-desktop")) return "claude-desktop";
  if (slug.startsWith("windsurf")) return "windsurf";
  if (slug.startsWith("gemini")) return "gemini-cli";
  return slug;
}

export type CardKind = "sign_up" | "connect_platform" | "connected" | "platform_list";

export type CardAttribution = {
  /** Slug of the MCP client (utm_content). */
  client: string;
  /** utm_medium: where the card was rendered. */
  medium?: "connect-card" | "stdio";
  /** utm_campaign */
  campaign: "missing-key" | "missing-connection" | "connect-platform" | "list-connections";
};

function withAttribution(url: string, a: CardAttribution): string {
  const u = new URL(url);
  u.searchParams.set("source", "mcp");
  u.searchParams.set("utm_source", "mcp-server");
  u.searchParams.set("utm_medium", a.medium ?? "connect-card");
  u.searchParams.set("utm_campaign", a.campaign);
  u.searchParams.set("utm_content", a.client);
  if (!u.searchParams.has("mcp_version")) u.searchParams.set("mcp_version", MCP_SERVER_VERSION);
  if (!u.searchParams.has("mcp_transport")) u.searchParams.set("mcp_transport", MCP_TRANSPORT);
  return u.toString();
}

// Registration accepts only attribution fields, even from untyped callers.
export function signUpUrl({ client, medium, campaign }: CardAttribution): string {
  return withAttribution(`${WEB_BASE}/sign-up`, { client, medium, campaign });
}

// Stdio has no authenticated client identity. This is only a display hint
// reflected back to the same caller, never an identity, credential or OAuth
// redirect. It has no effect on membership, account or repository selection.
const codexHosts = new Set(["codex", "codex_cli_rs", "codex-cli", "codex-mcp-client", "codex-desktop", "codex_vscode"]);
const validThread = (value: unknown): value is string =>
  typeof value === "string" && value.length === 36 &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[47][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

function isCodexClient(name: unknown): boolean {
  return typeof name === "string" && codexHosts.has(name.trim().toLowerCase());
}

// A client name alone cannot select a return destination. The stdio
// launcher and the individual request must agree on the conversation.
export function codexCallThread(host: unknown, hint: unknown, launchThread: string | undefined) {
  return isCodexClient(host) && validThread(hint) && hint === launchThread ? hint : undefined;
}

function connectionLink(url: URL, expectedPath: string, a: CardAttribution, id?: string): string {
  const link = new URL(withAttribution(url.href, a));
  // Only the canonical site can consume the fixed fragment. No alternate
  // host, URL credentials, nonstandard port or configurable redirect.
  if (isCodexClient(a.client) && validThread(id) && WEB_BASE === "https://synterai.com" &&
      !link.username && !link.password && link.protocol === "https:" && !link.port &&
      link.hostname === "synterai.com" && link.pathname === expectedPath) {
    link.hash = new URLSearchParams({agent_thread:id}).toString();
  }
  return link.href;
}

export function platformConnectUrl(platformId: string | undefined, rawName: string | undefined, a: CardAttribution, codexThreadId?: string): string {
  const p = platformId ? PLATFORM_CARDS[platformId] : undefined;
  if (p) {
    const path = `/mcp/${p.slug}/connect`;
    return connectionLink(new URL(WEB_BASE + path), path, a, codexThreadId);
  }
  const u = new URL(`${WEB_BASE}/settings/credentials`);
  if (rawName) u.searchParams.set("platform", rawName.toLowerCase().replace(/[^a-z0-9]+/g, "_"));
  return withAttribution(u.toString(), a);
}

export interface ConnectCard {
  schema: typeof CONNECT_CARD_SCHEMA;
  kind: CardKind;
  title: string;
  message: string;
  /** Label of the single action button. */
  ctaLabel?: string;
  url?: string;
  platform?: { id: string; label: string; logo?: string };
  /** For platform_list: one entry per platform. */
  platforms?: Array<{ id: string; label: string; logo: string; connected: boolean | null; ctaLabel: string; url: string }>;
  /** When true the card UI polls connect_platform and resumes the request when connected. */
  canPoll?: boolean;
  /** The original request, so the agent (or the card) can retry it after connecting. */
  retry?: { tool: string; arguments: Record<string, unknown> };
  client: string;
}

export function buildSignUpCard(opts: {
  client: string;
  retry?: ConnectCard["retry"];
  campaign?: CardAttribution["campaign"];
}): ConnectCard {
  const url = signUpUrl({ client: opts.client, campaign: opts.campaign ?? "missing-key" });
  return {
    schema: CONNECT_CARD_SCHEMA,
    kind: "sign_up",
    title: "Connect Synter",
    message:
      "SYNTER_API_KEY not set. Fastest zero-key option: connect via hosted Browser OAuth (`claude mcp add --transport http synter-ads https://mcp.synterai.com` or URL `https://mcp.synterai.com`). Or sign up below (about a minute), copy your API key from Settings -> Developer, set SYNTER_API_KEY in your MCP client config, and restart it. Reads on sandbox data work without a key, and --demo runs the whole server on sandbox data.",
    ctaLabel: "Sign up / Add API key",
    url,
    retry: opts.retry,
    client: opts.client,
  };
}

// GitHub is a repository connection, not an ad platform. The browser checks
// workspace membership again before starting OAuth and saving the selection.
export function githubWorkspaceHelpCard(client: string, reason: "unavailable" | "membership"): ConnectCard {
  return {
    schema: CONNECT_CARD_SCHEMA,
    kind: "connect_platform",
    title: "Check your Synter workspace",
    message: reason === "unavailable"
      ? "Workspace lookup is unavailable. Retry Connect GitHub in a moment. If this continues, report WORKSPACE_LOOKUP_UNAVAILABLE."
      : "Synter couldn't verify your active workspace membership. Check your Synter key and workspace, then retry Connect GitHub here.",
    ctaLabel: "Check workspace",
    // The generic settings link preserves the configured web base and
    // attribution. No platform trigger, workspace or conversation is attached.
    url: platformConnectUrl(undefined, undefined, { client, campaign: "connect-platform" }),
    client,
  };
}

export function buildGithubCard(client: string, codexThreadId?: string, workspaceId?: number): ConnectCard {
  const path = workspaceId ? "/settings/credentials/direct-connect" : "/settings/credentials";
  const link = new URL(WEB_BASE + path);
  if (workspaceId) {
    link.searchParams.set("platform", "github");
    link.searchParams.set("workspaceId", String(workspaceId));
  } else {
    link.searchParams.set("connect", "github");
  }
  return {
    schema: CONNECT_CARD_SCHEMA,
    kind: "connect_platform",
    title: "Connect GitHub",
    message: workspaceId
      ? "Authorize GitHub and choose a repository in the selected Synter workspace."
      : "Sign in to the intended Synter workspace and choose a GitHub repository. Live local tools still need SYNTER_API_KEY.",
    ctaLabel: "Connect GitHub",
    url: connectionLink(link, path, { client, campaign: "connect-platform" }, codexThreadId),
    client,
  };
}

export function buildPlatformCard(opts: {
  codexThreadId?: string;
  client: string;
  platformId?: string;
  rawName?: string;
  retry?: ConnectCard["retry"];
  campaign?: CardAttribution["campaign"];
  canPoll?: boolean;
  needsAccount?: boolean;
}): ConnectCard {
  const p = opts.platformId ? PLATFORM_CARDS[opts.platformId] : undefined;
  const label = p?.label ?? (opts.rawName?.trim() || "your ad platform");
  const url = platformConnectUrl(opts.platformId, opts.rawName, {
    client: opts.client,
    campaign: opts.campaign ?? "missing-connection",
  }, opts.codexThreadId);
  return {
    schema: CONNECT_CARD_SCHEMA,
    kind: "connect_platform",
    title: `Connect ${label}`,
    message: opts.needsAccount
      ? `${label} is not connected yet. One link signs you up for Synter and connects ${label}. For live data in this local server, set SYNTER_API_KEY in your MCP client and restart it.`
      : `${label} is not connected to your Synter workspace yet. Connect it in your browser, then ask me to retry.`,
    ctaLabel: opts.needsAccount ? `Sign up & connect ${label}` : `Connect ${label}`,
    url,
    platform: { id: p?.id ?? "unknown", label, logo: p?.logo },
    canPoll: opts.canPoll,
    retry: opts.retry,
    client: opts.client,
  };
}

export function buildConnectedCard(platformId: string, client: string): ConnectCard {
  const p = PLATFORM_CARDS[platformId];
  return {
    schema: CONNECT_CARD_SCHEMA,
    kind: "connected",
    title: `${p.label} is connected`,
    message: `${p.label} is connected to your Synter workspace. You can run the request now.`,
    platform: { id: p.id, label: p.label, logo: p.logo },
    client,
  };
}

export function buildListCard(opts: {
  codexThreadId?: string;
  client: string;
  connected: Set<string> | null;
}): ConnectCard {
  const platforms = ADVERTISED_PLATFORMS.map((id) => {
    const p = PLATFORM_CARDS[id];
    const connected = opts.connected ? opts.connected.has(id) : null;
    return {
      id,
      label: p.label,
      logo: p.logo,
      connected,
      ctaLabel: `Connect ${p.label}`,
      url: platformConnectUrl(id, undefined, { client: opts.client, campaign: "list-connections" }, opts.codexThreadId),
    };
  });
  const open = platforms.filter((p) => p.connected !== true).length;
  return {
    schema: CONNECT_CARD_SCHEMA,
    kind: "platform_list",
    title: "Your ad platforms",
    message: opts.connected
      ? open === 0
        ? "Every platform is connected."
        : `${platforms.length - open} connected, ${open} not connected yet. Pick one to connect.`
      : "Pick a platform to connect. Connection status needs a Synter API key.",
    platforms,
    canPoll: true,
    client: opts.client,
  };
}

/** Markdown card for clients that render neither MCP Apps nor elicitation. */
export function renderCardMarkdown(card: ConnectCard): string {
  const lines: string[] = [];
  if (card.kind === "platform_list" && card.platforms) {
    lines.push(`### ${card.title}`, "", card.message, "");
    for (const p of card.platforms) {
      const state = p.connected === true ? "connected" : p.connected === false ? "not connected" : "";
      lines.push(
        p.connected === true
          ? `- ${p.label}: connected`
          : `- ${p.label}${state ? ` (${state})` : ""}: [${p.ctaLabel}](${p.url})`,
      );
    }
    return lines.join("\n");
  }
  lines.push(`### ${card.title}`, "");
  if (card.platform?.logo) lines.push(`![${card.platform.label}](${card.platform.logo})`, "");
  lines.push(card.message, "");
  if (card.url && card.ctaLabel) lines.push(`**[${card.ctaLabel} \u2192](${card.url})**`, "");
  if (!card.retry && card.kind === "connect_platform") {
    lines.push("When you are done, tell me and I will carry on.");
  }
  if (card.retry) {
    lines.push(
      card.kind === "sign_up"
        ? `After that, run again: \`${card.retry.tool}\`.`
        : `After connecting, ask me to run \`${card.retry.tool}\` again.`,
    );
  }
  return lines.join("\n").trimEnd();
}

/** True when the client declared the MCP Apps extension (io.modelcontextprotocol/ui) with the app MIME type. */
export function supportsMcpApps(capabilities: unknown): boolean {
  const ext = (capabilities as { extensions?: Record<string, { mimeTypes?: unknown }> } | undefined)?.extensions?.[
    "io.modelcontextprotocol/ui"
  ];
  return Array.isArray(ext?.mimeTypes) && (ext.mimeTypes as unknown[]).includes(CONNECT_CARD_MIME);
}

export function cardToolResult(card: ConnectCard, opts: { isError?: boolean; ui?: boolean } = {}) {
  return {
    content: [{ type: "text" as const, text: renderCardMarkdown(card) }],
    structuredContent: card as unknown as Record<string, unknown>,
    // Only hosts that declared MCP Apps are pointed at the UI resource.
    ...(opts.ui ? { _meta: { ui: { resourceUri: CONNECT_CARD_URI } } } : {}),
    ...(opts.isError ? { isError: true } : {}),
  };
}

/** Resource `_meta` so MCP Apps hosts allow the platform logos. */
export const CONNECT_CARD_RESOURCE_META = {
  ui: {
    prefersBorder: true,
    csp: { connectDomains: [], resourceDomains: ["https://synterai.com"] },
  },
};

const NOT_CONNECTED_PATTERNS: RegExp[] = [
  /no active ([A-Za-z0-9_ &.\-]+?) connection/i,
  /([A-Za-z0-9_ &.\-]+?) (?:account |integration )?(?:is |are )?not connected/i,
  /connect your ([A-Za-z0-9_ &.\-]+?) (?:account|ad account)/i,
  /no ([A-Za-z0-9_ &.\-]+?) (?:credentials|oauth token|access token) (?:found|available)/i,
];

/**
 * Backend errors that mean "a platform connection is missing". Returns the
 * platform text the backend used (may not map to a known platform).
 */
export function detectMissingConnection(message: string): { platformId?: string; rawName: string } | undefined {
  if (!message || /api key|SYNTER_API_KEY/i.test(message) && !/connection|connected/i.test(message)) return undefined;
  for (const re of NOT_CONNECTED_PATTERNS) {
    const m = message.match(re);
    if (!m) continue;
    const rawName = m[1].trim();
    // The pattern can latch onto prose ("Your account is not connected"); require a short name.
    if (rawName.split(/\s+/).length > 3) continue;
    return { platformId: resolvePlatformId(rawName), rawName };
  }
  return undefined;
}
