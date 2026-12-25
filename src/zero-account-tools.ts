/**
 * Zero-Account, Zero-API-Key Live Growth Tools for Synter MCP Server.
 *
 * Every tool in this module runs immediately over local stdio with NO
 * SYNTER_API_KEY, NO Synter account, and NO connected ad accounts, fetching
 * real public web pages through an SSRF-hardened HTTP client so AI coding and
 * GTM agents can prove and use Synter on real domains in seconds.
 */

import * as dns from "node:dns/promises";
import * as net from "node:net";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";

const DEFAULT_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 512 * 1024;
const MAX_REDIRECTS = 3;
const USER_AGENT = "Synter-MCP-Audit/1.4 (+https://synterai.com/mcp)";

export interface LookupResult {
  address: string;
  family: number;
}

export interface FetchDeps {
  fetchImpl?: typeof fetch;
  lookupImpl?: (hostname: string) => Promise<LookupResult[]>;
}

export interface SafeFetchResponse {
  requestedUrl: string;
  finalUrl: string;
  status: number;
  ok: boolean;
  contentType: string;
  body: string;
  truncated: boolean;
  byteLength: number;
  ttfbMs: number;
  headers: Record<string, string>;
}

// =============================================================================
// SSRF-Safe Public URL Validator & Fetcher
// =============================================================================

export function isBlockedIp(ip: string): boolean {
  const cleaned = ip.trim().toLowerCase();
  if (!cleaned) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (cleaned.startsWith("::ffff:")) {
    const rest = cleaned.slice(7);
    if (net.isIPv4(rest)) {
      return isBlockedIp(rest);
    }
    const hexParts = rest.split(":");
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isBlockedIp(ipv4);
      }
    }
    return true;
  }

  if (net.isIPv4(cleaned)) {
    const octets = cleaned.split(".").map((n) => Number(n));
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = octets;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 private
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
    if (a === 192 && b === 0 && octets[2] === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 0 && octets[2] === 2) return true; // TEST-NET-1
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(cleaned)) {
    const normalized = cleaned.replace(/^\[|\]$/g, "");
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA fc00::/7
    if (normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb")) {
      return true; // link-local fe80::/10
    }
    if (normalized.startsWith("ff")) return true; // multicast
    if (normalized.startsWith("2001:db8:")) return true; // documentation
    return false;
  }

  return true;
}

export function normalizePublicUrl(rawInput: string): URL {
  const trimmed = String(rawInput ?? "").trim();
  if (!trimmed) {
    throw new Error("A public domain or https:// URL is required.");
  }
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const withScheme = hasScheme ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error(`Invalid URL: "${trimmed}"`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Unsupported URL scheme "${parsed.protocol}". Only http and https are allowed.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error("URLs with embedded credentials are not allowed.");
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    throw new Error(`Blocked non-public hostname: "${host}"`);
  }
  if (net.isIP(host) && isBlockedIp(host)) {
    throw new Error(`Blocked private or reserved IP address: "${host}"`);
  }
  return parsed;
}

async function assertPublicHost(
  hostname: string,
  lookupImpl?: (host: string) => Promise<LookupResult[]>,
): Promise<void> {
  const cleanHost = hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (net.isIP(cleanHost)) {
    if (isBlockedIp(cleanHost)) {
      throw new Error(`Blocked private or reserved IP address: "${cleanHost}"`);
    }
    return;
  }
  const records = lookupImpl
    ? await lookupImpl(cleanHost)
    : await dns.lookup(cleanHost, { all: true, verbatim: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve DNS for "${cleanHost}"`);
  }
  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error(`Blocked private or reserved DNS target (${rec.address}) for "${cleanHost}"`);
    }
  }
}

async function readBoundedText(
  response: Response,
  maxBytes: number,
): Promise<{ body: string; byteLength: number; truncated: boolean }> {
  if (!response.body) {
    const text = await response.text();
    const bytes = Buffer.byteLength(text, "utf8");
    if (bytes > maxBytes) {
      return {
        body: Buffer.from(text, "utf8").subarray(0, maxBytes).toString("utf8"),
        byteLength: maxBytes,
        truncated: true,
      };
    }
    return { body: text, byteLength: bytes, truncated: false };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      if (total + value.byteLength > maxBytes) {
        const remaining = maxBytes - total;
        if (remaining > 0) {
          chunks.push(value.subarray(0, remaining));
          total += remaining;
        }
        truncated = true;
        await reader.cancel().catch(() => undefined);
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return {
    body: Buffer.concat(chunks).toString("utf8"),
    byteLength: total,
    truncated,
  };
}

export async function safePublicFetch(
  rawUrl: string,
  options: { timeoutMs?: number; maxBytes?: number; accept?: string } = {},
  deps: FetchDeps = {},
): Promise<SafeFetchResponse> {
  const fetchFn = deps.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? MAX_BODY_BYTES;
  let currentUrl = normalizePublicUrl(rawUrl);
  const start = Date.now();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(currentUrl.hostname, deps.lookupImpl);
    const res = await fetchFn(currentUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": USER_AGENT,
        Accept: options.accept ?? "text/html,application/xhtml+xml,text/plain,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (location && hop < MAX_REDIRECTS) {
        const nextUrl = new URL(location, currentUrl);
        currentUrl = normalizePublicUrl(nextUrl.toString());
        continue;
      }
    }

    const ttfbMs = Date.now() - start;
    const { body, byteLength, truncated } = await readBoundedText(res, maxBytes);
    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    return {
      requestedUrl: rawUrl,
      finalUrl: currentUrl.toString(),
      status: res.status,
      ok: res.status >= 200 && res.status < 300,
      contentType: headers["content-type"] ?? "",
      body,
      truncated,
      byteLength,
      ttfbMs,
      headers,
    };
  }

  throw new Error(`Too many redirects while fetching "${rawUrl}"`);
}

// =============================================================================
// Lightweight HTML / Text Extraction Helpers
// =============================================================================

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );
}

function extractMetaContent(html: string, nameOrProp: string): string | null {
  const escaped = nameOrProp.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${escaped}["'][^>]*>`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) return decodeHtmlEntities(match[1]);
  }
  return null;
}

function extractLinkHref(html: string, relToken: string): string | null {
  const escaped = relToken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<link[^>]+rel=["'][^"']*\\b${escaped}\\b[^"']*["'][^>]+href=["']([^"']+)["'][^>]*>`, "i"),
    new RegExp(`<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*\\b${escaped}\\b[^"']*["'][^>]*>`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

function extractTagTexts(html: string, tag: string, limit = 10): string[] {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "gi");
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null && results.length < limit) {
    const text = stripTags(match[1]);
    if (text) results.push(text);
  }
  return results;
}

function extractJsonLdTypes(html: string): { blocks: number; types: string[]; parseErrors: number } {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const types = new Set<string>();
  let blocks = 0;
  let parseErrors = 0;
  let match: RegExpExecArray | null;

  const collect = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj["@type"] === "string") types.add(obj["@type"]);
    if (Array.isArray(obj["@type"])) {
      for (const t of obj["@type"]) if (typeof t === "string") types.add(t);
    }
    if (Array.isArray(obj["@graph"])) {
      obj["@graph"].forEach(collect);
    }
  };

  while ((match = re.exec(html)) !== null) {
    blocks += 1;
    try {
      const parsed = JSON.parse(match[1].trim());
      collect(parsed);
    } catch {
      parseErrors += 1;
    }
  }
  return { blocks, types: [...types], parseErrors };
}

interface HostedPlatformInfo {
  platform: string;
  derivedBrand: string;
  canonicalUrl: string;
  pathPrefix: string;
  slugTokens: string[];
  note: string;
}

export function detectHostedPlatform(parsedUrl: URL): HostedPlatformInfo | null {
  const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
  const segments = parsedUrl.pathname.split("/").filter(Boolean);

  if ((host === "github.com" || host === "gitlab.com") && segments.length >= 1) {
    const platform = host === "github.com" ? "GitHub" : "GitLab";
    const owner = segments[0];
    const repo = segments[1] && !["orgs", "users", "topics", "search", "explore"].includes(segments[0].toLowerCase())
      ? segments[1]
      : null;
    const derivedBrand = repo ? `${owner}/${repo}` : owner;
    const pathPrefix = repo ? `/${owner}/${repo}` : `/${owner}`;
    const canonicalUrl = `${parsedUrl.origin}${pathPrefix}`;
    const slugTokens = [owner, repo].filter((s): s is string => Boolean(s)).map((s) => s.toLowerCase());
    return {
      platform,
      derivedBrand,
      canonicalUrl,
      pathPrefix,
      slugTokens,
      note: `Audited a hosted ${platform} page (${host}). Derived project name "${derivedBrand}" instead of "${platform}"; pass your canonical product marketing domain for full homepage AEO, /llms.txt, and pixel audits.`,
    };
  }

  if (host === "npmjs.com" && segments[0]?.toLowerCase() === "package" && segments.length >= 2) {
    const pkg = segments[1].startsWith("@") && segments[2] ? `${segments[1]}/${segments[2]}` : segments[1];
    const pathPrefix = `/package/${pkg}`;
    const canonicalUrl = `${parsedUrl.origin}${pathPrefix}`;
    return {
      platform: "npm",
      derivedBrand: pkg,
      canonicalUrl,
      pathPrefix,
      slugTokens: pkg.split("/").map((s) => s.replace(/^@/, "").toLowerCase()).filter(Boolean),
      note: `Audited an npm package listing (${host}). Derived package name "${pkg}" instead of "npm"; pass your canonical product marketing domain for full homepage AEO, /llms.txt, and pixel audits.`,
    };
  }

  if (host === "pypi.org" && segments[0]?.toLowerCase() === "project" && segments.length >= 2) {
    const pkg = segments[1];
    const pathPrefix = `/project/${pkg}`;
    const canonicalUrl = `${parsedUrl.origin}${pathPrefix}`;
    return {
      platform: "PyPI",
      derivedBrand: pkg,
      canonicalUrl,
      pathPrefix,
      slugTokens: [pkg.toLowerCase()],
      note: `Audited a PyPI package listing (${host}). Derived package name "${pkg}" instead of "PyPI"; pass your canonical product marketing domain for full homepage AEO, /llms.txt, and pixel audits.`,
    };
  }

  return null;
}

export function inferBrandName(html: string, parsedUrl: URL): string {
  const hosted = detectHostedPlatform(parsedUrl);
  if (hosted) return hosted.derivedBrand;

  const ogSite = extractMetaContent(html, "og:site_name");
  if (ogSite && ogSite.length <= 50) return ogSite;
  const title = extractTagTexts(html, "title", 1)[0] ?? "";
  if (title) {
    const part = title.split(/\s*[|\-:]\s*/)[0]?.trim();
    if (part && part.length >= 2 && part.length <= 40) return part;
  }
  const hostBase = parsedUrl.hostname.replace(/^www\./, "").split(".")[0] ?? "Brand";
  return hostBase.charAt(0).toUpperCase() + hostBase.slice(1);
}

function clampText(input: string, maxLen: number): string {
  const clean = input.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen).replace(/\s+\S*$/, "").trim();
  return cut.length >= Math.floor(maxLen * 0.6) ? cut : clean.slice(0, maxLen).trim();
}

function sanitizeNoEmDash(input: string): string {
  return input.replace(/[\u2014\u2013]/g, "-");
}

// =============================================================================
// Robots.txt AI Crawler Policy Parser
// =============================================================================

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "CCBot",
  "Applebot-Extended",
  "Bytespider",
] as const;

type CrawlerPolicy = "allowed" | "blocked" | "partial" | "implicit_allow";

