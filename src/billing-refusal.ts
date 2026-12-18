/**
 * Billing refusals the Synter API returns (402 / INSUFFICIENT_CREDITS /
 * ON_DEMAND_CAP_REACHED / USAGE_BILLING_SETUP_REQUIRED / PAYMENT_METHOD_REQUIRED
 * / ACCOUNT_READ_ONLY / plan gates) are turned into a tool result the model
 * relays to the user: what is blocked, why, the exact fix link, and an
 * instruction to show that link. Before this, a 402 either threw a bare
 * "Error: INSUFFICIENT_CREDITS" or returned legacy `/sign-up?plan=developer`
 * links buried in JSON.
 *
 * The server (apps/web lib/billing/mcp-billing-refusal.ts) already sends the
 * full payload; this module prefers it verbatim and only builds a fallback
 * for older API deployments.
 */

export const BILLING_REFUSAL_CODES = new Set([
  "INSUFFICIENT_CREDITS",
  "USAGE_BILLING_SETUP_REQUIRED",
  "ON_DEMAND_CAP_REACHED",
  "PAYMENT_METHOD_REQUIRED",
  "PAYMENT_FAILED",
  "PAST_DUE",
  "ACCOUNT_READ_ONLY",
  "SUBSCRIPTION_REQUIRED",
  "SUBSCRIPTION_INACTIVE",
  "UPGRADE_REQUIRED",
  "PAID_PLAN_REQUIRED",
  "ENTITLEMENT_REQUIRED",
  "TRIAL_LIMIT_REACHED",
  "CAMPAIGN_LIMIT_REACHED",
  "SEAT_LIMIT_REACHED",
]);

export interface BillingRefusalPayload extends Record<string, unknown> {
  code: string;
  message: string;
  action_url: string;
  assistant_instruction: string;
}

const CANONICAL_ORIGIN = "https://synterai.com";

/** Plan line, matching the server catalog (apps/web lib/billing/canonical-plans.ts). */
export const PLAN_LINE =
  "SOLO is $20/mo ($20.00 of monthly usage included); SCALE is $500/mo ($500.00 included); CUSTOM is sales-led.";

/** What keeps working while a write is refused. Never a dead end. */
export const STILL_WORKS =
  "Reads, reporting, audits, list and get tools keep working, and any write tool previews at $0.00 with dry_run: true.";

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

/** Billing links live on the web app origin; API overrides keep staging local. */
function billingOrigin(apiUrl: string): string {
  try {
    const url = new URL(apiUrl);
    if (
      url.hostname === "staging.synterai.com" ||
      url.hostname === "staging.syntermedia.ai" ||
      url.hostname === "localhost"
    ) {
      return url.origin;
    }
  } catch {
    // fall through
  }
  return CANONICAL_ORIGIN;
}

/**
 * Returns the refusal payload when an API response is a billing refusal,
 * otherwise null (the caller keeps its normal error handling).
 */
