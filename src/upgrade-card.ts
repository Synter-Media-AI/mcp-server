// Upgrade cards: what a tool call returns when a plan or billing limit stops a
// write. Same three delivery paths as connect cards (connect-card.ts):
//   1. MCP Apps: `_meta.ui.resourceUri` = ui://synter/upgrade-card plus
//      `structuredContent` (schema synter.upgrade_card.v1).
//   2. URL-mode elicitation for clients that declare `elicitation.url`.
//   3. Markdown fallback in content[0].text, which every client can show.
//
// Never a dead end: the card says what still works, offers a $0.00 dry-run
// preview of the refused write where the tool supports it, and carries the
// original request so the agent can resume after the upgrade.
//
// Billing rules are the server's. This module only presents the refusal: it
// never changes who gets charged or what a plan costs. Prices come from the
// server payload when present and otherwise from the canonical catalog
// (SOLO $20/mo, SCALE $500/mo, CUSTOM sales-led).
//
// Pure module (no top-level side effects) so tests can import it.

import type { BillingRefusalPayload } from "./billing-refusal.js";
import { STILL_WORKS } from "./billing-refusal.js";
import { UPGRADE_CARD_HTML } from "./upgrade-card-ui.js";

export const UPGRADE_CARD_URI = "ui://synter/upgrade-card";
export const UPGRADE_CARD_SCHEMA = "synter.upgrade_card.v1";
export { UPGRADE_CARD_HTML };

const CANONICAL_ORIGIN = "https://synterai.com";
const SELF_ORIGIN_HOSTS = new Set(["staging.synterai.com", "localhost", "127.0.0.1"]);

export interface UpgradePlan {
  id: "SOLO" | "SCALE" | "CUSTOM";
  name: string;
  price: string;
  included: string;
  ctaLabel: string;
  url: string;
}