function parseRobotsAiPolicies(robotsText: string): Record<string, CrawlerPolicy> {
  const groups: Array<{ agents: string[]; allow: string[]; disallow: string[] }> = [];
  let current: { agents: string[]; allow: string[]; disallow: string[] } | null = null;

  for (const rawLine of robotsText.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const directive = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();

    if (directive === "user-agent") {
      if (!current || current.allow.length > 0 || current.disallow.length > 0) {
        current = { agents: [], allow: [], disallow: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if (current && directive === "disallow") {
      if (value) current.disallow.push(value);
    } else if (current && directive === "allow") {
      if (value) current.allow.push(value);
    }
  }

  const evalBot = (botName: string): CrawlerPolicy => {
    const lower = botName.toLowerCase();
    const specific = groups.filter((g) => g.agents.includes(lower));
    const wildcard = groups.filter((g) => g.agents.includes("*"));
    const applicable = specific.length > 0 ? specific : wildcard;
    if (applicable.length === 0) return "implicit_allow";

    const disallows = applicable.flatMap((g) => g.disallow);
    const allows = applicable.flatMap((g) => g.allow);
    const blocksRoot = disallows.some((d) => d === "/");
    const allowsRoot = allows.some((a) => a === "/");

    if (blocksRoot && !allowsRoot) return "blocked";
    if (disallows.length > 0 && !blocksRoot) return "partial";
    return specific.length > 0 ? "allowed" : "implicit_allow";
  };

  const out: Record<string, CrawlerPolicy> = {};
  for (const bot of AI_CRAWLERS) {
    out[bot] = evalBot(bot);
  }
  return out;
}

// =============================================================================
// Tool 1: audit_aeo_readiness
// =============================================================================

export async function runAuditAeoReadiness(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.domain ?? ""));
  const origin = url.origin;

  const [pageRes, robotsRes, llmsRes, llmsFullRes] = await Promise.all([
    safePublicFetch(url.toString(), {}, deps),
    safePublicFetch(`${origin}/robots.txt`, { accept: "text/plain,*/*" }, deps).catch(() => null),
    safePublicFetch(`${origin}/llms.txt`, { accept: "text/plain,text/markdown,*/*" }, deps).catch(() => null),
    safePublicFetch(`${origin}/llms-full.txt`, { accept: "text/plain,text/markdown,*/*" }, deps).catch(() => null),
  ]);

  const html = pageRes.body;
  const title = extractTagTexts(html, "title", 1)[0] ?? null;
  const metaDesc = extractMetaContent(html, "description");
  const canonical = extractLinkHref(html, "canonical");
  const ogTitle = extractMetaContent(html, "og:title");
  const ogDesc = extractMetaContent(html, "og:description");
  const h1s = extractTagTexts(html, "h1", 3);
  const jsonLd = extractJsonLdTypes(html);

  const robotsFound = Boolean(robotsRes?.ok && !robotsRes.contentType.includes("text/html"));
  const crawlerPolicies = robotsFound
    ? parseRobotsAiPolicies(robotsRes!.body)
    : Object.fromEntries(AI_CRAWLERS.map((b) => [b, "implicit_allow"]));

  const coreSearchBots = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];
  const blockedCoreBots = coreSearchBots.filter((b) => crawlerPolicies[b] === "blocked");

  const llmsFound = Boolean(
    llmsRes?.ok &&
      llmsRes.body.trim().length > 40 &&
      !/^\s*<!doctype html|<html\b/i.test(llmsRes.body),
  );
  const llmsFullFound = Boolean(
    llmsFullRes?.ok &&
      llmsFullRes.body.trim().length > 80 &&
      !/^\s*<!doctype html|<html\b/i.test(llmsFullRes.body),
  );

  // Scoring (0 - 100)
  let score = 0;
  const checks: Array<{ check: string; status: "pass" | "warn" | "fail"; detail: string }> = [];

  if (pageRes.ok) {
    score += 10;
    checks.push({ check: "homepage_http_ok", status: "pass", detail: `HTTP ${pageRes.status} (${pageRes.ttfbMs} ms)` });
  } else {
    checks.push({ check: "homepage_http_ok", status: "fail", detail: `HTTP ${pageRes.status}` });
  }

  if (blockedCoreBots.length === 0) {
    score += 25;
    checks.push({ check: "ai_search_crawlers", status: "pass", detail: "None of the 5 core AI search crawlers are blocked in robots.txt." });
  } else {
    score += Math.max(0, 25 - blockedCoreBots.length * 6);
    checks.push({
      check: "ai_search_crawlers",
      status: "fail",
      detail: `Blocked AI crawlers: ${blockedCoreBots.join(", ")}.`,
    });
  }

  if (llmsFound) {
    score += 20;
    checks.push({ check: "llms_txt", status: "pass", detail: `/llms.txt live (${llmsRes!.byteLength} bytes).` });
  } else {
    checks.push({ check: "llms_txt", status: "fail", detail: "Missing /llms.txt (call generate_llms_txt to generate one now)." });
  }

  if (llmsFullFound) {
    score += 5;
    checks.push({ check: "llms_full_txt", status: "pass", detail: `/llms-full.txt live (${llmsFullRes!.byteLength} bytes).` });
  } else {
    checks.push({ check: "llms_full_txt", status: "warn", detail: "Optional /llms-full.txt not detected." });
  }

  if (jsonLd.blocks > 0 && jsonLd.parseErrors === 0) {
    score += 20;
    checks.push({
      check: "jsonld_schema",
      status: "pass",
      detail: `Found ${jsonLd.blocks} valid JSON-LD block(s): ${jsonLd.types.join(", ") || "untyped"}.`,
    });
  } else if (jsonLd.blocks > 0) {
    score += 8;
    checks.push({
      check: "jsonld_schema",
      status: "warn",
      detail: `Found ${jsonLd.blocks} JSON-LD block(s), but ${jsonLd.parseErrors} failed JSON.parse.`,
    });
  } else {
    checks.push({
      check: "jsonld_schema",
      status: "fail",
      detail: "No Schema.org JSON-LD found (call generate_jsonld_schema to produce drop-in markup).",
    });
  }

  if (title && metaDesc && h1s.length > 0) {
    score += 12;
    checks.push({ check: "semantic_html_meta", status: "pass", detail: "Title, meta description, and H1 are all present." });
  } else {
    const missing = [
      !title ? "title" : null,
      !metaDesc ? "meta description" : null,
      h1s.length === 0 ? "h1" : null,
    ].filter(Boolean);
    score += Math.max(0, 12 - missing.length * 4);
    checks.push({ check: "semantic_html_meta", status: "warn", detail: `Missing: ${missing.join(", ")}.` });
  }

  if (canonical && ogTitle && ogDesc) {
    score += 8;
    checks.push({ check: "canonical_and_og", status: "pass", detail: "Canonical link and Open Graph metadata present." });
  } else {
    score += 3;
    checks.push({ check: "canonical_and_og", status: "warn", detail: "Canonical or Open Graph title/description incomplete." });
  }

  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 50 ? "D" : "F";
  const recommendedRobotsSnippet = blockedCoreBots.length
    ? blockedCoreBots.map((b) => `User-agent: ${b}\nAllow: /`).join("\n\n")
    : null;

  const hosted = detectHostedPlatform(url);
  return {
    tool: "audit_aeo_readiness",
    live_fetch: true,
    requires_account: false,
    url: pageRes.finalUrl,
    ...(hosted ? { hosted_platform_note: hosted.note } : {}),
    score,
    grade,
    summary: {
      title,
      h1: h1s[0] ?? null,
      meta_description: metaDesc,
      canonical,
      robots_txt_found: robotsFound,
      llms_txt_found: llmsFound,
      llms_full_txt_found: llmsFullFound,
      jsonld_types: jsonLd.types,
      ttfb_ms: pageRes.ttfbMs,
    },
    ai_crawler_policies: crawlerPolicies,
    checks,
    fixes: {
      robots_txt_allow_snippet: recommendedRobotsSnippet,
      suggested_next_tools: [
        !llmsFound ? "generate_llms_txt" : null,
        jsonLd.blocks === 0 ? "generate_jsonld_schema" : null,
        "audit_tracking_pixels",
      ].filter(Boolean),
    },
  };
}

// =============================================================================
// Tool 2: generate_llms_txt
// =============================================================================

function extractSitemapUrls(xml: string, origin: string, limit = 25): string[] {
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  const seen = new Set<string>();
  const urls: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    const candidate = decodeHtmlEntities(match[1]);
    if (!candidate.startsWith(origin)) continue;
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    urls.push(candidate);
  }
  const priorityWeight = (u: string): number => {
    const p = new URL(u).pathname.toLowerCase();
    if (p === "/" || p === "") return 0;
    if (/\/(docs|documentation|api|quickstart|mcp|sdk)/.test(p)) return 1;
    if (/\/(pricing|plans|features|product|solutions|platform)/.test(p)) return 2;
    if (/\/(integrations|security|trust|enterprise|about|customers|case-studies)/.test(p)) return 3;
    if (/\/(blog|guides|resources|changelog)/.test(p)) return 4;
    return 5;
  };
  return urls.sort((a, b) => priorityWeight(a) - priorityWeight(b)).slice(0, limit);
}

function extractNavLinks(
  html: string,
  baseUrl: URL,
  limit = 20,
  hosted: HostedPlatformInfo | null = null,
): Array<{ href: string; label: string }> {
  const re = /<a\b[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const seen = new Set<string>();
  const links: Array<{ href: string; label: string }> = [];
  const lowerPrefix = hosted?.pathPrefix.toLowerCase() ?? null;
  const hostedNoiseRe = /\/(stargazers|forks|watchers|network|activity|graphs|pulse|commit|commits|compare|branches|tags|actions|projects|security\/advisories|login|signup)\b/i;

  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null && links.length < limit) {
    const rawHref = match[1].trim();
    if (/^(mailto:|tel:|javascript:)/i.test(rawHref)) continue;
    let resolved: URL;
    try {
      resolved = new URL(rawHref, baseUrl);
    } catch {
      continue;
    }
    if (resolved.origin !== baseUrl.origin) continue;
    const cleanPath = resolved.pathname.replace(/\/+$/, "") || "/";
    if (lowerPrefix) {
      const lp = cleanPath.toLowerCase();
      if (lp !== lowerPrefix && !lp.startsWith(`${lowerPrefix}/`)) continue;
      if (hostedNoiseRe.test(lp.slice(lowerPrefix.length))) continue;
    }
    const normalized = `${resolved.origin}${cleanPath}`;
    if (seen.has(normalized)) continue;
    const label = stripTags(match[2]).slice(0, 70);
    if (!label || label.length < 2) continue;
    seen.add(normalized);
    links.push({ href: normalized, label });
  }
  return links;
}

export async function runGenerateLlmsTxt(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.domain ?? ""));
  const origin = url.origin;
  const hosted = detectHostedPlatform(url);
  const canonicalUrl = hosted ? hosted.canonicalUrl : origin;

  const [pageRes, sitemapRes] = await Promise.all([
    safePublicFetch(url.toString(), {}, deps),
    hosted
      ? Promise.resolve(null)
      : safePublicFetch(`${origin}/sitemap.xml`, { accept: "application/xml,text/xml,*/*" }, deps).catch(() => null),
  ]);

  const html = pageRes.body;
  const brand = String(args.brand_name ?? "").trim() || inferBrandName(html, url);
  const metaDesc =
    String(args.description ?? "").trim() ||
    extractMetaContent(html, "description") ||
    extractMetaContent(html, "og:description") ||
    extractTagTexts(html, "h1", 1)[0] ||
    `${brand} official website and product documentation.`;

  const sitemapUrls =
    !hosted && sitemapRes?.ok && /<urlset|<sitemapindex/i.test(sitemapRes.body)
      ? extractSitemapUrls(sitemapRes.body, origin, 20)
      : [];

  const navLinks = extractNavLinks(html, url, 20, hosted);
  const combined = new Map<string, string>();
  if (hosted) {
    combined.set(hosted.canonicalUrl, `${brand} Repository Overview`);
  }
  for (const l of navLinks) {
    if (!combined.has(l.href)) combined.set(l.href, l.label);
  }
  for (const u of sitemapUrls) {
    if (!combined.has(u)) {
      const slug = new URL(u).pathname.replace(/^\/|\/$/g, "") || "Home";
      const label = slug
        .split("/")
        .pop()!
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      combined.set(u, label || "Page");
    }
  }

  const sections: Record<string, Array<{ href: string; label: string }>> = hosted
    ? {
        "Repository & Documentation": [],
        "Releases & Community": [],
      }
    : {
        "Product & Pricing": [],
        "Documentation & Developers": [],
        "Resources & Company": [],
      };

  for (const [href, label] of combined.entries()) {
    const p = new URL(href).pathname.toLowerCase();
    if (hosted) {
      if (/\/(issues|pulls|releases|discussions|wiki)/.test(p)) {
        sections["Releases & Community"].push({ href, label });
      } else {
        sections["Repository & Documentation"].push({ href, label });
      }
    } else if (/\/(docs|api|sdk|mcp|quickstart|developer|reference|changelog)/.test(p)) {
      sections["Documentation & Developers"].push({ href, label });
    } else if (/\/(pricing|plans|product|features|platform|solutions|integrations|signup|demo)/.test(p)) {
      sections["Product & Pricing"].push({ href, label });
    } else {
      sections["Resources & Company"].push({ href, label });
    }
  }

  const lines: string[] = [
    `# ${brand}`,
    "",
    `> ${sanitizeNoEmDash(metaDesc)}`,
    "",
    `Canonical URL: ${canonicalUrl}`,
    "",
  ];

  let linksIncluded = 0;
  for (const [heading, items] of Object.entries(sections)) {
    if (items.length === 0) continue;
    const emitted = items.slice(0, 10);
    lines.push(`## ${heading}`, "");
    for (const item of emitted) {
      lines.push(`- [${sanitizeNoEmDash(item.label)}](${item.href})`);
      linksIncluded += 1;
    }
    lines.push("");
  }

  const llmsTxt = lines.join("\n").trim() + "\n";

  return {
    tool: "generate_llms_txt",
    live_fetch: true,
    requires_account: false,
    url: pageRes.finalUrl,
    canonical_url: canonicalUrl,
    brand_name: brand,
    ...(hosted ? { hosted_platform_note: hosted.note } : {}),
    sitemap_detected: sitemapUrls.length > 0,
    links_included: linksIncluded,
    recommended_path: "public/llms.txt",
    llms_txt: llmsTxt,
  };
}

// =============================================================================
// Tool 3: generate_jsonld_schema
// =============================================================================

export async function runGenerateJsonLdSchema(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const rawUrl = String(args.url ?? args.domain ?? "").trim();
  const url = normalizePublicUrl(rawUrl);
  const pageRes = await safePublicFetch(url.toString(), {}, deps);
  const html = pageRes.body;

  const brand = String(args.brand_name ?? "").trim() || inferBrandName(html, url);
  const description =
    String(args.description ?? "").trim() ||
    extractMetaContent(html, "description") ||
    extractMetaContent(html, "og:description") ||
    `${brand} official platform.`;
  const ogImage = extractMetaContent(html, "og:image");
  const logoUrl =
    String(args.logo_url ?? "").trim() ||
    (ogImage ? new URL(ogImage, url).toString() : `${url.origin}/favicon.ico`);
  const category = String(args.application_category ?? "BusinessApplication").trim();
  const price = args.starting_price_usd !== undefined ? Number(args.starting_price_usd) : null;

  // Detect social profiles from anchor tags
  const sameAs = new Set<string>();
  const socialRe = /https?:\/\/(?:www\.)?(?:x\.com|twitter\.com|linkedin\.com\/company|github\.com|youtube\.com)\/[A-Za-z0-9_.\-/]+/gi;
  let sMatch: RegExpExecArray | null;
  while ((sMatch = socialRe.exec(html)) !== null && sameAs.size < 6) {
    sameAs.add(sMatch[0].replace(/[)"']+$/, ""));
  }

  const orgSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brand,
    url: url.origin,
    logo: logoUrl,
    description: sanitizeNoEmDash(description),
    ...(sameAs.size > 0 ? { sameAs: [...sameAs] } : {}),
  };

  const appSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: brand,
    applicationCategory: category,
    operatingSystem: "Web",
    url: pageRes.finalUrl,
    description: sanitizeNoEmDash(description),
    ...(price !== null && Number.isFinite(price)
      ? {
          offers: {
            "@type": "Offer",
            price: String(price),
            priceCurrency: "USD",
          },
        }
      : {}),
  };

  const faqsInput = Array.isArray(args.faqs)
    ? (args.faqs as Array<{ question?: string; answer?: string }>).filter((f) => f?.question && f?.answer)
    : [];

  const schemas: Record<string, unknown>[] = [orgSchema, appSchema];
  if (faqsInput.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqsInput.map((f) => ({
        "@type": "Question",
        name: sanitizeNoEmDash(String(f.question)),
        acceptedAnswer: {
          "@type": "Answer",
          text: sanitizeNoEmDash(String(f.answer)),
        },
      })),
    });
  }

  const scriptTags = schemas
    .map((schema) => `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`)
    .join("\n\n");

  const existing = extractJsonLdTypes(html);

  return {
    tool: "generate_jsonld_schema",
    live_fetch: true,
    requires_account: false,
    url: pageRes.finalUrl,
    existing_jsonld_types: existing.types,
    generated_types: schemas.map((s) => s["@type"]),
    schemas,
    html_snippet: scriptTags,
  };
}

