// Read-only campaign data sent to MCP Apps and the Markdown fallback.
// The same projection feeds both text and interactive clients.
type Row = Record<string, unknown>;
const sections = {
  "Delivery & budget":
    "status effective_status serving_statuses objective type campaign_group_id budget daily_budget effective_daily_budget ad_group_lifetime_budget lifetime_budget total_budget spend_cap budget_level bidding_strategy bid_strategy cost_type optimization_target_type pacing_strategy start_date end_date run_schedule",
  "Targeting & exclusions":
    "locations languages placements targeting raw_targeting excluded_audiences exclusions audience_expansion_enabled offsite_delivery_enabled",
  "Ad groups & ads":
    "active_ad_groups ad_groups ad_sets ads creatives creative_selection destination_url",
  "Conversions & tracking":
    "attached_conversions attached_conversions_complete conversion_event attribution_window tracking_status verification_status",
  Measurement:
    "date_range spend cost impressions clicks ctr conversions cpc cpm cpa roas",
};
const nested = new Set([
  "ad_group_id",
  "ad_id",
  "adset_id",
  "amount",
  "and",
  "audiences",
  "bid_cap",
  "bid_strategy",
  "campaign_id",
  "companies",
  "conversion_action_id",
  "conversion_method",
  "countries",
  "creative_id",
  "cta",
  "currency",
  "daily_budget",
  "destination_url",
  "devices",
  "enabled",
  "end",
  "end_date",
  "exclude",
  "excluded_audiences",
  "format",
  "headline",
  "include",
  "industries",
  "is_serving",
  "job_functions",
  "languages",
  "lifetime_budget",
  "locations",
  "name",
  "optimization_goal",
  "or",
  "placements",
  "review_status",
  "segments",
  "start",
  "start_date",
  "status",
  "type",
]);
const object = (x: unknown): Row =>
  x && typeof x === "object" && !Array.isArray(x) ? (x as Row) : {};

function id(value: unknown) {
  if (typeof value !== "string" && !Number.isSafeInteger(value)) return "";
  const text = String(value);
  return /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(text) ? text : "";
}

function bounded(text: string) {
  return text.length <= 650 ? text : text.slice(0, 620) + "… More in source";
}