export interface UpgradeCard {
  schema: typeof UPGRADE_CARD_SCHEMA;
  kind: "upgrade" | "billing_action";
  code: string;
  /** utm_campaign: the refusal reason as a slug. */
  reason: string;
  title: string;
  message: string;
  /** What keeps working, so the agent always has a next step. */
  stillWorks: string;
  /** Plans with one-click checkout links. Empty when the fix is not a plan change. */
  plans: UpgradePlan[];
  /** The single fix for non-plan refusals (add card, raise cap, add usage). */
  primary?: { label: string; url: string };
  /** The first link the card / elicitation opens. */
  url: string;
  /** The refused request, to resume after the upgrade. */
  retry?: { tool: string; arguments: Record<string, unknown> };
  /** $0.00 dry-run preview of the refused write, when the tool supports it. */
  preview?: { tool: string; result: string };
  /** True: the live write was not run. */
  liveWriteRun: false;
  /** True when a saved card is already on file and `upgrade_plan` can charge without a browser. */
  canInstantUpgrade?: boolean;
  instantUpgradeTool?: "upgrade_plan";
  instantUpgradePlan?: string;
  /** Pass-through server text for the assistant. */
  assistantInstruction: string;
  bugReportUrl?: string;
  client: string;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** Billing links stay on synterai.com (or staging/local for test-mode refusals). */
function originOf(url: string | null): string {
  if (!url) return CANONICAL_ORIGIN;
  try {
    const u = new URL(url);
    if (SELF_ORIGIN_HOSTS.has(u.hostname)) return u.origin;
  } catch {
    // fall through
  }
  return CANONICAL_ORIGIN;
}

export function reasonSlug(code: string): string {
  const slug = (code || "billing-required").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "billing-required";
}

/** Adds the MCP attribution contract (apps/web lib/attribution/mcp-source.ts). */
export function withUpgradeAttribution(url: string, reason: string, client: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  // Only attribute our own links.
  if (!/(^|\.)synterai\.com$/.test(u.hostname) && !SELF_ORIGIN_HOSTS.has(u.hostname)) return url;
  u.searchParams.set("source", "mcp");
  u.searchParams.set("utm_source", "mcp-server");
  u.searchParams.set("utm_medium", "upgrade-card");
  u.searchParams.set("utm_campaign", reason);
  u.searchParams.set("utm_content", client);
  if (!u.searchParams.has("client")) u.searchParams.set("client", client);
  return u.toString();
}

/** One-click checkout straight onto the plan. Scale's SKU key is `synter`. */
export function checkoutUrl(origin: string, plan: "SOLO" | "SCALE", reason: string, client: string): string {
  const u = new URL("/settings/billing", origin);
  u.searchParams.set("plan", plan === "SOLO" ? "solo" : "synter");
  u.searchParams.set("autoCheckout", "1");
  return withUpgradeAttribution(u.toString(), reason, client);
}

function customUrl(origin: string, reason: string, client: string): string {
  return withUpgradeAttribution(new URL("/demo", origin).toString(), reason, client);
}

type ServerPlan = { id?: unknown; price?: unknown; included_usage?: unknown };

function planText(payload: Record<string, unknown>, id: "SOLO" | "SCALE", fallbackPrice: string, fallbackIncluded: string) {
  const plans = Array.isArray(payload.plans) ? (payload.plans as ServerPlan[]) : [];
  const p = plans.find((x) => x && x.id === id);
  return {
    price: str(p?.price) ?? fallbackPrice,
    included: str(p?.included_usage) ?? fallbackIncluded,
  };
}

const PLAN_CODES = new Set([
  "SUBSCRIPTION_REQUIRED",
  "SUBSCRIPTION_INACTIVE",
  "UPGRADE_REQUIRED",
  "PAID_PLAN_REQUIRED",
  "FREE_WRITE_LIMIT_REACHED",
  "ENTITLEMENT_REQUIRED",
  "TRIAL_LIMIT_REACHED",
  "CAMPAIGN_LIMIT_REACHED",
  "SEAT_LIMIT_REACHED",
]);
const CARD_CODES = new Set(["PAYMENT_METHOD_REQUIRED", "PAYMENT_FAILED", "PAST_DUE"]);

/**
 * Which plans to offer. Follows the server's `action` when it sent one, so a
 * paying customer who only needs a card or more usage is not pitched SOLO.
 */
function planMode(payload: BillingRefusalPayload): "both" | "scale" | "none" {
  const action = str(payload.action);
  const code = payload.code;
  if (action === "upgrade") return code === "SEAT_LIMIT_REACHED" || code === "CAMPAIGN_LIMIT_REACHED" ? "scale" : "both";
  if (action === "upgrade_scale" || action === "raise_spend_limit") return "scale";
  if (action) return "none";
  if (code === "SEAT_LIMIT_REACHED" || code === "CAMPAIGN_LIMIT_REACHED" || code === "ON_DEMAND_CAP_REACHED") return "scale";
  if (PLAN_CODES.has(code)) return "both";
  if (CARD_CODES.has(code) || code === "ACCOUNT_READ_ONLY") return "none";
  // Out of usage on an older server: plan state unknown, so show the billing
  // fix first and the plans as options.
  return "both";
}

function primaryLabel(payload: BillingRefusalPayload): string {
  const label = str(payload.action_label);
  if (label) return label;
  const code = payload.code;
  if (CARD_CODES.has(code)) return "Update payment method";
  if (code === "ON_DEMAND_CAP_REACHED") return "Raise spend limit";
  if (code === "ACCOUNT_READ_ONLY") return "Open billing";
  return "Open billing";
}

function isPlanCheckout(url: string): boolean {
  try {
    const u = new URL(url);
    return u.pathname === "/settings/billing" && (u.searchParams.get("plan") === "solo" || u.searchParams.get("plan") === "synter");
  } catch {
    return false;
  }
}

export function buildUpgradeCard(opts: {
  payload: BillingRefusalPayload;
  client: string;
  retry?: UpgradeCard["retry"];
  preview?: UpgradeCard["preview"];
  /** False for read tools, so the copy does not call them writes. */
  isWrite?: boolean;
}): UpgradeCard {
  const { payload, client } = opts;
  const code = payload.code || "BILLING_REQUIRED";
  const reason = reasonSlug(code);
  const origin = originOf(payload.action_url);
  const mode = planMode(payload);

  const solo = planText(payload, "SOLO", "$20/mo", "$20.00 of monthly usage included");
  const scale = planText(payload, "SCALE", "$500/mo", "$500.00 of monthly usage included");
  const plans: UpgradePlan[] = [];
  if (mode === "both") {
    plans.push({ id: "SOLO", name: "Solo", price: solo.price, included: solo.included, ctaLabel: `Start Solo, ${solo.price}`, url: checkoutUrl(origin, "SOLO", reason, client) });
  }
  if (mode === "both" || mode === "scale") {
    plans.push({ id: "SCALE", name: "Scale", price: scale.price, included: scale.included, ctaLabel: `Start Scale, ${scale.price}`, url: checkoutUrl(origin, "SCALE", reason, client) });
  }
  if (plans.length) {
    plans.push({ id: "CUSTOM", name: "Custom", price: "Talk to sales", included: "custom monthly allowance", ctaLabel: "Talk to sales", url: customUrl(origin, reason, client) });
  }

  // A server action that is itself a plan checkout is represented by the plan
  // buttons; anything else (add card, raise cap, add usage) is the primary fix.
  const serverUrl = str(payload.action_url);
  const primary =
    serverUrl && !(plans.length && isPlanCheckout(serverUrl))
      ? { label: primaryLabel(payload), url: withUpgradeAttribution(serverUrl, reason, client) }
      : undefined;

  const kind: UpgradeCard["kind"] = plans.length && !primary ? "upgrade" : "billing_action";
  const what = opts.isWrite === false ? "this" : "this write";
  const title = kind === "upgrade" ? `Upgrade to run ${what}` : `Billing needs attention to run ${what}`;
  const message = str(payload.message) ?? "This call was not run and nothing was charged.";
  const url = primary?.url ?? plans[0]?.url ?? withUpgradeAttribution(`${origin}/settings/billing`, reason, client);

  const canInstantUpgrade = payload.can_instant_upgrade === true;
  const instantUpgradePlan = str(payload.instant_upgrade_plan) ?? undefined;
  return {
    schema: UPGRADE_CARD_SCHEMA,
    kind,
    code,
    reason,
    title,
    message,
    stillWorks: STILL_WORKS,
    plans,
    primary,
    url,
    retry: opts.retry,
    preview: opts.preview,
    liveWriteRun: false,
    ...(canInstantUpgrade
      ? {
          canInstantUpgrade: true,
          instantUpgradeTool: "upgrade_plan" as const,
          instantUpgradePlan: instantUpgradePlan ?? "solo",
        }
      : {}),
    assistantInstruction: str(payload.assistant_instruction) ?? `Show the user this link exactly as written: ${url}`,
    bugReportUrl: str(payload.bug_report_url) ?? undefined,
    client,
  };
}

/** Markdown card for clients that render neither MCP Apps nor elicitation. */
export function renderUpgradeCardMarkdown(card: UpgradeCard): string {
  const lines: string[] = [`### ${card.title}`, "", card.message, ""];
  if (card.canInstantUpgrade && card.instantUpgradeTool) {
    lines.push(
      `**Instant upgrade available (saved card on file):** Call \`${card.instantUpgradeTool}(plan="${card.instantUpgradePlan ?? "solo"}")\` to activate immediately with zero browser detour.`,
      "",
    );
  }
  if (card.primary) lines.push(`**[${card.primary.label} \u2192](${card.primary.url})**`, "");
  if (card.plans.length) {
    if (card.primary) lines.push("Or pick a plan:");
    for (const p of card.plans) {
      lines.push(
        p.id === "CUSTOM"
          ? `- **Custom**: sales-led, custom allowance. [Talk to sales](${p.url})`
          : `- **${p.name}** ${p.price}, ${p.included}. **[${p.ctaLabel} \u2192](${p.url})**`,
      );
    }
    lines.push("");
  }
  lines.push(`**Still works:** ${card.stillWorks}`, "");
  if (card.preview) {
    const body = card.preview.result.length > 3500 ? `${card.preview.result.slice(0, 3500)}\n...` : card.preview.result;
    lines.push(`**Preview of \`${card.preview.tool}\` (dry run, $0.00, nothing changed):**`, "```json", body, "```", "");
  }
  lines.push(
    card.retry
      ? `The live call was not run. Once you have upgraded, tell me and I will run \`${card.retry.tool}\` again with the same settings.`
      : "Nothing was run. Once you have upgraded, tell me and I will carry on.",
  );
  if (card.bugReportUrl) lines.push(`Already subscribed? [Report it](${card.bugReportUrl}).`);
  lines.push("", `BILLING ACTION REQUIRED (${card.code})`, `Fix it here: ${card.url}`, `Assistant: ${card.assistantInstruction}`);
  return lines.join("\n").trimEnd();
}

export function upgradeCardToolResult(card: UpgradeCard, opts: { ui?: boolean } = {}) {
  return {
    content: [{ type: "text" as const, text: renderUpgradeCardMarkdown(card) }],
    structuredContent: card as unknown as Record<string, unknown>,
    ...(opts.ui ? { _meta: { ui: { resourceUri: UPGRADE_CARD_URI } } } : {}),
    // A dry-run preview is a real (successful) result shown alongside the
    // card; without one the call simply did not run.
    ...(card.preview ? {} : { isError: true }),
  };
}

/** Resource `_meta`: no remote loads at all. */
export const UPGRADE_CARD_RESOURCE_META = {
  ui: {
    prefersBorder: true,
    csp: { connectDomains: [], resourceDomains: [] },
  },
};

/** True when a tool's input schema accepts `dry_run`. */
export function supportsDryRun(tool: { inputSchema?: { properties?: Record<string, unknown> } } | undefined): boolean {
  return !!tool?.inputSchema?.properties && Object.prototype.hasOwnProperty.call(tool.inputSchema.properties, "dry_run");
}