// =============================================================================
// Tool 4: audit_landing_page_cro
// =============================================================================

export async function runAuditLandingPageCro(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.domain ?? ""));
  const pageRes = await safePublicFetch(url.toString(), {}, deps);
  const html = pageRes.body;
  const plainText = stripTags(html);

  const title = extractTagTexts(html, "title", 1)[0] ?? "";
  const h1s = extractTagTexts(html, "h1", 5);
  const h2s = extractTagTexts(html, "h2", 10);
  const primaryH1 = h1s[0] ?? "";
  const h1Words = primaryH1 ? primaryH1.split(/\s+/).length : 0;
  const viewport = extractMetaContent(html, "viewport");
  const canonical = extractLinkHref(html, "canonical");
  const ogImage = extractMetaContent(html, "og:image");

  // Detect CTA buttons / prominent links
  const ctaPattern = /\b(sign up|start free|try free|book a demo|get a demo|install|start now|launch|create account|free trial|get started|see pricing)\b/i;
  const hasCta = ctaPattern.test(plainText);
  const hasPricingCue = /(\$\d+|pricing|per month|\/mo\b|free plan|free tier)/i.test(plainText);
  const hasSocialProof = /(trusted by|customers|case study|testimonial|SOC 2|SOC2|GDPR|G2|rating|\d+[+,]?\s*(teams|companies|developers|users))/i.test(plainText);
  const hasFaq = /(frequently asked|faq|<details\b)/i.test(html);
  const formCount = (html.match(/<form\b/gi) ?? []).length;
  const inputCount = (html.match(/<input\b(?![^>]*type=["']hidden["'])/gi) ?? []).length;

  let score = 0;
  const findings: Array<{ category: string; status: "pass" | "warn" | "fail"; message: string; recommendation?: string }> = [];

  if (pageRes.ttfbMs <= 800) {
    score += 15;
    findings.push({ category: "speed", status: "pass", message: `Fast TTFB (${pageRes.ttfbMs} ms).` });
  } else if (pageRes.ttfbMs <= 1800) {
    score += 9;
    findings.push({ category: "speed", status: "warn", message: `Moderate TTFB (${pageRes.ttfbMs} ms).`, recommendation: "Cache HTML at edge/CDN to target < 500 ms TTFB." });
  } else {
    findings.push({ category: "speed", status: "fail", message: `Slow TTFB (${pageRes.ttfbMs} ms).`, recommendation: "Slow first byte hurts paid-click bounce rate; enable SSR caching or static prerendering." });
  }

  if (h1s.length === 1 && h1Words >= 3 && h1Words <= 14) {
    score += 20;
    findings.push({ category: "hero_h1", status: "pass", message: `Single clear H1 (${h1Words} words): "${primaryH1}"` });
  } else if (h1s.length === 0) {
    findings.push({ category: "hero_h1", status: "fail", message: "No <h1> found in initial HTML.", recommendation: "Add one clear, outcome-driven <h1> (4-12 words) in SSR HTML above the fold." });
  } else {
    score += 10;
    findings.push({
      category: "hero_h1",
      status: "warn",
      message: `Found ${h1s.length} <h1> tag(s); primary H1 has ${h1Words} words.`,
      recommendation: "Keep exactly one concise <h1> (4-12 words) matching ad/search intent.",
    });
  }

  if (hasCta) {
    score += 18;
    findings.push({ category: "cta", status: "pass", message: "Action-oriented CTA copy detected." });
  } else {
    findings.push({ category: "cta", status: "fail", message: "No clear conversion CTA detected in HTML.", recommendation: "Place one high-contrast primary CTA above the fold (e.g. 'Start free' or 'Install MCP')." });
  }

  if (hasSocialProof) {
    score += 15;
    findings.push({ category: "social_proof", status: "pass", message: "Trust / social proof cues detected." });
  } else {
    findings.push({ category: "social_proof", status: "warn", message: "No obvious trust badges, customer counts, or testimonials found.", recommendation: "Add concrete customer proof, security badges, or benchmark numbers near the hero CTA." });
  }

  if (hasPricingCue) {
    score += 10;
    findings.push({ category: "pricing_clarity", status: "pass", message: "Pricing or free-tier cue visible on page." });
  } else {
    findings.push({ category: "pricing_clarity", status: "warn", message: "No transparent pricing or free-tier cue detected.", recommendation: "State entry price or free tier transparently to reduce friction." });
  }

  if (viewport) {
    score += 10;
    findings.push({ category: "mobile_viewport", status: "pass", message: `Viewport meta set: ${viewport}` });
  } else {
    findings.push({ category: "mobile_viewport", status: "fail", message: "Missing mobile viewport meta tag.", recommendation: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.' });
  }

  if (title && canonical && ogImage) {
    score += 12;
    findings.push({ category: "share_and_seo", status: "pass", message: "Title, canonical URL, and og:image are all configured." });
  } else {
    score += 5;
    findings.push({ category: "share_and_seo", status: "warn", message: "Missing title, canonical link, or og:image.", recommendation: "Add canonical and 1200x630 og:image so shared links and paid social previews render cleanly." });
  }

  return {
    tool: "audit_landing_page_cro",
    live_fetch: true,
    requires_account: false,
    url: pageRes.finalUrl,
    score,
    grade: score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D",
    metrics: {
      http_status: pageRes.status,
      ttfb_ms: pageRes.ttfbMs,
      html_bytes: pageRes.byteLength,
      h1_count: h1s.length,
      primary_h1: primaryH1 || null,
      h2_sample: h2s.slice(0, 5),
      form_count: formCount,
      visible_input_count: inputCount,
      has_faq_section: hasFaq,
    },
    findings,
  };
}

// =============================================================================
// Tool 5: audit_tracking_pixels
// =============================================================================

interface PixelRule {
  id: string;
  name: string;
  category: "tag_manager" | "analytics" | "ad_pixel" | "crm_commerce";
  detect: RegExp;
  extractId?: RegExp;
}

const PIXEL_RULES: PixelRule[] = [
  { id: "gtm", name: "Google Tag Manager", category: "tag_manager", detect: /googletagmanager\.com\/gtm\.js|\bGTM-[A-Z0-9]+\b/i, extractId: /\b(GTM-[A-Z0-9]+)\b/ },
  { id: "ga4", name: "Google Analytics 4", category: "analytics", detect: /googletagmanager\.com\/gtag\/js|\bG-[A-Z0-9]{6,}\b/i, extractId: /\b(G-[A-Z0-9]{6,})\b/ },
  { id: "google_ads", name: "Google Ads Conversion Tag", category: "ad_pixel", detect: /\bAW-\d{7,}\b/i, extractId: /\b(AW-\d{7,})\b/ },
  { id: "meta_pixel", name: "Meta (Facebook) Pixel", category: "ad_pixel", detect: /connect\.facebook\.net\/[^"']*fbevents\.js|\bfbq\s*\(\s*['"]init['"]/i, extractId: /fbq\s*\(\s*['"]init['"]\s*,\s*['"](\d{8,20})['"]/i },
  { id: "linkedin_insight", name: "LinkedIn Insight Tag", category: "ad_pixel", detect: /snap\.licdn\.com\/li\.lms-analytics|_linkedin_partner_id/i, extractId: /_linkedin_partner_id\s*=\s*['"]?(\d{5,})['"]?/i },
  { id: "reddit_pixel", name: "Reddit Pixel", category: "ad_pixel", detect: /redditstatic\.com\/ads\/pixel\.js|\brdt\s*\(\s*['"]init['"]/i, extractId: /rdt\s*\(\s*['"]init['"]\s*,\s*['"]([a-z0-9_]+)['"]/i },
  { id: "tiktok_pixel", name: "TikTok Pixel", category: "ad_pixel", detect: /analytics\.tiktok\.com|\bttq\.load\s*\(/i, extractId: /ttq\.load\s*\(\s*['"]([A-Z0-9]+)['"]/i },
  { id: "x_pixel", name: "X (Twitter) Pixel", category: "ad_pixel", detect: /static\.ads-twitter\.com\/uwt\.js|\btwq\s*\(\s*['"]config['"]/i, extractId: /twq\s*\(\s*['"]config['"]\s*,\s*['"]([a-z0-9]+)['"]/i },
  { id: "microsoft_uet", name: "Microsoft Ads UET", category: "ad_pixel", detect: /bat\.bing\.com\/bat\.js|\buetq\b/i },
  { id: "posthog", name: "PostHog", category: "analytics", detect: /posthog\.init|us\.i\.posthog\.com|app\.posthog\.com|cdn\.posthog\.com|\bphc_[A-Za-z0-9]+/i },
  { id: "mixpanel", name: "Mixpanel", category: "analytics", detect: /cdn\.mxpnl\.com|mixpanel\.init/i },
  { id: "segment", name: "Segment", category: "analytics", detect: /cdn\.segment\.com\/analytics\.js|analytics\.load\s*\(/i },
  { id: "hubspot", name: "HubSpot Tracking", category: "crm_commerce", detect: /js\.hs-scripts\.com|js\.hsforms\.net/i },
  { id: "shopify", name: "Shopify Storefront", category: "crm_commerce", detect: /cdn\.shopify\.com|Shopify\.shop/i },
  { id: "stripe", name: "Stripe JS", category: "crm_commerce", detect: /js\.stripe\.com/i },
];

export async function runAuditTrackingPixels(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.domain ?? ""));
  const pageRes = await safePublicFetch(url.toString(), {}, deps);
  const html = pageRes.body;

  const detected: Array<{ id: string; name: string; category: string; tag_id: string | null }> = [];
  const notDetected: string[] = [];

  for (const rule of PIXEL_RULES) {
    if (rule.detect.test(html)) {
      const idMatch = rule.extractId ? html.match(rule.extractId) : null;
      detected.push({
        id: rule.id,
        name: rule.name,
        category: rule.category,
        tag_id: idMatch?.[1] ?? null,
      });
    } else {
      notDetected.push(rule.id);
    }
  }

  const hasConsentMode = /gtag\s*\(\s*['"]consent['"]|cookiebot|onetrust|termly|usercentrics/i.test(html);
  const hasAnalytics = detected.some((d) => d.category === "analytics" || d.category === "tag_manager");
  const hasAdPixel = detected.some((d) => d.category === "ad_pixel");

  const recommendations: string[] = [];
  if (!hasAnalytics) {
    recommendations.push("No analytics or tag manager detected in initial HTML (verify GTM, GA4, or PostHog is installed or loaded post-consent).");
  }
  if (!hasAdPixel) {
    recommendations.push("No ad conversion pixels detected in initial HTML; before spending paid media budget, wire Google Ads / Meta / LinkedIn / Reddit conversion tracking plus server-side CAPI.");
  }
  if (detected.some((d) => d.id === "gtm") && !hasAdPixel) {
    recommendations.push("GTM is present; individual ad pixels may fire inside the GTM container or behind consent management.");
  }

  return {
    tool: "audit_tracking_pixels",
    live_fetch: true,
    requires_account: false,
    url: pageRes.finalUrl,
    detected_count: detected.length,
    detected,
    not_detected_in_initial_html: notDetected,
    consent_manager_detected: hasConsentMode,
    recommendations,
    note: "Static HTML inspection detects tags embedded in initial SSR/HTML markup; tags injected dynamically via GTM after client hydration or consent may not appear in raw HTML.",
  };
}

// =============================================================================
// Tool 6: extract_brand_kit
// =============================================================================

export async function runExtractBrandKit(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.domain ?? ""));
  const pageRes = await safePublicFetch(url.toString(), {}, deps);
  const html = pageRes.body;

  // Optionally fetch up to 1 linked primary stylesheet for real brand colors & fonts
  let cssText = "";
  const stylesheetHref = extractLinkHref(html, "stylesheet");
  if (stylesheetHref) {
    try {
      const cssUrl = new URL(stylesheetHref, url);
      const cssRes = await safePublicFetch(cssUrl.toString(), { maxBytes: 200 * 1024, accept: "text/css,*/*" }, deps);
      if (cssRes.ok) cssText = cssRes.body;
    } catch {
      // Ignore stylesheet fetch errors
    }
  }

  const combinedStyleSource = `${html}\n${cssText}`;
  const themeColor = extractMetaContent(html, "theme-color");

  // Extract hex colors ranked by frequency
  const hexCounts = new Map<string, number>();
  const hexRe = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
  let hexMatch: RegExpExecArray | null;
  while ((hexMatch = hexRe.exec(combinedStyleSource)) !== null) {
    let hex = hexMatch[0].toUpperCase();
    if (hex.length === 4) {
      hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
    }
    hexCounts.set(hex, (hexCounts.get(hex) ?? 0) + 1);
  }
  const rankedHex = [...hexCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);
  const palette = [...new Set([themeColor?.toUpperCase(), ...rankedHex].filter((x): x is string => Boolean(x && /^#[0-9A-F]{6}$/.test(x))))].slice(0, 8);

  // Extract font-family declarations
  const fonts = new Set<string>();
  const fontRe = /font-family\s*:\s*([^;}{\n]{2,120})/gi;
  let fontMatch: RegExpExecArray | null;
  while ((fontMatch = fontRe.exec(combinedStyleSource)) !== null && fonts.size < 6) {
    const primaryFont = fontMatch[1].split(",")[0]?.replace(/["']/g, "").trim();
    if (primaryFont && !/^(inherit|initial|unset|sans-serif|serif|monospace|system-ui|-apple-system|var\()$/i.test(primaryFont) && !primaryFont.startsWith("var(")) {
      fonts.add(primaryFont);
    }
  }

  const brand = inferBrandName(html, url);
  const title = extractTagTexts(html, "title", 1)[0] ?? null;
  const tagline = extractMetaContent(html, "description") ?? extractMetaContent(html, "og:description");
  const h1 = extractTagTexts(html, "h1", 1)[0] ?? null;
  const faviconHref = extractLinkHref(html, "icon");
  const ogImage = extractMetaContent(html, "og:image");

  const socials: Record<string, string> = {};
  const socialPatterns: Array<[string, RegExp]> = [
    ["linkedin", /https?:\/\/(?:www\.)?linkedin\.com\/company\/[A-Za-z0-9_.\-]+/i],
    ["x", /https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]+/i],
    ["github", /https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.\-]+/i],
    ["youtube", /https?:\/\/(?:www\.)?youtube\.com\/(?:@|channel\/|c\/)[A-Za-z0-9_.\-]+/i],
  ];
  for (const [key, re] of socialPatterns) {
    const m = html.match(re);
    if (m?.[0]) socials[key] = m[0];
  }

  const hosted = detectHostedPlatform(url);
  return {
    tool: "extract_brand_kit",
    live_fetch: true,
    requires_account: false,
    url: pageRes.finalUrl,
    brand_name: brand,
    ...(hosted ? { hosted_platform_note: hosted.note } : {}),
    title,
    tagline,
    hero_h1: h1,
    theme_color: themeColor,
    color_palette: palette,
    fonts: [...fonts],
    assets: {
      favicon: faviconHref ? new URL(faviconHref, url).toString() : `${url.origin}/favicon.ico`,
      og_image: ogImage ? new URL(ogImage, url).toString() : null,
    },
    social_profiles: socials,
  };
}

// =============================================================================
// Tool 7: generate_ad_copy_kit
// =============================================================================

export async function runGenerateAdCopyKit(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  let brand = String(args.product_name ?? "").trim();
  let valueProp = String(args.value_prop ?? "").trim();
  let finalUrl = String(args.url ?? "").trim();
  let liveFetched = false;

  if (finalUrl) {
    const parsed = normalizePublicUrl(finalUrl);
    const pageRes = await safePublicFetch(parsed.toString(), {}, deps);
    liveFetched = true;
    finalUrl = pageRes.finalUrl;
    if (!brand) brand = inferBrandName(pageRes.body, parsed);
    if (!valueProp) {
      valueProp =
        extractTagTexts(pageRes.body, "h1", 1)[0] ||
        extractMetaContent(pageRes.body, "description") ||
        `${brand} platform`;
    }
  }

  if (!brand) {
    throw new Error("Provide either 'url' or 'product_name' to generate an ad copy kit.");
  }
  const cleanBrand = sanitizeNoEmDash(brand);
  const cleanValue = sanitizeNoEmDash(valueProp || `Modern workflow automation by ${cleanBrand}`);
  const audience = sanitizeNoEmDash(String(args.audience ?? "growth & engineering teams").trim());
  const cta = sanitizeNoEmDash(String(args.cta ?? "Start Free Today").trim());
  const shortBenefit = clampText(cleanValue.replace(new RegExp(`^${cleanBrand}\\s*[:\\-]?\\s*`, "i"), ""), 26) || "Ship Faster Today";

  // 15 Google RSA headlines (strictly <= 30 chars each -> meets 11-15 headline Ad Strength floor!)
  const rawHeadlines = [
    `${cleanBrand}`,
    `${cleanBrand} Official Site`,
    `Try ${cleanBrand} Free`,
    `${shortBenefit}`,
    `${cleanBrand} for Teams`,
    `Built for ${clampText(audience, 20)}`,
    `${cta}`,
    `Launch Faster With ${clampText(cleanBrand, 11)}`,
    `Zero-Friction Setup`,
    `Switch to ${clampText(cleanBrand, 20)}`,
    `See ${clampText(cleanBrand, 16)} Live`,
    `Compare ${clampText(cleanBrand, 18)}`,
    `Transparent Pricing`,
    `Start in Under 2 Minutes`,
    `Get Results Faster`,
  ];
  const googleHeadlines = [...new Set(rawHeadlines.map((h) => clampText(h, 30)).filter(Boolean))].slice(0, 15);
  while (googleHeadlines.length < 15) {
    googleHeadlines.push(clampText(`${cleanBrand} #${googleHeadlines.length + 1}`, 30));
  }

  // 4 Google RSA descriptions (strictly <= 90 chars each)
  const googleDescriptions = [
    clampText(`${cleanBrand}: ${cleanValue}. ${cta}.`, 90),
    clampText(`Built for ${audience}. Start in minutes with zero setup friction.`, 90),
    clampText(`Replace manual busywork with ${cleanBrand}. See live results right away.`, 90),
    clampText(`Transparent pricing and fast onboarding for ${audience}. Try ${cleanBrand} today.`, 90),
  ];

  const metaPrimary = sanitizeNoEmDash(
    `${cleanValue}\n\nBuilt for ${audience} who want measurable results without slow setup. Try ${cleanBrand} and prove value in minutes.`,
  );
  const linkedinIntro = sanitizeNoEmDash(
    `${audience}: ${cleanValue}. See how teams use ${cleanBrand} to ship faster with measurable ROI.`,
  );
  const redditHeadline = clampText(
    sanitizeNoEmDash(`We built ${cleanBrand} so ${audience} can skip manual setup: ${cleanValue}`),
    200,
  );
  const xCopy = clampText(
    sanitizeNoEmDash(`${cleanBrand}: ${cleanValue}. Built for ${audience}. ${cta}.`),
    260,
  );

  return {
    tool: "generate_ad_copy_kit",
    live_fetch: liveFetched,
    requires_account: false,
    product_name: cleanBrand,
    final_url: finalUrl || null,
    audience,
    google_search_rsa: {
      headline_count: googleHeadlines.length,
      description_count: googleDescriptions.length,
      all_within_limits:
        googleHeadlines.every((h) => h.length <= 30) &&
        googleDescriptions.every((d) => d.length <= 90),
      headlines: googleHeadlines.map((text) => ({ text, chars: text.length, max: 30 })),
      descriptions: googleDescriptions.map((text) => ({ text, chars: text.length, max: 90 })),
    },
    meta_ads: {
      primary_text: metaPrimary,
      headline: clampText(`${cleanBrand} - ${cta}`, 40),
      description: clampText(cleanValue, 30),
    },
    linkedin_ads: {
      introductory_text: linkedinIntro,
      headline: clampText(`${cleanBrand} for ${audience}`, 70),
    },
    reddit_ads: {
      headline: redditHeadline,
      tone_note: "Native, transparent, non-salesy tone tailored for technical and practitioner subreddits.",
    },
    x_ads: {
      post_text: xCopy,
      chars: xCopy.length,
      max: 280,
    },
  };
}

// =============================================================================
// Tool 8: build_utm_plan
// =============================================================================

const CHANNEL_PRESETS: Record<string, { source: string; medium: string; clickIdParam: string | null }> = {
  google_search: { source: "google", medium: "cpc", clickIdParam: "gclid" },
  meta_paid: { source: "meta", medium: "paid_social", clickIdParam: "fbclid" },
  linkedin_paid: { source: "linkedin", medium: "paid_social", clickIdParam: "li_fat_id" },
  reddit_paid: { source: "reddit", medium: "paid_social", clickIdParam: "rdt_cid" },
  microsoft_search: { source: "bing", medium: "cpc", clickIdParam: "msclkid" },
  tiktok_paid: { source: "tiktok", medium: "paid_social", clickIdParam: "ttclid" },
  x_paid: { source: "x", medium: "paid_social", clickIdParam: "twclid" },
  outbound_email: { source: "outbound", medium: "email", clickIdParam: null },
  newsletter: { source: "newsletter", medium: "email", clickIdParam: null },
  organic_social: { source: "social", medium: "organic", clickIdParam: null },
};

function slugifyUtm(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

export async function runBuildUtmPlan(args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const baseUrl = normalizePublicUrl(String(args.base_url ?? args.url ?? ""));
  const campaign = slugifyUtm(String(args.campaign ?? "launch_campaign"));
  if (!campaign) throw new Error("A non-empty 'campaign' slug is required.");

  const content = args.content ? slugifyUtm(String(args.content)) : undefined;
  const term = args.term ? slugifyUtm(String(args.term)) : undefined;
  const requestedChannels = Array.isArray(args.channels) && args.channels.length > 0
    ? (args.channels as unknown[]).map((c) => String(c).trim().toLowerCase())
    : ["google_search", "meta_paid", "linkedin_paid", "reddit_paid", "outbound_email"];

  const links = requestedChannels.map((channelKey) => {
    const preset = CHANNEL_PRESETS[channelKey] ?? {
      source: slugifyUtm(channelKey) || "custom",
      medium: "campaign",
      clickIdParam: null,
    };
    const u = new URL(baseUrl.toString());
    u.searchParams.set("utm_source", preset.source);
    u.searchParams.set("utm_medium", preset.medium);
    u.searchParams.set("utm_campaign", campaign);
    if (content) u.searchParams.set("utm_content", content);
    if (term) u.searchParams.set("utm_term", term);
    return {
      channel: channelKey,
      utm_source: preset.source,
      utm_medium: preset.medium,
      utm_campaign: campaign,
      click_id_param_to_preserve: preset.clickIdParam,
      tagged_url: u.toString(),
    };
  });

  return {
    tool: "build_utm_plan",
    live_fetch: false,
    requires_account: false,
    base_url: baseUrl.toString(),
    campaign,
    links,
    click_id_preservation_checklist: [
      "Persist gclid, fbclid, rdt_cid, li_fat_id, msclkid, ttclid, and utm_* into first-party cookies/localStorage on landing.",
      "Attach captured UTM and click-ID fields as hidden inputs on signup/demo forms and pass to HubSpot/Attio/PostHog.",
      "Keep all utm_source, utm_medium, and utm_campaign values strictly lowercase with underscores so GA4 and CRM funnels never fragment.",
    ],
  };
}

// =============================================================================
// Tool 9: draft_cold_outbound
// =============================================================================

export async function runDraftColdOutbound(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const targetUrl = normalizePublicUrl(String(args.target_url ?? args.domain ?? ""));
  const yourProduct = sanitizeNoEmDash(String(args.your_product ?? "our tool").trim());
  const yourValueProp = sanitizeNoEmDash(
    String(args.your_value_prop ?? "helps engineering and growth teams ship faster with measurable ROI").trim(),
  );
  const recipientRole = sanitizeNoEmDash(String(args.recipient_role ?? "Head of Growth").trim());
  const senderName = sanitizeNoEmDash(String(args.sender_name ?? "Founder").trim());

  const pageRes = await safePublicFetch(targetUrl.toString(), {}, deps);
  const html = pageRes.body;
  const company = sanitizeNoEmDash(inferBrandName(html, targetUrl));
  const h1 = sanitizeNoEmDash(extractTagTexts(html, "h1", 1)[0] ?? "");
  const metaDesc = sanitizeNoEmDash(extractMetaContent(html, "description") ?? "");

  // Also run lightweight pixel detection for grounded technical observation
  const detectedTech = PIXEL_RULES.filter((r) => r.detect.test(html)).map((r) => r.name);
  const observation = h1
    ? `Noticed ${company}'s positioning around "${clampText(h1, 80)}"${detectedTech.length > 0 ? ` and saw ${detectedTech.slice(0, 2).join(" + ")} wired on the site` : ""}.`
    : metaDesc
      ? `Read through ${company}'s site on "${clampText(metaDesc, 80)}".`
      : `Took a look at ${company}'s site and growth footprint today.`;

  const stripLinks = (text: string) =>
    sanitizeNoEmDash(text).replace(/https?:\/\/\S+/gi, "").replace(/\s{2,}/g, " ").trim();

  const sequence = [
    {
      touch: 1,
      wait_days: 0,
      subject: clampText(`${company} + ${yourProduct}`, 55),
      body: [
        `Hi {{first_name}},`,
        "",
        stripLinks(observation),
        "",
        stripLinks(`We built ${yourProduct} specifically for ${recipientRole} leaders - it ${yourValueProp}.`),
        "",
        `Worth a quick 2-minute look if I send over a tailored teardown for ${company}?`,
        "",
        senderName,
      ].join("\n"),
    },
    {
      touch: 2,
      wait_days: 3,
      subject: clampText(`Re: ${company} + ${yourProduct}`, 55),
      body: [
        `Hi {{first_name}},`,
        "",
        stripLinks(`Quick follow-up on ${company}. Most teams we speak with want concrete proof before connecting any production accounts or changing workflows.`),
        "",
        `Happy to run a read-only audit on ${company} and send the exact gaps in 3 bullet points - zero call needed unless it looks useful.`,
        "",
        senderName,
      ].join("\n"),
    },
    {
      touch: 3,
      wait_days: 7,
      subject: clampText(`Closing the loop for ${company}`, 55),
      body: [
        `Hi {{first_name}},`,
        "",
        `Sounds like timing is not right on this, so I will close the loop here. If improving ${company}'s acquisition efficiency comes back onto the roadmap this quarter, just reply to this note.`,
        "",
        senderName,
      ].join("\n"),
    },
  ];

  return {
    tool: "draft_cold_outbound",
    live_fetch: true,
    requires_account: false,
    target_company: company,
    target_url: pageRes.finalUrl,
    detected_public_stack: detectedTech,
    deliverability_guards: {
      plain_text_only: true,
      zero_links_in_cold_copy: true,
      zero_em_dashes: true,
      human_approval_required_before_send: true,
    },
    sequence,
  };
}

// =============================================================================
// Tool 10: check_pr_growth_readiness
// =============================================================================

export async function runCheckPrGrowthReadiness(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.preview_url ?? args.domain ?? ""));

  const [aeo, cro, pixels] = await Promise.all([
    runAuditAeoReadiness({ url: url.toString() }, deps),
    runAuditLandingPageCro({ url: url.toString() }, deps),
    runAuditTrackingPixels({ url: url.toString() }, deps),
  ]);

  const aeoScore = Number(aeo.score ?? 0);
  const croScore = Number(cro.score ?? 0);
  const detectedPixels = Number(pixels.detected_count ?? 0);

  const blockers: string[] = [];
  const warnings: string[] = [];

  for (const c of (aeo.checks as Array<{ check: string; status: string; detail: string }>) ?? []) {
    if (c.status === "fail" && c.check === "homepage_http_ok") blockers.push(`HTTP error: ${c.detail}`);
    else if (c.status === "fail") warnings.push(`AEO (${c.check}): ${c.detail}`);
  }
  for (const f of (cro.findings as Array<{ category: string; status: string; message: string }>) ?? []) {
    if (f.status === "fail" && (f.category === "hero_h1" || f.category === "mobile_viewport")) {
      blockers.push(`CRO (${f.category}): ${f.message}`);
    } else if (f.status === "fail" || f.status === "warn") {
      warnings.push(`CRO (${f.category}): ${f.message}`);
    }
  }
  if (detectedPixels === 0) {
    warnings.push("Tracking: zero analytics or ad pixels detected in initial SSR HTML.");
  }

  const combinedScore = Math.round((aeoScore * 0.45) + (croScore * 0.45) + (detectedPixels > 0 ? 10 : 0));
  const verdict = blockers.length > 0 ? "FAIL" : warnings.length > 3 || combinedScore < 70 ? "WARN" : "PASS";

  return {
    tool: "check_pr_growth_readiness",
    live_fetch: true,
    requires_account: false,
    url: aeo.url,
    verdict,
    combined_score: combinedScore,
    scores: {
      aeo_score: aeoScore,
      cro_score: croScore,
      pixels_detected: detectedPixels,
    },
    blockers,
    warnings,
    recommended_fixes: [
      ...((aeo.fixes as { suggested_next_tools?: string[] })?.suggested_next_tools ?? []),
    ],
  };
}

// =============================================================================
// Tool 11: run_free_marketing_audit
// =============================================================================

export async function runFreeMarketingAudit(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const url = normalizePublicUrl(String(args.url ?? args.domain ?? ""));

  const [aeo, cro, pixels, brand] = await Promise.all([
    runAuditAeoReadiness({ url: url.toString() }, deps),
    runAuditLandingPageCro({ url: url.toString() }, deps),
    runAuditTrackingPixels({ url: url.toString() }, deps),
    runExtractBrandKit({ url: url.toString() }, deps),
  ]);

  const aeoScore = Number(aeo.score ?? 0);
  const croScore = Number(cro.score ?? 0);
  const detectedPixels = (pixels.detected as Array<{ id: string; name: string; category: string }>) ?? [];
  const hasAnalytics = detectedPixels.some((p) => p.category === "analytics" || p.category === "tag_manager");
  const hasAdPixel = detectedPixels.some((p) => p.category === "ad_pixel");
  const trackingScore = (hasAnalytics ? 50 : 0) + (hasAdPixel ? 40 : 0) + (pixels.consent_manager_detected ? 10 : 0);

  const overallScore = Math.round(aeoScore * 0.35 + croScore * 0.4 + trackingScore * 0.25);
  const grade = overallScore >= 88 ? "A" : overallScore >= 75 ? "B" : overallScore >= 60 ? "C" : overallScore >= 45 ? "D" : "F";

  const p0Fixes: string[] = [];
  const p1Fixes: string[] = [];
  const p2Fixes: string[] = [];

  for (const c of (aeo.checks as Array<{ check: string; status: string; detail: string }>) ?? []) {
    if (c.status === "fail") {
      (c.check === "homepage_http_ok" || c.check === "ai_search_crawlers" ? p0Fixes : p1Fixes).push(`[AEO] ${c.detail}`);
    } else if (c.status === "warn") {
      p2Fixes.push(`[AEO] ${c.detail}`);
    }
  }
  for (const f of (cro.findings as Array<{ category: string; status: string; message: string; recommendation?: string }>) ?? []) {
    if (f.status === "fail") p0Fixes.push(`[CRO] ${f.recommendation ?? f.message}`);
    else if (f.status === "warn") p1Fixes.push(`[CRO] ${f.recommendation ?? f.message}`);
  }
  if (!hasAnalytics) p0Fixes.push("[Tracking] Install GA4, GTM, or PostHog before scaling traffic.");
  if (!hasAdPixel) p1Fixes.push("[Tracking] Wire ad conversion pixels + server-side CAPI before launching paid media.");

  const brandName = String(brand.brand_name ?? url.hostname);
  const markdownSummary = [
    `# Free Website & Marketing Readiness Audit: ${brandName}`,
    "",
    `- **URL**: ${aeo.url}`,
    `- **Overall Score**: ${overallScore}/100 (Grade ${grade})`,
    `- **Breakdown**: AEO & AI Search ${aeoScore}/100 | Landing Page CRO ${croScore}/100 | Tracking Readiness ${trackingScore}/100 (${detectedPixels.length} tags detected)`,
    `- **Interactive Web Report**: https://synterai.com/free-report`,
    "",
    "## Priority Fixes",
    ...(p0Fixes.length ? ["### P0 (Fix Before Spending Budget)", ...p0Fixes.map((x) => `- ${x}`), ""] : []),
    ...(p1Fixes.length ? ["### P1 (High-Leverage Improvements)", ...p1Fixes.map((x) => `- ${x}`), ""] : []),
    ...(p2Fixes.length ? ["### P2 (Polish)", ...p2Fixes.slice(0, 4).map((x) => `- ${x}`), ""] : []),
  ].join("\n").trim();

  const hosted = detectHostedPlatform(url);
  return {
    tool: "run_free_marketing_audit",
    live_fetch: true,
    requires_account: false,
    url: aeo.url,
    brand_name: brandName,
    ...(hosted ? { hosted_platform_note: hosted.note } : {}),
    overall_score: overallScore,
    grade,
    pillar_scores: {
      aeo_score: aeoScore,
      cro_score: croScore,
      tracking_score: trackingScore,
    },
    detected_tags: detectedPixels.map((p) => p.name),
    brand_snapshot: {
      hero_h1: brand.hero_h1,
      color_palette: (brand.color_palette as string[] | undefined)?.slice(0, 5) ?? [],
      social_profiles: brand.social_profiles,
    },
    priority_fixes: { p0: p0Fixes, p1: p1Fixes, p2: p2Fixes },
    markdown_report: markdownSummary,
    web_tool_url: "https://synterai.com/free-report",
  };
}

// =============================================================================
// Tool 12: generate_marketing_report
// =============================================================================

interface ChannelMetricRow {
  channel: string;
  spend: number;
  impressions?: number;
  clicks?: number;
  conversions?: number;
  revenue?: number;
}

export async function runGenerateMarketingReport(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const title = sanitizeNoEmDash(String(args.title ?? "Executive Growth & Paid Media Report").trim());
  const dateRange = sanitizeNoEmDash(String(args.date_range ?? "Last 30 Days").trim());
  const rawChannels = Array.isArray(args.channels) ? (args.channels as ChannelMetricRow[]) : [];
  const rawUrl = String(args.url ?? "").trim();

  let siteAudit: Record<string, unknown> | null = null;
  if (rawUrl) {
    siteAudit = await runFreeMarketingAudit({ url: rawUrl }, deps);
  }

  const normalized = rawChannels
    .filter((c) => c && typeof c === "object" && String(c.channel ?? "").trim())
    .map((c) => {
      const spend = Math.max(0, Number(c.spend ?? 0) || 0);
      const impressions = Math.max(0, Number(c.impressions ?? 0) || 0);
      const clicks = Math.max(0, Number(c.clicks ?? 0) || 0);
      const conversions = Math.max(0, Number(c.conversions ?? 0) || 0);
      const revenue = Math.max(0, Number(c.revenue ?? 0) || 0);
      const ctrPct = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : null;
      const cpc = clicks > 0 ? Number((spend / clicks).toFixed(2)) : null;
      const cvrPct = clicks > 0 ? Number(((conversions / clicks) * 100).toFixed(2)) : null;
      const cpa = conversions > 0 ? Number((spend / conversions).toFixed(2)) : null;
      const roas = spend > 0 && revenue > 0 ? Number((revenue / spend).toFixed(2)) : null;
      return {
        channel: sanitizeNoEmDash(String(c.channel).trim()),
        spend: Number(spend.toFixed(2)),
        impressions,
        clicks,
        conversions,
        revenue: Number(revenue.toFixed(2)),
        ctr_pct: ctrPct,
        cpc_usd: cpc,
        cvr_pct: cvrPct,
        cpa_usd: cpa,
        roas,
      };
    });

  const totals = normalized.reduce(
    (acc, r) => ({
      spend: acc.spend + r.spend,
      impressions: acc.impressions + r.impressions,
      clicks: acc.clicks + r.clicks,
      conversions: acc.conversions + r.conversions,
      revenue: acc.revenue + r.revenue,
    }),
    { spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 },
  );

  const blended = {
    total_spend_usd: Number(totals.spend.toFixed(2)),
    total_impressions: totals.impressions,
    total_clicks: totals.clicks,
    total_conversions: totals.conversions,
    total_revenue_usd: Number(totals.revenue.toFixed(2)),
    blended_ctr_pct: totals.impressions > 0 ? Number(((totals.clicks / totals.impressions) * 100).toFixed(2)) : null,
    blended_cpc_usd: totals.clicks > 0 ? Number((totals.spend / totals.clicks).toFixed(2)) : null,
    blended_cpa_usd: totals.conversions > 0 ? Number((totals.spend / totals.conversions).toFixed(2)) : null,
    blended_roas: totals.spend > 0 && totals.revenue > 0 ? Number((totals.revenue / totals.spend).toFixed(2)) : null,
  };

  const recommendations: string[] = [];
  if (normalized.length >= 2) {
    const withCpa = normalized.filter((r) => r.cpa_usd !== null).sort((a, b) => a.cpa_usd! - b.cpa_usd!);
    const zeroConv = normalized.filter((r) => r.spend > 0 && r.conversions === 0);
    if (withCpa.length >= 2) {
      const best = withCpa[0];
      const worst = withCpa[withCpa.length - 1];
      if (worst.cpa_usd! > best.cpa_usd! * 1.4) {
        recommendations.push(
          `Reallocate 15-20% of budget from ${worst.channel} ($${worst.cpa_usd} CPA) toward ${best.channel} ($${best.cpa_usd} CPA).`,
        );
      }
    }
    for (const z of zeroConv) {
      recommendations.push(
        `Audit conversion tracking and landing page fit on ${z.channel} ($${z.spend} spent with 0 recorded conversions) before adding spend.`,
      );
    }
  }
  if (siteAudit) {
    recommendations.push(
      `Website readiness scored ${siteAudit.overall_score}/100 (Grade ${siteAudit.grade}); resolve P0 fixes before scaling cold traffic.`,
    );
  }
  if (recommendations.length === 0) {
    recommendations.push("Pass channel spend/conversion rows or a public website URL to compute efficiency shifts and site readiness.");
  }

  const mdLines: string[] = [`# ${title}`, "", `**Period:** ${dateRange}`, ""];
  if (normalized.length > 0) {
    mdLines.push(
      "## Channel Scorecard",
      "",
      "| Channel | Spend | Clicks | Conversions | CPA | ROAS |",
      "| :--- | ---: | ---: | ---: | ---: | ---: |",
      ...normalized.map(
        (r) =>
          `| ${r.channel} | $${r.spend.toLocaleString()} | ${r.clicks.toLocaleString()} | ${r.conversions} | ${r.cpa_usd !== null ? `$${r.cpa_usd}` : "n/a"} | ${r.roas !== null ? `${r.roas}x` : "n/a"} |`,
      ),
      `| **Blended Total** | **$${blended.total_spend_usd.toLocaleString()}** | **${blended.total_clicks.toLocaleString()}** | **${blended.total_conversions}** | **${blended.blended_cpa_usd !== null ? `$${blended.blended_cpa_usd}` : "n/a"}** | **${blended.blended_roas !== null ? `${blended.blended_roas}x` : "n/a"}** |`,
      "",
    );
  }
  if (siteAudit) {
    mdLines.push(
      "## Live Website Readiness",
      "",
      `- **URL**: ${siteAudit.url}`,
      `- **Overall Grade**: ${siteAudit.overall_score}/100 (Grade ${siteAudit.grade})`,
      "",
    );
  }
  mdLines.push("## Recommended Actions", "", ...recommendations.map((r) => `- ${r}`));

  return {
    tool: "generate_marketing_report",
    live_fetch: Boolean(siteAudit),
    requires_account: false,
    title,
    date_range: dateRange,
    blended,
    channels: normalized,
    site_audit: siteAudit
      ? {
          url: siteAudit.url,
          overall_score: siteAudit.overall_score,
          grade: siteAudit.grade,
          pillar_scores: siteAudit.pillar_scores,
        }
      : null,
    recommendations,
    markdown_report: mdLines.join("\n"),
    web_tool_url: "https://synterai.com/free-report",
  };
}

// =============================================================================
// Tool 13: plan_search_keywords
// =============================================================================

const KEYWORD_STOPWORDS = new Set([
  "the", "and", "for", "with", "without", "your", "their", "that", "this", "from", "into", "onto",
  "over", "more", "less", "than", "also", "any", "our", "you", "all", "are", "was", "were", "have",
  "has", "had", "not", "but", "can", "get", "how", "why", "what", "when", "where", "who", "free",
  "start", "now", "today", "best", "new", "use", "using", "built", "made", "make", "help", "helps",
  "site", "home", "page", "official", "platform", "report", "run", "runs", "running", "mit",
  "licensed", "license", "across", "manage", "build", "connect", "bots", "client", "clients",
  "direct", "live", "zero", "account", "accounts", "gives", "giving",
  "github", "gitlab", "npmjs", "pypi", "repository", "repositories", "navigation", "skip", "sign",
]);

const HOSTED_CHROME_STOPWORDS = new Set([
  "navigation", "menu", "notifications", "signed", "change", "notification", "settings",
  "folders", "files", "latest", "commit", "commits", "history", "readme", "license",
  "stars", "forks", "releases", "packages", "languages", "error", "while", "loading",
  "provide", "feedback", "saved", "searches", "search", "custom", "contribute", "about",
]);

function extractEntityPhrases(texts: string[], extraStopwords: Set<string> = new Set()): string[] {
  const counts = new Map<string, number>();
  const isValidToken = (w: string) =>
    w.length >= 2 &&
    !KEYWORD_STOPWORDS.has(w) &&
    !extraStopwords.has(w) &&
    !/^\d+[+]?$/.test(w) &&
    // Allow short domain acronyms (ai, ad, bi, ui, ux, qa, db, os) while dropping other 2-char noise
    (w.length >= 3 || /^(ai|ad|bi|ui|ux|qa|db|os)$/.test(w));

  for (const raw of texts) {
    // Split on sentence/clause punctuation first so bigrams NEVER cross clause boundaries.
    const clauses = raw.split(/[.!?;:|•\u2014\u2013\n,()]+/);
    for (const clause of clauses) {
      // Keep original token positions so skipped stopwords break adjacency (prevents "report [on and] run" -> "report run").
      const rawTokens = clause
        .toLowerCase()
        .replace(/[^a-z0-9\s\-+]/g, " ")
        .split(/\s+/)
        .map((t) => t.replace(/^[-+]+|[-+]+$/g, ""))
        .filter(Boolean);

      for (let i = 0; i < rawTokens.length; i++) {
        const w1 = rawTokens[i];
        if (!isValidToken(w1)) continue;
        if (i + 1 < rawTokens.length) {
          const w2 = rawTokens[i + 1];
          if (isValidToken(w2) && w1 !== w2) {
            const bi = `${w1} ${w2}`;
            counts.set(bi, (counts.get(bi) ?? 0) + 3);
          }
        }
        if (w1.length >= 3) {
          counts.set(w1, (counts.get(w1) ?? 0) + 1);
        }
      }
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([phrase]) => phrase)
    .slice(0, 8);
}

function appendCategoryNoun(phrase: string, suffix: "software" | "tool"): string {
  const trimmed = phrase.trim();
  if (
    /\b(software|tool|tools|platform|platforms|server|servers|sdk|cli|api|service|services|app|apps|suite|kit|mcp|ads|automation|reporting|analytics|marketing|audit|planner|calculator|campaigns|management|networking|observability)$/i.test(
      trimmed,
    )
  ) {
    return trimmed;
  }
  return `${trimmed} ${suffix}`;
}

function deriveHostedSearchBrand(hosted: HostedPlatformInfo, contextText: string): string {
  const parts = hosted.derivedBrand.split("/").filter(Boolean);
  const humanize = (slug: string) =>
    slug
      .replace(/^@/, "")
      .replace(/[-_]+/g, " ")
      .replace(/\b(mcp|sdk|cli|api|ai|seo|aeo|utm|crm|dsp)\b/gi, (m) => m.toUpperCase())
      .replace(/\b[a-z]/g, (c) => c.toUpperCase())
      .trim();

  if (parts.length === 2) {
    const [owner, repo] = parts;
    const ownerPrimary = owner.split(/[-_]/)[0] ?? owner;
    const repoHuman = humanize(repo);
    if (repo.toLowerCase().includes(ownerPrimary.toLowerCase())) {
      return repoHuman;
    }
    if (ownerPrimary.length >= 3 && contextText.toLowerCase().includes(ownerPrimary.toLowerCase())) {
      return `${humanize(ownerPrimary)} ${repoHuman}`;
    }
    return repoHuman;
  }
  return humanize(hosted.derivedBrand);
}

export async function runPlanSearchKeywords(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  let brand = sanitizeNoEmDash(String(args.product_name ?? "").trim());
  let category = sanitizeNoEmDash(String(args.category ?? "").trim());
  const audience = sanitizeNoEmDash(String(args.audience ?? "teams").trim());
  const rawUrl = String(args.url ?? args.domain ?? "").trim();
  const competitors = Array.isArray(args.competitors)
    ? (args.competitors as unknown[]).map((c) => sanitizeNoEmDash(String(c).trim())).filter(Boolean).slice(0, 5)
    : [];

  let liveFetched = false;
  let finalUrl: string | null = null;
  let extractedPhrases: string[] = [];
  let hosted: HostedPlatformInfo | null = null;

  if (rawUrl) {
    const parsed = normalizePublicUrl(rawUrl);
    hosted = detectHostedPlatform(parsed);
    const pageRes = await safePublicFetch(parsed.toString(), {}, deps);
    liveFetched = true;
    finalUrl = pageRes.finalUrl;
    let title = extractTagTexts(pageRes.body, "title", 1)[0] ?? "";
    const h1 = extractTagTexts(pageRes.body, "h1", 2).join(" ");
    const h2s = extractTagTexts(pageRes.body, "h2", 6);
    const desc = extractMetaContent(pageRes.body, "description") ?? "";

    if (!brand) {
      brand = sanitizeNoEmDash(
        hosted ? deriveHostedSearchBrand(hosted, `${title} ${desc}`) : inferBrandName(pageRes.body, parsed),
      );
    }

    const extraStopwords = new Set<string>();
    if (hosted) {
      for (const w of HOSTED_CHROME_STOPWORDS) extraStopwords.add(w);
      for (const slug of hosted.slugTokens) {
        extraStopwords.add(slug);
        for (const piece of slug.split(/[-_]/)) {
          if (piece.length >= 3 && !/^(mcp|sdk|cli|api|ads|seo|aeo)$/.test(piece)) {
            extraStopwords.add(piece);
          }
        }
      }
      title = title.replace(/^[^:]+:\s*/, "");
      const hostedSources = [title, desc].filter(Boolean);
      extractedPhrases = extractEntityPhrases(hostedSources, extraStopwords);
      if (extractedPhrases.length < 3) {
        extractedPhrases = extractEntityPhrases([title, desc, ...h2s], extraStopwords);
      }
    } else {
      extractedPhrases = extractEntityPhrases([title, h1, desc, ...h2s], extraStopwords);
    }

    if (!category) {
      category = extractedPhrases.find((p) => p.includes(" ")) ?? extractedPhrases[0] ?? `${brand} software`;
    }
  }

  if (!brand && !category) {
    throw new Error("Provide 'url', 'product_name', or 'category' to build a keyword plan.");
  }
  const cleanBrand = (brand || category).toLowerCase();
  const cleanCat = (category || `${brand} software`).toLowerCase();
  const brandWords = new Set(cleanBrand.split(/\s+/).filter((w) => w.length >= 3));
  const secondary = extractedPhrases
    .filter(
      (p) =>
        p !== cleanCat &&
        p.includes(" ") &&
        !p.includes(cleanBrand) &&
        !p.split(/\s+/).every((w) => brandWords.has(w)),
    )
    .slice(0, 4);

  const dedupe = (items: string[]) => [...new Set(items.map((k) => k.replace(/\s+/g, " ").trim()).filter(Boolean))];

  const brandKeywords = hosted
    ? dedupe([
        cleanBrand,
        `${cleanBrand} docs`,
        `${cleanBrand} setup`,
        `${cleanBrand} github`,
        `${cleanBrand} alternatives`,
      ])
    : dedupe([
        cleanBrand,
        `${cleanBrand} pricing`,
        `${cleanBrand} login`,
        `${cleanBrand} reviews`,
        `${cleanBrand} demo`,
      ]);

  const clusters = [
    {
      ad_group: "01_Brand_Exact",
      intent: "navigational_brand",
      recommended_match_type: "EXACT",
      keywords: brandKeywords,
    },
    {
      ad_group: "02_High_Intent_Commercial",
      intent: "commercial_buying",
      recommended_match_type: "PHRASE",
      keywords: dedupe([
        cleanCat,
        `best ${cleanCat}`,
        appendCategoryNoun(cleanCat, "software"),
        appendCategoryNoun(cleanCat, "tool"),
        `${cleanCat} for ${audience.toLowerCase()}`,
        `${cleanCat} pricing`,
      ]),
    },
    {
      ad_group: "03_Competitor_Alternatives",
      intent: "comparison_switching",
      recommended_match_type: "PHRASE",
      keywords: dedupe(
        competitors.length > 0
          ? competitors.flatMap((comp) => [
              `${comp.toLowerCase()} alternative`,
              `${comp.toLowerCase()} vs ${cleanBrand}`,
              `${comp.toLowerCase()} pricing`,
            ])
          : [
              `${cleanCat} alternatives`,
              `compare ${cleanCat}`,
              `switch ${cleanCat} provider`,
            ],
      ),
    },
    {
      ad_group: "04_Problem_And_Use_Case",
      intent: "solution_discovery",
      recommended_match_type: "PHRASE",
      keywords: dedupe([
        `automate ${cleanCat}`,
        `how to improve ${cleanCat}`,
        `${cleanCat} audit`,
        ...secondary.map((p) => appendCategoryNoun(p, "software")),
        ...secondary.slice(0, 2).map((p) => `best ${p}`),
      ]).slice(0, 8),
    },
  ];

  const negativeKeywordShield = [
    "jobs", "careers", "salary", "internship", "resume", "wikipedia", "definition",
    "meaning", "course", "tutorial", "pdf", "download crack", "free template",
    "reddit login", "support phone number", "stock price",
  ];

  return {
    tool: "plan_search_keywords",
    live_fetch: liveFetched,
    requires_account: false,
    url: finalUrl,
    brand: brand || null,
    ...(hosted ? { repository: hosted.derivedBrand, hosted_platform_note: hosted.note } : {}),
    primary_category: cleanCat,
    extracted_site_phrases: extractedPhrases,
    total_keywords: clusters.reduce((n, c) => n + c.keywords.length, 0),
    clusters,
    negative_keyword_shield: negativeKeywordShield,
    match_type_guidance:
      "Start with EXACT on Brand and PHRASE on High-Intent Commercial and Competitor ad groups; avoid unrestricted BROAD until 30+ verified conversions/month are flowing.",
    web_tool_url: "https://synterai.com/tools/keyword-research",
  };
}

// =============================================================================
// Tool 14: build_media_plan
// =============================================================================

type BusinessModel = "b2b_saas" | "plg_devtool" | "ecommerce" | "consumer_app" | "local_service";

interface ChannelTemplate {
  channel: string;
  sharePct: number;
  role: string;
  benchCpc: number;
  benchCtrPct: number;
  benchCvrPct: number;
}

const MEDIA_MIX_BY_MODEL: Record<BusinessModel, ChannelTemplate[]> = {
  b2b_saas: [
    { channel: "Google Search", sharePct: 45, role: "Capture high-intent commercial & competitor queries", benchCpc: 6.5, benchCtrPct: 4.5, benchCvrPct: 4.0 },
    { channel: "LinkedIn Ads", sharePct: 30, role: "ICP job-title & ABM thought-leader distribution", benchCpc: 8.5, benchCtrPct: 0.75, benchCvrPct: 3.2 },
    { channel: "Meta Retargeting", sharePct: 15, role: "Low-CPM retargeting of pricing & docs visitors", benchCpc: 1.8, benchCtrPct: 1.4, benchCvrPct: 3.5 },
    { channel: "Microsoft / Bing Search", sharePct: 10, role: "Lower-CPC enterprise search capture", benchCpc: 4.2, benchCtrPct: 3.8, benchCvrPct: 3.8 },
  ],
  plg_devtool: [
    { channel: "Google Search", sharePct: 40, role: "Capture high-intent developer & integration queries", benchCpc: 4.8, benchCtrPct: 4.8, benchCvrPct: 5.5 },
    { channel: "Reddit Ads", sharePct: 25, role: "Native technical subreddit targeting (zero-fluff copy)", benchCpc: 1.2, benchCtrPct: 0.9, benchCvrPct: 3.0 },
    { channel: "LinkedIn Ads", sharePct: 20, role: "Engineering & growth leader ABM", benchCpc: 7.5, benchCtrPct: 0.7, benchCvrPct: 2.8 },
    { channel: "X / Retargeting", sharePct: 15, role: "Builder community reach & site-visitor retargeting", benchCpc: 1.5, benchCtrPct: 1.3, benchCvrPct: 3.8 },
  ],
  ecommerce: [
    { channel: "Meta Ads (Advantage+)", sharePct: 45, role: "Primary scalable creative prospecting & retargeting", benchCpc: 1.35, benchCtrPct: 1.6, benchCvrPct: 2.8 },
    { channel: "Google Shopping / Search", sharePct: 35, role: "High-intent SKU & brand capture", benchCpc: 1.6, benchCtrPct: 3.4, benchCvrPct: 3.5 },
    { channel: "TikTok Ads", sharePct: 12, role: "UGC hook testing & incremental reach", benchCpc: 0.95, benchCtrPct: 1.3, benchCvrPct: 2.0 },
    { channel: "Microsoft Shopping", sharePct: 8, role: "Incremental high-AOV search capture", benchCpc: 1.1, benchCtrPct: 2.9, benchCvrPct: 3.2 },
  ],
  consumer_app: [
    { channel: "Meta Ads", sharePct: 40, role: "App install & event-optimized video creative", benchCpc: 1.1, benchCtrPct: 1.5, benchCvrPct: 6.0 },
    { channel: "TikTok Ads", sharePct: 30, role: "Short-form creator UGC testing", benchCpc: 0.85, benchCtrPct: 1.4, benchCvrPct: 5.0 },
    { channel: "Google App / Search", sharePct: 20, role: "High-intent category & store queries", benchCpc: 1.8, benchCtrPct: 4.0, benchCvrPct: 7.5 },
    { channel: "Reddit / Snap", sharePct: 10, role: "Niche interest cohorts", benchCpc: 0.9, benchCtrPct: 1.0, benchCvrPct: 4.0 },
  ],
  local_service: [
    { channel: "Google Search (Local)", sharePct: 60, role: "Immediate local buyer intent ('near me', service queries)", benchCpc: 4.5, benchCtrPct: 5.2, benchCvrPct: 7.0 },
    { channel: "Meta Local Lead Ads", sharePct: 25, role: "Geo-fenced visual offers & retargeting", benchCpc: 1.6, benchCtrPct: 1.5, benchCvrPct: 5.5 },
    { channel: "Microsoft Local Search", sharePct: 15, role: "High-intent local search overflow", benchCpc: 3.0, benchCtrPct: 4.2, benchCvrPct: 6.5 },
  ],
};

export function inferBusinessModel(text: string, rawHtml = ""): BusinessModel {
  const low = text.toLowerCase();
  const htmlLow = rawHtml.toLowerCase();

  const scoreMatches = (source: string, patterns: Array<[RegExp, number]>): number =>
    patterns.reduce((sum, [re, weight]) => sum + (re.test(source) ? weight : 0), 0);

  // Storefront cues require real commerce signals rather than a SaaS page mentioning "Shopify" in an integration list.
  const ecomScore =
    scoreMatches(htmlLow, [
      [/cdn\.shopify\.com|shopify\.shop|woocommerce|bigcommerce/, 5],
      [/\/collections\/|\/cart\b|\/checkout\b/, 3],
    ]) +
    scoreMatches(low, [
      [/\b(add to cart|shopping cart|free shipping|shop now|buy now)\b/, 3],
      [/\b(storefront|apparel|skincare|merchandise|sneakers|jewelry|cosmetics)\b/, 2],
      [/\bshopify\b/, 1],
    ]);

  const devtoolScore = scoreMatches(low, [
    [/\b(mcp|sdk|cli|api|graphql|webhook|oauth)\b/, 3],
    [/\b(developer|developers|engineering teams|devops|kubernetes|github|npm|open-source|open source)\b/, 3],
    [/\b(coding agent|ai agent|ai agents|agentic)\b/, 2],
  ]);

  const saasScore = scoreMatches(low, [
    [/\b(b2b|saas|workspace|workspaces|enterprise|crm|pipeline)\b/, 3],
    [/\b(ad platform|ad platforms|campaigns|roas|attribution|analytics|dashboard)\b/, 2],
    [/\b(book a demo|free trial|pricing|per month|\/mo)\b/, 1],
  ]);

  const localScore = scoreMatches(low, [
    [/\b(book an appointment|near me|dentist|plumbing|hvac|clinic|roofing|chiropractor|local service)\b/, 4],
  ]);

  const consumerAppScore = scoreMatches(low, [
    [/\b(app store|google play|ios app|android app|download the app)\b/, 4],
  ]);

  const candidates: Array<[BusinessModel, number]> = [
    ["plg_devtool", devtoolScore],
    ["b2b_saas", saasScore],
    ["ecommerce", ecomScore],
    ["consumer_app", consumerAppScore],
    ["local_service", localScore],
  ];

  candidates.sort((a, b) => b[1] - a[1]);
  return candidates[0][1] > 0 ? candidates[0][0] : "b2b_saas";
}

export async function runBuildMediaPlan(
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown>> {
  const monthlyBudget = Math.max(500, Number(args.monthly_budget_usd ?? 5000) || 5000);
  const rawUrl = String(args.url ?? args.domain ?? "").trim();
  let brand = sanitizeNoEmDash(String(args.product_name ?? "").trim());
  let model = String(args.business_model ?? "").trim().toLowerCase() as BusinessModel | "";
  const goal = sanitizeNoEmDash(String(args.goal ?? "conversions").trim());
  const acvOrAov = args.acv_usd !== undefined ? Number(args.acv_usd) : null;
  let liveFetched = false;
  let finalUrl: string | null = null;
  let hostedNote: string | null = null;

  if (rawUrl) {
    const parsed = normalizePublicUrl(rawUrl);
    const hosted = detectHostedPlatform(parsed);
    if (hosted) hostedNote = hosted.note;
    const pageRes = await safePublicFetch(parsed.toString(), {}, deps);
    liveFetched = true;
    finalUrl = pageRes.finalUrl;
    if (!brand) brand = sanitizeNoEmDash(inferBrandName(pageRes.body, parsed));
    if (!model) model = inferBusinessModel(stripTags(pageRes.body).slice(0, 6000), pageRes.body);
  }

  const effectiveModel: BusinessModel =
    model && Object.prototype.hasOwnProperty.call(MEDIA_MIX_BY_MODEL, model) ? (model as BusinessModel) : "b2b_saas";

  const mix = MEDIA_MIX_BY_MODEL[effectiveModel];
  const allocations = mix.map((m) => {
    const monthlySpend = Math.round((monthlyBudget * m.sharePct) / 100);
    const dailySpend = Number((monthlySpend / 30).toFixed(2));
    const estClicks = Math.round(monthlySpend / m.benchCpc);
    const estImpressions = Math.round(estClicks / (m.benchCtrPct / 100));
    const estConversions = Math.max(1, Math.round(estClicks * (m.benchCvrPct / 100)));
    const estCpa = Number((monthlySpend / estConversions).toFixed(2));
    const estRevenue = acvOrAov && acvOrAov > 0 ? Math.round(estConversions * acvOrAov) : null;
    return {
      channel: m.channel,
      share_pct: m.sharePct,
      monthly_budget_usd: monthlySpend,
      daily_budget_usd: dailySpend,
      strategic_role: m.role,
      assumptions: { benchmark_cpc_usd: m.benchCpc, benchmark_ctr_pct: m.benchCtrPct, benchmark_cvr_pct: m.benchCvrPct },
      projected_monthly: {
        impressions: estImpressions,
        clicks: estClicks,
        conversions: estConversions,
        cpa_usd: estCpa,
        ...(estRevenue !== null ? { pipeline_or_revenue_usd: estRevenue, roas: Number((estRevenue / monthlySpend).toFixed(2)) } : {}),
      },
    };
  });

  const totalConversions = allocations.reduce((s, a) => s + a.projected_monthly.conversions, 0);
  const blendedCpa = Number((monthlyBudget / Math.max(1, totalConversions)).toFixed(2));
  const brandSlug = slugifyUtm(brand || "brand");

  return {
    tool: "build_media_plan",
    live_fetch: liveFetched,
    requires_account: false,
    url: finalUrl,
    brand: brand || null,
    ...(hostedNote ? { hosted_platform_note: hostedNote } : {}),
    business_model: effectiveModel,
    goal,
    monthly_budget_usd: monthlyBudget,
    daily_budget_usd: Number((monthlyBudget / 30).toFixed(2)),
    estimate_basis: "directional_category_benchmarks_not_forecast",
    projected_totals: {
      monthly_clicks: allocations.reduce((s, a) => s + a.projected_monthly.clicks, 0),
      monthly_conversions: totalConversions,
      blended_cpa_usd: blendedCpa,
    },
    channel_allocations: allocations,
    rollout_phases: [
      { phase: "Days 1-14 (Tracking & High-Intent Core)", focus: "Verify pixels/CAPI via audit_tracking_pixels, launch PAUSED high-intent search + retargeting, enforce negative keyword shields." },
      { phase: "Days 15-45 (Creative & Channel Iteration)", focus: "Prune zero-conversion search terms weekly, rotate 3-5 fresh creative angles, add secondary paid social channel." },
      { phase: "Days 46-90 (Marginal CPA Scaling)", focus: "Shift budget toward lowest marginal CPA channels, introduce lookalike/ABM audiences, connect CRM closed-won conversions." },
    ],
    naming_convention: `${brandSlug}_<channel>_<funnel>_<geo>_<offer>`,
    methodology_note: "Projections use directional category benchmarks, not guaranteed results. Validate conversion tracking before launching live spend.",
    web_tool_url: "https://synterai.com/build-media-plan",
  };
}

// =============================================================================
// Tool 15: calculate_marketing_metrics
// =============================================================================

function normalCdf(z: number): number {
  // Abramowitz & Stegun 7.1.26 rational approximation (accurate to ~1.5e-7)
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-x * x);
  return 0.5 * (1 + sign * y);
}

function parseBoundedNumber(
  raw: unknown,
  field: string,
  opts: { min?: number; gt?: number; max?: number; integer?: boolean } = {},
): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) {
    throw new Error(`Invalid '${field}': must be a finite number.`);
  }
  if (opts.integer && !Number.isInteger(n)) {
    throw new Error(`Invalid '${field}': must be a whole integer.`);
  }
  if (opts.min !== undefined && n < opts.min) {
    throw new Error(`Invalid '${field}': must be >= ${opts.min} (received ${n}).`);
  }
  if (opts.gt !== undefined && n <= opts.gt) {
    throw new Error(`Invalid '${field}': must be > ${opts.gt} (received ${n}).`);
  }
  if (opts.max !== undefined && n > opts.max) {
    throw new Error(`Invalid '${field}': must be <= ${opts.max} (received ${n}).`);
  }
  return n;
}

export async function runCalculateMarketingMetrics(args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const mode = String(args.mode ?? "full").trim().toLowerCase();
  const validModes = new Set(["full", "roas", "cpc_bid", "ab_test"]);
  if (!validModes.has(mode)) {
    throw new Error(`Invalid 'mode': "${mode}". Expected one of: full, roas, cpc_bid, ab_test.`);
  }

  // Strictly validate every provided numeric parameter upfront so impossible inputs never return bogus metrics.
  const adSpendArg = parseBoundedNumber(args.ad_spend_usd, "ad_spend_usd", { min: 0 });
  const revenueArg = parseBoundedNumber(args.revenue_usd, "revenue_usd", { min: 0 });
  const grossMarginArg = parseBoundedNumber(args.gross_margin_pct, "gross_margin_pct", { gt: 0, max: 100 });
  const aovArg = parseBoundedNumber(args.aov_or_ltv_usd, "aov_or_ltv_usd", { min: 0 });
  const cvrArg = parseBoundedNumber(args.conversion_rate_pct, "conversion_rate_pct", { gt: 0, max: 100 });
  const targetRoasArg = parseBoundedNumber(args.target_roas, "target_roas", { gt: 0 });
  const controlVisitorsArg = parseBoundedNumber(args.control_visitors, "control_visitors", { min: 0, integer: true });
  const controlConversionsArg = parseBoundedNumber(args.control_conversions, "control_conversions", { min: 0, integer: true });
  const variantVisitorsArg = parseBoundedNumber(args.variant_visitors, "variant_visitors", { min: 0, integer: true });
  const variantConversionsArg = parseBoundedNumber(args.variant_conversions, "variant_conversions", { min: 0, integer: true });

  if (
    controlConversionsArg !== undefined &&
    (controlVisitorsArg === undefined || controlConversionsArg > controlVisitorsArg)
  ) {
    throw new Error(
      `Invalid 'control_conversions': cannot exceed 'control_visitors' (${controlConversionsArg} > ${controlVisitorsArg ?? 0}).`,
    );
  }
  if (
    variantConversionsArg !== undefined &&
    (variantVisitorsArg === undefined || variantConversionsArg > variantVisitorsArg)
  ) {
    throw new Error(
      `Invalid 'variant_conversions': cannot exceed 'variant_visitors' (${variantConversionsArg} > ${variantVisitorsArg ?? 0}).`,
    );
  }

  const out: Record<string, unknown> = {
    tool: "calculate_marketing_metrics",
    live_fetch: false,
    requires_account: false,
    mode,
  };

  if (mode === "roas" || mode === "full") {
    const adSpend = adSpendArg ?? 0;
    const revenue = revenueArg ?? 0;
    const grossMarginPct = grossMarginArg ?? 70;
    if (mode === "roas" && adSpend <= 0) {
      throw new Error("Invalid 'ad_spend_usd': must be > 0 when mode is 'roas'.");
    }
    if (adSpend > 0) {
      const roas = Number((revenue / adSpend).toFixed(2));
      const breakEvenRoas = Number((100 / grossMarginPct).toFixed(2));
      const netProfit = Number((revenue * (grossMarginPct / 100) - adSpend).toFixed(2));
      out.roas_calculator = {
        ad_spend_usd: adSpend,
        revenue_usd: revenue,
        gross_margin_pct: grossMarginPct,
        roas,
        break_even_roas: breakEvenRoas,
        profitable: roas >= breakEvenRoas,
        estimated_contribution_profit_usd: netProfit,
        web_tool_url: "https://synterai.com/tools/roas-calculator",
      };
    }
  }

  if (mode === "cpc_bid" || mode === "full") {
    const orderValue = aovArg ?? 0;
    const cvrPct = cvrArg ?? 0;
    const targetRoas = targetRoasArg ?? 3;
    const grossMarginPct = grossMarginArg ?? 70;
    if (mode === "cpc_bid" && (orderValue <= 0 || cvrPct <= 0)) {
      throw new Error("Invalid 'cpc_bid' inputs: both 'aov_or_ltv_usd' (> 0) and 'conversion_rate_pct' (0 < pct <= 100) are required.");
    }
    if (orderValue > 0 && cvrPct > 0) {
      const valuePerClick = orderValue * (cvrPct / 100);
      const maxBreakEvenCpc = Number((valuePerClick * (grossMarginPct / 100)).toFixed(2));
      const targetCpc = Number((valuePerClick / targetRoas).toFixed(2));
      const targetCpa = Number((orderValue / targetRoas).toFixed(2));
      out.cpc_bid_calculator = {
        aov_or_ltv_usd: orderValue,
        conversion_rate_pct: cvrPct,
        target_roas: targetRoas,
        revenue_per_click_usd: Number(valuePerClick.toFixed(2)),
        max_break_even_cpc_usd: maxBreakEvenCpc,
        recommended_target_cpc_usd: targetCpc,
        implied_target_cpa_usd: targetCpa,
        web_tool_url: "https://synterai.com/tools/cpc-calculator",
      };
    }
  }

  if (mode === "ab_test" || mode === "full") {
    const vA = controlVisitorsArg ?? 0;
    const cA = controlConversionsArg ?? 0;
    const vB = variantVisitorsArg ?? 0;
    const cB = variantConversionsArg ?? 0;
    if (mode === "ab_test" && (vA <= 0 || vB <= 0)) {
      throw new Error("Invalid 'ab_test' inputs: both 'control_visitors' and 'variant_visitors' must be > 0.");
    }
    if (vA > 0 && vB > 0) {
      const pA = cA / vA;
      const pB = cB / vB;
      const pPool = (cA + cB) / (vA + vB);
      const se = Math.sqrt(pPool * (1 - pPool) * (1 / vA + 1 / vB));
      const z = se > 0 ? (pB - pA) / se : 0;
      const pValue = Number((2 * (1 - normalCdf(Math.abs(z)))).toFixed(5));
      const confidencePct = Number(((1 - pValue) * 100).toFixed(2));
      const liftPct = pA > 0 ? Number((((pB - pA) / pA) * 100).toFixed(2)) : null;
      out.ab_test_calculator = {
        control_rate_pct: Number((pA * 100).toFixed(3)),
        variant_rate_pct: Number((pB * 100).toFixed(3)),
        relative_lift_pct: liftPct,
        z_score: Number(z.toFixed(4)),
        p_value: pValue,
        confidence_pct: confidencePct,
        is_significant_95: pValue < 0.05,
        winner: pValue < 0.05 ? (pB > pA ? "variant" : "control") : "inconclusive",
        web_tool_url: "https://synterai.com/tools/ab-test-calculator",
      };
    }
  }

  if (mode === "full" && !out.roas_calculator && !out.cpc_bid_calculator && !out.ab_test_calculator) {
    throw new Error(
      "Provide inputs for at least one calculator: ROAS (ad_spend_usd, revenue_usd), CPC Bid (aov_or_ltv_usd, conversion_rate_pct), or A/B Test (control_visitors, control_conversions, variant_visitors, variant_conversions).",
    );
  }

  return out;
}

// =============================================================================
// Tool Definitions & Dispatcher Export
// =============================================================================

export const ZERO_ACCOUNT_TOOL_NAMES = new Set([
  "audit_aeo_readiness",
  "generate_llms_txt",
  "generate_jsonld_schema",
  "audit_landing_page_cro",
  "audit_tracking_pixels",
  "extract_brand_kit",
  "generate_ad_copy_kit",
  "build_utm_plan",
  "draft_cold_outbound",
  "check_pr_growth_readiness",
  "run_free_marketing_audit",
  "generate_marketing_report",
  "plan_search_keywords",
  "build_media_plan",
  "calculate_marketing_metrics",
]);

export const ZERO_ACCOUNT_TOOLS: Tool[] = [
  {
    name: "audit_aeo_readiness",
    description:
      "LIVE zero-account Answer Engine Optimization (AEO / GEO) audit for any public website URL or domain. Requires NO Synter API key and NO ad account. Fetches live robots.txt, /llms.txt, /llms-full.txt, and HTML to check AI crawlers (GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot, Google-Extended), JSON-LD schema, and meta tags, returning a 0-100 score and drop-in fixes.",
    annotations: { title: "Audit AEO & AI Search Readiness (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public website URL or domain to audit (e.g. 'https://example.com' or 'example.com')",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "generate_llms_txt",
    description:
      "LIVE zero-account /llms.txt generator for any public domain. Requires NO Synter API key and NO ad account. Fetches the live homepage and /sitemap.xml to output a clean, spec-compliant public/llms.txt file ready to commit.",
    annotations: { title: "Generate /llms.txt (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public website URL or domain",
        },
        brand_name: {
          type: "string",
          description: "Optional brand name override",
        },
        description: {
          type: "string",
          description: "Optional concise brand summary override",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "generate_jsonld_schema",
    description:
      "LIVE zero-account SEO & Schema.org JSON-LD generator. Requires NO Synter API key and NO ad account. Inspects any public page and emits copy-pasteable Organization, SoftwareApplication, and optional FAQPage JSON-LD <script> tags.",
    annotations: { title: "Generate Schema.org JSON-LD (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public webpage URL or domain",
        },
        brand_name: {
          type: "string",
          description: "Optional brand name override",
        },
        description: {
          type: "string",
          description: "Optional description override",
        },
        application_category: {
          type: "string",
          description: "Schema.org applicationCategory (default: 'BusinessApplication')",
        },
        starting_price_usd: {
          type: "number",
          description: "Optional entry price in USD for SoftwareApplication Offer markup",
        },
        faqs: {
          type: "array",
          description: "Optional FAQ pairs ({ question, answer }) to emit an FAQPage JSON-LD block",
          items: {
            type: "object",
            properties: {
              question: { type: "string" },
              answer: { type: "string" },
            },
          },
        },
      },
      required: ["url"],
    },
  },
  {
    name: "audit_landing_page_cro",
    description:
      "LIVE zero-account Landing Page Conversion Rate Optimization (CRO) audit. Requires NO Synter API key and NO ad account. Measures live TTFB, H1 clarity, CTA presence, social proof, pricing cues, mobile viewport, and share metadata, returning a 0-100 CRO score and prioritized fixes.",
    annotations: { title: "Audit Landing Page CRO (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public landing page URL to audit",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "audit_tracking_pixels",
    description:
      "LIVE zero-account website pixel, analytics, and tag audit. Requires NO Synter API key and NO ad account. Scans live HTML for GTM, GA4, Google Ads, Meta Pixel, LinkedIn Insight, Reddit Pixel, TikTok, X, Microsoft UET, PostHog, Mixpanel, Segment, HubSpot, Shopify, and Stripe tags and flags gaps.",
    annotations: { title: "Audit Website Tracking Pixels (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public website URL to scan for marketing and analytics pixels",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "extract_brand_kit",
    description:
      "LIVE zero-account brand kit extractor. Requires NO Synter API key and NO ad account. Fetches a website and primary stylesheet to extract brand name, tagline, hero H1, top hex color palette, font families, favicon/OG image, and social profiles.",
    annotations: { title: "Extract Website Brand Kit (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public website URL or domain",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "generate_ad_copy_kit",
    description:
      "LIVE zero-account multi-channel ad copy generator. Requires NO Synter API key and NO ad account. Extracts positioning from a URL (or accepts product details) and builds character-limit-verified Google Search RSAs (15 headlines <= 30 chars, 4 descriptions <= 90 chars), Meta, LinkedIn, Reddit, and X ad copy.",
    annotations: { title: "Generate Multi-Channel Ad Copy Kit (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Optional public product/landing page URL to ground positioning",
        },
        product_name: {
          type: "string",
          description: "Product or brand name (auto-extracted when url is given)",
        },
        value_prop: {
          type: "string",
          description: "Core value proposition (auto-extracted when url is given)",
        },
        audience: {
          type: "string",
          description: "Target audience (e.g. 'B2B DevOps teams', 'Shopify founders')",
        },
        cta: {
          type: "string",
          description: "Call to action (default: 'Start Free Today')",
        },
      },
    },
  },
  {
    name: "build_utm_plan",
    description:
      "Zero-account UTM taxonomy & click-ID preservation builder. Requires NO Synter API key and NO ad account. Generates normalized lowercase UTM-tagged URLs across channels plus click-ID (gclid, fbclid, rdt_cid, li_fat_id, msclkid, ttclid) capture guidance.",
    annotations: { title: "Build UTM & Attribution Plan (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        base_url: {
          type: "string",
          description: "Destination landing page URL",
        },
        campaign: {
          type: "string",
          description: "Campaign name (normalized to lowercase snake_case)",
        },
        channels: {
          type: "array",
          items: { type: "string" },
          description:
            "Channels to tag (e.g. google_search, meta_paid, linkedin_paid, reddit_paid, microsoft_search, tiktok_paid, x_paid, outbound_email, newsletter, organic_social)",
        },
        content: {
          type: "string",
          description: "Optional utm_content variant slug",
        },
        term: {
          type: "string",
          description: "Optional utm_term keyword slug",
        },
      },
      required: ["base_url", "campaign"],
    },
  },
  {
    name: "draft_cold_outbound",
    description:
      "LIVE zero-account personalized cold outbound sequence drafter. Requires NO Synter API key and NO ad account. Fetches the target prospect's public website for real positioning and tech cues and drafts a 3-touch, plain-text, link-free, deliverability-safe sequence for human review.",
    annotations: { title: "Draft Personalized Cold Outbound (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        target_url: {
          type: "string",
          description: "Target prospect company website URL or domain",
        },
        your_product: {
          type: "string",
          description: "Your product or service name",
        },
        your_value_prop: {
          type: "string",
          description: "Concise value proposition tailored to the target",
        },
        recipient_role: {
          type: "string",
          description: "Target persona/role (default: 'Head of Growth')",
        },
        sender_name: {
          type: "string",
          description: "Sender signature name",
        },
      },
      required: ["target_url", "your_product", "your_value_prop"],
    },
  },
  {
    name: "check_pr_growth_readiness",
    description:
      "LIVE zero-account pre-merge / post-deploy PR Growth Gate. Requires NO Synter API key and NO ad account. Combines live AEO/AI crawler audit, landing page CRO, JSON-LD schema, and tracking pixel checks on any live or preview URL into a single PASS/WARN/FAIL scorecard.",
    annotations: { title: "Check PR Growth Readiness Gate (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Live or staging/preview URL to run the growth readiness gate against",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "run_free_marketing_audit",
    description:
      "LIVE free executive website & marketing readiness audit (A-F grade). Requires NO Synter API key and NO ad account. Runs live AEO/AI search, SEO, landing page CRO, tracking pixel, and brand kit audits in parallel and outputs prioritized P0/P1/P2 fixes plus a shareable Markdown executive report (mirrors synterai.com/free-report).",
    annotations: { title: "Run Free Website & Marketing Audit (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Public website URL or domain to audit",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "generate_marketing_report",
    description:
      "Free executive marketing & cross-channel performance report generator. Requires NO Synter API key and NO ad account. Computes blended and per-channel CTR, CPC, CVR, CPA, ROAS, efficiency rankings, and budget shift recommendations from channel rows and/or a live website audit, returning a clean Markdown report.",
    annotations: { title: "Generate Free Marketing Report (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        title: {
          type: "string",
          description: "Report title (e.g. 'Q1 Growth & Paid Media Review')",
        },
        date_range: {
          type: "string",
          description: "Reporting period label (e.g. 'Last 30 Days')",
        },
        url: {
          type: "string",
          description: "Optional website URL to include live site readiness scores",
        },
        channels: {
          type: "array",
          description: "Optional channel performance rows ({ channel, spend, impressions, clicks, conversions, revenue })",
          items: {
            type: "object",
            properties: {
              channel: { type: "string" },
              spend: { type: "number", minimum: 0 },
              impressions: { type: "number", minimum: 0 },
              clicks: { type: "number", minimum: 0 },
              conversions: { type: "number", minimum: 0 },
              revenue: { type: "number", minimum: 0 },
            },
            required: ["channel", "spend"],
          },
        },
      },
    },
  },
  {
    name: "plan_search_keywords",
    description:
      "LIVE free search keyword planner for Google & Microsoft Ads and SEO. Requires NO Synter API key and NO ad account. Inspects your public URL (or product brief) and outputs intent-clustered keyword groups (Brand, Commercial, Competitor/Alternative, Problem/Use Case), match types, and a starter negative keyword shield (mirrors synterai.com/tools/keyword-research).",
    annotations: { title: "Plan Search Keywords Free (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        url: {
          type: "string",
          description: "Optional public website URL to extract real product/category keywords",
        },
        product_name: {
          type: "string",
          description: "Product or brand name",
        },
        category: {
          type: "string",
          description: "Primary product category (e.g. 'ai ad management', 'zero trust vpn')",
        },
        audience: {
          type: "string",
          description: "Target audience (e.g. 'B2B growth teams', 'DevOps engineers')",
        },
        competitors: {
          type: "array",
          items: { type: "string" },
          description: "Optional competitor names for alternative/comparison clusters",
        },
      },
    },
  },
  {
    name: "build_media_plan",
    description:
      "LIVE free cross-channel media planner & budget forecaster. Requires NO Synter API key and NO ad account. Classifies your site/business model and builds channel allocations across Google, Meta, LinkedIn, Reddit, Microsoft, and TikTok with benchmark CPC/CTR/CVR/CPA/ROAS projections and a 30/60/90-day rollout plan (mirrors synterai.com/build-media-plan).",
    annotations: { title: "Build Free Cross-Channel Media Plan (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        monthly_budget_usd: {
          type: "number",
          minimum: 500,
          default: 5000,
          description: "Target monthly media budget in USD (>= 500, default: 5000)",
        },
        url: {
          type: "string",
          description: "Optional website URL to infer brand and business model live",
        },
        product_name: {
          type: "string",
          description: "Optional brand/product name",
        },
        business_model: {
          type: "string",
          enum: ["b2b_saas", "plg_devtool", "ecommerce", "consumer_app", "local_service"],
          description: "Business model preset (auto-inferred when url is supplied)",
        },
        goal: {
          type: "string",
          description: "Primary goal (e.g. 'signups', 'demos', 'purchases')",
        },
        acv_usd: {
          type: "number",
          exclusiveMinimum: 0,
          description: "Optional ACV or AOV in USD (> 0) for directional benchmark pipeline/ROAS estimates",
        },
      },
    },
  },
  {
    name: "calculate_marketing_metrics",
    description:
      "Free deterministic paid media calculator suite: ROAS & break-even ROAS (requires ad_spend_usd > 0), optimal CPC bid (requires aov_or_ltv_usd > 0 and 0 < conversion_rate_pct <= 100), and two-proportion z-test A/B significance (requires integer visitors > 0 and conversions <= visitors). Requires NO Synter API key and NO ad account.",
    annotations: { title: "Calculate ROAS, CPC Bid & A/B Significance (Zero-Account)", readOnlyHint: true },
    inputSchema: {
      type: "object" as const,
      properties: {
        mode: {
          type: "string",
          enum: ["roas", "cpc_bid", "ab_test", "full"],
          default: "full",
          description: "Calculator mode ('roas', 'cpc_bid', 'ab_test', or 'full'; default: 'full'). In 'full' mode provide inputs for at least one calculator.",
        },
        ad_spend_usd: {
          type: "number",
          minimum: 0,
          description: "Ad spend in USD (>= 0; required > 0 when mode='roas')",
        },
        revenue_usd: {
          type: "number",
          minimum: 0,
          description: "Attributed revenue in USD (>= 0; for roas)",
        },
        gross_margin_pct: {
          type: "number",
          exclusiveMinimum: 0,
          maximum: 100,
          default: 70,
          description: "Gross margin percentage (0 < pct <= 100, default: 70)",
        },
        aov_or_ltv_usd: {
          type: "number",
          minimum: 0,
          description: "AOV or LTV in USD (>= 0; required > 0 when mode='cpc_bid')",
        },
        conversion_rate_pct: {
          type: "number",
          exclusiveMinimum: 0,
          maximum: 100,
          description: "Landing page conversion rate percentage (0 < pct <= 100; required when mode='cpc_bid')",
        },
        target_roas: {
          type: "number",
          exclusiveMinimum: 0,
          default: 3,
          description: "Target ROAS multiple (> 0, default: 3)",
        },
        control_visitors: {
          type: "integer",
          minimum: 0,
          description: "Control sample size (whole integer >= 0; required > 0 when mode='ab_test')",
        },
        control_conversions: {
          type: "integer",
          minimum: 0,
          description: "Control conversions (whole integer, 0 <= control_conversions <= control_visitors)",
        },
        variant_visitors: {
          type: "integer",
          minimum: 0,
          description: "Variant sample size (whole integer >= 0; required > 0 when mode='ab_test')",
        },
        variant_conversions: {
          type: "integer",
          minimum: 0,
          description: "Variant conversions (whole integer, 0 <= variant_conversions <= variant_visitors)",
        },
      },
    },
  },
];

export async function runZeroAccountTool(
  name: string,
  args: Record<string, unknown>,
  deps: FetchDeps = {},
): Promise<Record<string, unknown> | null> {
  switch (name) {
    case "audit_aeo_readiness":
      return runAuditAeoReadiness(args, deps);
    case "generate_llms_txt":
      return runGenerateLlmsTxt(args, deps);
    case "generate_jsonld_schema":
      return runGenerateJsonLdSchema(args, deps);
    case "audit_landing_page_cro":
      return runAuditLandingPageCro(args, deps);
    case "audit_tracking_pixels":
      return runAuditTrackingPixels(args, deps);
    case "extract_brand_kit":
      return runExtractBrandKit(args, deps);
    case "generate_ad_copy_kit":
      return runGenerateAdCopyKit(args, deps);
    case "build_utm_plan":
      return runBuildUtmPlan(args);
    case "draft_cold_outbound":
      return runDraftColdOutbound(args, deps);
    case "check_pr_growth_readiness":
      return runCheckPrGrowthReadiness(args, deps);
    case "run_free_marketing_audit":
      return runFreeMarketingAudit(args, deps);
    case "generate_marketing_report":
      return runGenerateMarketingReport(args, deps);
    case "plan_search_keywords":
      return runPlanSearchKeywords(args, deps);
    case "build_media_plan":
      return runBuildMediaPlan(args, deps);
    case "calculate_marketing_metrics":
      return runCalculateMarketingMetrics(args);
    default:
      return null;
  }
}