function value(
  key: string,
  input: unknown,
  clean: (s: string) => string,
  depth = 0,
): string {
  if (depth > 8 || input == null) return "";
  if (key === "destination_url") {
    if (typeof input !== "string" || /[\s\\\u0000-\u001f\u007f]/.test(input))
      return "";
    try {
      const url = new URL(input);
      if (
        url.protocol !== "https:" ||
        !/^https:\/\/[^/?#]/i.test(input) ||
        // Only DNS names with an alphabetic or punycode suffix are displayed.
        // Exclude every IP literal, including normalized IPv4 and IPv6.
        !/^(?:[a-z0-9-]{1,63}\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i.test(
          url.hostname,
        ) ||
        /(?:^|\.)(?:localhost|local|internal)\.?$/i.test(url.hostname) ||
        url.username ||
        url.password
      )
        return "";
      // Display inert host and path labels. No navigable or auto-linked URL.
      return clean("Host " + url.host + " · Path " + url.pathname).slice(
        0,
        300,
      );
    } catch {
      return "";
    }
  }
  if (Array.isArray(input)) {
    const parts = input
      .slice(0, 12)
      .map((item) => value(key, item, clean, depth + 1))
      .filter(Boolean);
    if (input.length > 12) parts.push("More in source");
    return bounded(parts.join(" · "));
  }
  if (typeof input === "object") {
    const parts = [];
    for (const [k, item] of Object.entries(input).slice(0, 40)) {
      if (!nested.has(k) && !/^urn:li:adTargetingFacet:[a-zA-Z]+$/.test(k))
        continue;
      const text = value(k, item, clean, depth + 1);
      if (text) parts.push(k.replaceAll("_", " ") + " = " + text);
    }
    if (Object.keys(input).length > 40) parts.push("More in source");
    return bounded(parts.join(", "));
  }
  if (typeof input === "boolean") return input ? "Yes" : "No";
  const text = String(input).trim().replace(/\s+/g, " ").slice(0, 300);
  return /https?:\/\/|@|\b(?:bearer|(?:access[_ -]?)?token|password|secret|api[_ -]?key)(?:\b|_)/i.test(
    text,
  )
    ? ""
    : clean(text);
}

function unique(sources: Row[], keys: string[], normalize = (s: string) => s) {
  const values = new Set(
    sources.flatMap((obj) =>
      keys.filter((k) => obj[k] != null).map((k) => normalize(id(obj[k]))),
    ),
  );
  return values.size === 1 ? [...values][0] : "";
}

export const moneyKeys = new Set(
  "budget daily_budget effective_daily_budget ad_group_lifetime_budget lifetime_budget total_budget spend_cap spend cost cpc cpm cpa".split(
    " ",
  ),
);
export const measures = new Set(sections.Measurement.split(" ").slice(1));
type Money = (amount: number, currency: string) => string;
function numeric(x: unknown) {
  if (
    typeof x !== "number" &&
    !(typeof x === "string" && /^\d+(?:\.\d+)?$/.test(x.trim()))
  )
    return null;
  return Number.isFinite(Number(x)) && Number(x) >= 0 ? Number(x) : null;
}
function metric(row: Row, key: string, currency: string, money: Money) {
  // Some providers send zero CPA for zero conversions. This is undefined.
  if (key === "cpa" && numeric(row.conversions) === 0) return "";
  if (key === "cpc" && numeric(row.clicks) === 0) return "";
  if ((key === "cpm" || key === "ctr") && numeric(row.impressions) === 0)
    return "";
  let raw = row[key];
  if (key === "ctr") {
    const clicks = numeric(row.clicks),
      impressions = numeric(row.impressions);
    if (impressions && clicks !== null)
      return ((100 * clicks) / impressions).toFixed(2) + "%";
    const rate = object(raw);
    if (raw !== null && typeof raw === "object") raw = rate.value;
    const explicit = typeof raw === "string" && raw.endsWith("%");
    const n = numeric(explicit ? String(raw).slice(0, -1) : raw);
    const unit =
      rate.unit ?? row.ctr_unit ?? (explicit ? "percent" : undefined);
    if (explicit && unit === "ratio") return "";
    if (rate.unit != null && row.ctr_unit != null && rate.unit !== row.ctr_unit)
      return "";
    if (
      n === null ||
      (unit !== "percent" && unit !== "percentage_points" && unit !== "ratio")
    )
      return "";
    return (n * (unit === "ratio" ? 100 : 1)).toFixed(2) + "%";
  }
  if (moneyKeys.has(key)) {
    const amount = object(raw);
    if (typeof amount.currency === "string") currency = amount.currency;
    if (typeof raw === "object" && raw !== null) raw = amount.amount;
    if (raw == null) {
      const micros = numeric(
        amount.amount_micros ??
          amount.micros ??
          row[key + "_micro"] ??
          row[key + "_micros"],
      );
      if (micros !== null) raw = micros / 1_000_000;
    }
  }
  const n = numeric(raw);
  if (n === null) return "";
  if (moneyKeys.has(key)) return money(n, currency);
  if (key === "roas")
    return (
      n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }) + "×"
    );
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

// Remove foreign children before the generic table or detail panels see the row.
export function normalizeAccountId(platform: string, value: string) {
  return platform === "META" ? value.replace(/^act_/, "") : value;
}

export function scopeCampaignRows(
  collection: unknown[],
  input: unknown,
  args: Row,
) {
  const source = object(input);
  return collection.map((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
    const row = { ...object(raw) };
    const campaign = unique([row], ["id", "campaign_id"]);
    const platform = unique([args, source, row], ["platform"], (s) =>
      s.toUpperCase().replace(/_ADS$/, ""),
    );
    const normalize = (s: string) => normalizeAccountId(platform, s);
    const accountKeys = ["account_id", "customer_id", "ad_account_id"];
    const account = unique([args, source, row], accountKeys, normalize);
    // Discard the entire child on ambiguity. Never rewrite a partial targeting rule.
    const matches = (item: unknown, depth = 0): boolean => {
      if (depth > 10) return false;
      if (item === null || typeof item !== "object") return true;
      const child = object(item);
      if (
        child.campaign_id != null &&
        (!campaign || id(child.campaign_id) !== campaign)
      )
        return false;
      for (const key of accountKeys) {
        if (
          child[key] != null &&
          (!account || normalize(id(child[key])) !== account)
        )
          return false;
      }
      return Object.values(item).every((value) => matches(value, depth + 1));
    };
    // Campaign summaries can be previewed without a verified account.
    // Do not attach child inventories to a request-only hint.
    const reported = unique([source, row], accountKeys, normalize);
    if (!reported || reported !== account) {
      for (const key of [
        "ads",
        "ad_sets",
        "ad_groups",
        "creatives",
        "attached_conversions",
      ])
        delete row[key];
    }
    for (const [key, value] of Object.entries(row)) {
      if (Array.isArray(value))
        row[key] = value.filter((item) => matches(item));
      else if (!matches(value)) delete row[key];
    }
    return row;
  });
}

export function campaignPanels(
  collection: unknown[],
  input: unknown,
  args: Row,
  demo: boolean,
  money: Money,
  clean: (s: string) => string,
) {
  const source = object(input);
  if (source.success === false || source.error) return [];
  const panels = [];
  for (const item of collection.slice(0, 12)) {
    const row = object(item);
    const levels = [args, source, row];
    const platform = unique(levels, ["platform"], (s) =>
      s.toUpperCase().replace(/_ADS$/, ""),
    );
    const identity = unique([row], ["id", "campaign_id"]);
    if (!identity || !/^[A-Z][A-Z0-9_]{0,48}$/.test(platform)) continue;
    const keys = ["account_id", "customer_id", "ad_account_id"];
    const normalize = (s: string) => normalizeAccountId(platform, s);
    const unconfirmed = ![row, source].some((o) =>
      keys.some((k) => o[k] != null),
    );
    // Request-only hints are displayed in a preview. Confirmed rows must
    // agree with every account identifier supplied in the request and result.
    let account: string;
    if (unconfirmed) {
      account = unique([args], keys, normalize);
    } else {
      account = unique(levels, keys, normalize);
      if (!account) continue;
    }
    const code =
      row.currency ||
      row.currency_code ||
      (row.mixed_currency || source.mixed_currency ? "" : source.currency);
    const currency =
      typeof code === "string" && /^[A-Z]{3}$/.test(code) ? code : "";
    const groups: Record<string, Record<string, string>> = {};
    for (const [heading, keys] of Object.entries(sections)) {
      const group: Record<string, string> = {};
      for (const key of keys.split(" ")) {
        const raw =
          row[key] ?? (key === "date_range" ? source[key] : undefined);
        if (
          measures.has(key) &&
          (source.analytics_complete === false || source.no_analytics)
        )
          continue;
        const text =
          measures.has(key) || moneyKeys.has(key)
            ? metric(row, key, currency, money)
            : value(key, raw, clean);
        if (text) group[key] = text;
      }
      groups[heading] = group;
    }
    // An effective budget may be inherited. Only the configured campaign
    // amount can support a draft, subject to a fresh ownership check.
    const dailyCurrency = object(row.daily_budget).currency ?? currency;
    const delivery = groups["Delivery & budget"];
    const canDraftBudget = Boolean(
      currency &&
      dailyCurrency === currency &&
      delivery.daily_budget &&
      !/group|shared|set/i.test(delivery.budget_level ?? ""),
    );
    panels.push({
      canDraftBudget,
      platform,
      account,
      id: identity,
      name: value("name", row.name || row.campaign_name, clean) || identity,
      currency,
      sections: groups,
      ...(unconfirmed ? { unconfirmed: true } : {}),
      preview: Boolean(unconfirmed || demo || source.demo || source.sandbox),
    });
  }
  return panels;
}