export function billingRefusalFromResponse(
  status: number,
  data: Record<string, unknown> | null | undefined,
  apiUrl: string,
): BillingRefusalPayload | null {
  const body = data ?? {};
  const code = str(body.code) ?? str(body.error) ?? "";
  const isBilling =
    body.billing_refusal === true || status === 402 || BILLING_REFUSAL_CODES.has(code);
  if (!isBilling) return null;

  const serverUrl = str(body.action_url) ?? str(body.upgradeUrl);
  const serverMessage = str(body.message);
  if (body.billing_refusal === true && serverUrl && serverMessage) {
    return {
      ...body,
      code: code || "BILLING_REQUIRED",
      message: serverMessage,
      action_url: serverUrl,
      assistant_instruction:
        str(body.assistant_instruction) ??
        `Show the user this link exactly as written so they can fix billing: ${serverUrl}`,
    };
  }

  // Older API deployment: build a usable prompt from what we have. Mirrors
  // apps/web lib/billing/mcp-billing-refusal.ts: plan gates go straight to
  // SOLO checkout, card problems to the add-card page, the spend cap to spend
  // management. Out-of-usage stays on Billing because only the server knows
  // whether the workspace already has a plan (a SCALE customer must never be
  // pushed to SOLO).
  const origin = billingOrigin(apiUrl);
  const billing = `${origin}/settings/billing?source=mcp`;
  const card = `${origin}/settings/billing?setup=payment&source=mcp`;
  const soloCheckout = `${origin}/settings/billing?plan=solo&autoCheckout=1&source=mcp`;
  const isCard = code === "PAYMENT_METHOD_REQUIRED" || code === "PAYMENT_FAILED" || code === "PAST_DUE";
  const isCap = code === "ON_DEMAND_CAP_REACHED";
  const isUsage = code === "INSUFFICIENT_CREDITS" || code === "USAGE_BILLING_SETUP_REQUIRED" || code === "";
  const isHold = code === "ACCOUNT_READ_ONLY";
  const actionUrl = isCard
    ? card
    : isCap
      ? `${origin}/settings/billing?section=spend-management&source=mcp`
      : isUsage || isHold
        ? billing
        : soloCheckout;
  const why = isCard
    ? "the card on file needs attention"
    : isCap
      ? "this workspace reached the spend limit it set for this billing period"
      : isUsage
        ? "this workspace has used its included usage"
        : isHold
          ? "this workspace is read-only until billing is resolved"
          : "live writes need an active SOLO, SCALE or CUSTOM plan";
  const message = `This call was not run and nothing was charged: ${why}. ${PLAN_LINE} Synter charges 0% of ad spend. ${STILL_WORKS} Continue here: ${actionUrl}`;
  return {
    ...body,
    success: false,
    code: code || "BILLING_REQUIRED",
    billing_refusal: true,
    message,
    action_url: actionUrl,
    assistant_instruction: `Tell the user this call is blocked for billing and show them this link exactly as written so they can fix it: ${actionUrl}. Do not retry automatically; offer to run it again once they confirm it's done.`,
  };
}

/** Thrown by API helpers so the tool handler can return a relayable result. */
export class BillingRefusalError extends Error {
  readonly payload: BillingRefusalPayload;
  constructor(payload: BillingRefusalPayload) {
    super(payload.message);
    this.name = "BillingRefusalError";
    this.payload = payload;
  }
}

/** Text block the model reads first: message, link, instruction, then JSON. */
export function formatBillingRefusalText(payload: BillingRefusalPayload): string {
  return [
    `BILLING ACTION REQUIRED (${payload.code})`,
    payload.message,
    `Fix it here: ${payload.action_url}`,
    `Assistant: ${payload.assistant_instruction}`,
    "",
    JSON.stringify(payload, null, 2),
  ].join("\n");
}

/**
 * SYN-8743: non-billing structured refusals (scope gates, safety-gate blocks)
 * carry their explanation under `reason`/`message` plus `code`,
 * `required_scope`, `remedy` and `audit_id`. Compose everything present into
 * one thrown-error string so a blocked write surfaces what happened and how
 * to fix it, instead of a bare "API error: 403".
 */
export function refusalDetailMessage(
  status: number,
  data: Record<string, unknown> | null | undefined,
  fallback: string,
): string {
  const body = data ?? {};
  const parts: string[] = [];
  const reason = str(body.reason) ?? str(body.message) ?? str(body.error);
  if (reason) parts.push(reason);
  const code = str(body.code) ?? str(body.error);
  if (code && code !== reason) parts.push(`(code: ${code})`);
  const scope = str(body.required_scope);
  if (scope) parts.push(`(requires scope: ${scope})`);
  const remedy = str(body.remedy);
  if (remedy) parts.push(`(fix: ${remedy})`);
  const audit = str(body.audit_id);
  if (audit) parts.push(`(audit: ${audit})`);
  return parts.length ? `${parts.join(" ")} [HTTP ${status}]` : fallback;
}
