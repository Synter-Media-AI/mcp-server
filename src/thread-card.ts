// This snapshot travels as Markdown in text hosts and as data in MCP Apps.
// Keep the hosted adapter in services/thread_card.py in sync via the wire fixtures.
export const THREAD_CARD_URI = "ui://synter/thread-result";
export const THREAD_CARD_KEY = "synter/thread-card";

const REDACTED = "[REDACTED]";
const URL_SECRET_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/(https?:\/\/)([^/\s:@]+):([^/\s@]+)@/g, `$1$2:${REDACTED}@`],
  [
    /\b(authorization\s*[:=]?\s*bearer|authorization|bearer)\s*[:=]?\s+\S+/gi,
    `$1 ${REDACTED}`,
  ],
  [/\bsyn_[A-Za-z0-9_\-]{6,}/g, REDACTED],
  [/\bgh[pousr]_[A-Za-z0-9_.\-]{16,}/g, REDACTED],
  [/\bgithub_pat_[A-Za-z0-9_.\-]{16,}/g, REDACTED],
  [/\bxox[baprs]-[A-Za-z0-9-]{8,}/g, REDACTED],
  [/\blin_api_[A-Za-z0-9]{16,}/g, REDACTED],
  [/\bsk-(?:ant-|live-|test-)?[A-Za-z0-9_\-]{12,}/g, REDACTED],
  [/\bsk_(?:live|test)_[A-Za-z0-9_\-]{12,}/g, REDACTED],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, REDACTED],
  [/\bya29\.[A-Za-z0-9_.\-]{16,}/g, REDACTED],
  [/\b1\/\/[A-Za-z0-9_\-]{20,}/g, REDACTED],
  [/\bEAA[A-Za-z0-9]{20,}/g, REDACTED],
  [/\beyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}/g, REDACTED],
  [
    /([?&;]|\b)(password|passwd|access_token|refresh_token|id_token|client_secret|developer_token|api_key|secret|token|key|sig|signature)\s*=\s*[^&\s'"#<>]+/gi,
    `$1$2=${REDACTED}`,
  ],
];

function cleanStr(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function redactUrlText(value: unknown): string | null {
  const text = cleanStr(value);
  if (!text) return null;
  let out = text;
  for (const [pattern, replacement] of URL_SECRET_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out.trim() || null;
}

type Obj = Record<string, unknown>;
const object = (v: unknown): Obj =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
const scalar = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v)
    ? String(v)
    : typeof v === "string"
      ? v.slice(0, 4096).replace(/\s+/g, " ").trim().slice(0, 180)
      : "";
const contextKeys = [
  "workspace_id",
  "organization_id",
  "account_id",
  "platform",
  "date_range",
  "date_from",
  "date_to",
  "customer_id",
  "currency",
];
const columns = [
  "date",
  "day",
  "label",
  "series",
  "unit",
  "name",
  "title",
  "campaign_name",
  "platform",
  "channel",
  "status",
  "state",
  "text",
  "caption",
  "scheduled_at",
  "script_name",
  "reason",
  "source",
  "target",
  "from",
  "to",
  "x",
  "y",
  "message",
  "summary",
  "currency",
  "spend",
  "clicks",
  "impressions",
  "conversions",
  "value",
  "count",
  "engagements",
  "reach",
  "id",
  "campaign_id",
  "approval_id",
  "audit_id",
  "post_id",
];
const collections = [
  "campaigns",
  "pending",
  "approvals",
  "pending_approvals",
  "pending_actions",
  "posts",
  "edges",
  "points",
  "rows",
  "items",
  "results",
  "series",
  "data",
];
const wrappers = [
  "parsed",
  "result",
  "output",
  "data",
  "stdout",
  "chart",
  "graph",
  "table",
  "raw",
];
const metrics = [
  "clicks",
  "impressions",
  "conversions",
  "count",
  "engagements",
  "reach",
  "y",
  "value",
];
function decoded(value: unknown) {
  if (
    typeof value === "string" &&
    value.length <= 250000 &&
    /^\s*(?:\[|\{)/.test(value)
  ) {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      /* Non-JSON output */
    }
  }
  return value;
}

export function threadCard(
  tool: string,
  output: unknown,
  args: Obj = {},
  at = "",
  failed = false,
  demo = false,
  redact: (text: string) => string = (text) => redactUrlText(text) ?? "",
) {
  const display = (value: unknown) =>
    typeof value === "string"
      ? scalar(redact(value.slice(0, 4096)))
      : scalar(value);
  let current = decoded(output);
  const facts: Record<string, string> = {};
  let collection: unknown[] | undefined;
  let group = "";
  let headers: unknown[] = [];
  let partial = false;
  for (let depth = 0; depth < 7; depth++) {
    if (Array.isArray(current)) {
      collection = current;
      break;
    }
    const obj = object(current);
    for (const key of [
      ...contextKeys,
      "source",
      "xLabel",
      "yLabel",
      "xUnit",
      "yUnit",
      "last_successful_read_at",
      "status",
      "state",
      "campaign_id",
      "post_id",
      "approval_id",
      "audit_id",
      "name",
      "title",
      "scheduled_at",
    ]) {
      const value = display(obj[key]);
      if (value) facts[key] = value;
    }
    failed ||=
      obj.success === false ||
      obj.isError === true ||
      Boolean(obj.error) ||
      (typeof obj.exit_code === "number" && obj.exit_code !== 0) ||
      (Array.isArray(obj.errors) && obj.errors.length > 0) ||
      ["error", "failed", "unavailable"].includes(scalar(obj.status));
    partial ||=
      obj.partial_success === true ||
      obj.truncated === true ||
      obj.status === "partial";
    demo ||= obj.sandbox === true || obj.demo === true || obj.dry_run === true;
    group =
      collections.find((key) => Array.isArray(obj[key]) && obj[key].length) ||
      collections.find((key) => Array.isArray(obj[key])) ||
      "";
    if (group) {
      collection = obj[group] as unknown[];
      if (group === "rows" && Array.isArray(obj.columns))
        headers = obj.columns.slice(0, 80);
      break;
    }
    const child = wrappers
      .map((key) => decoded(obj[key]))
      .find((value) => value && typeof value === "object");
    if (!child) {
      collection = [obj];
      break;
    }
    current = child;
  }
  for (const key of contextKeys) {
    const value = display(args[key]);
    if (value && !facts[key]) facts[key] = value;
  }
  const source = failed
    ? "Unavailable"
    : demo
      ? "Demo"
      : partial
        ? "Partial snapshot"
        : "Snapshot";
  // Headerless matrices have no field names to screen. Only expose numeric
  // values there. Never fall back to positions for filtered named columns.
  const positional = !headers.length;
  if (positional) {
    const width = Math.max(0, ...(collection || []).slice(0, 12).map(row =>
      Array.isArray(row) ? Math.min(12, row.length) : 0));
    headers = Array.from({ length: width }, (_, i) => "Column " + (i + 1));
  }
  const safeHeaders = headers
    .map((key, i) => ({ key: display(key), i }))
    .filter(
      ({ key }) =>
        key &&
        !/token|secret|password|credential|authorization|api.?key|private.?key|^pin$|^key$|cookie|passwd|signature|bearer/i.test(
          key,
        ),
    );
  const sample = failed
    ? []
    : (collection || []).slice(0, 12).map((row) => {
        if (Array.isArray(row))
          return Object.fromEntries(
            safeHeaders.map(({ key, i }) => [
              key,
              !positional || typeof row[i] === "number" ? row[i] : undefined,
            ]),
          ) as Obj;
        if (positional && (typeof row === "string" || typeof row === "number"))
          return { value: row } as Obj;
        if (positional && typeof row === "boolean")
          return { value: String(row) } as Obj;
        return object(row);
      });
  // Unknown tools can add numeric measures without a per-tool registration.
  // Never republish arbitrary text, credentials or raw request arguments.
  const extra = sample
    .flatMap((row) => Object.keys(row).slice(0, 80))
    .filter(
      (key) =>
        /^[a-z][a-z0-9_]{0,47}$/i.test(key) &&
        !/token|secret|password|pin|key|credential|auth/i.test(key) &&
        sample.some((row) => typeof row[key] === "number"),
    );
  const fields = [
    ...new Set([
      ...safeHeaders.map((header) => header.key),
      ...columns,
      ...extra,
    ]),
  ]
    .filter((k) => sample.some((row) => scalar(row[k])))
    .slice(0, 12);
  const rows = fields.length
    ? sample.map((row) => fields.map((key) => display(row[key]) || "—"))
    : [];
  const chart =
    metrics.find(
      (k) =>
        fields.includes(k) &&
        rows.length > 1 &&
        rows.some((row) => /^\d+(?:\.\d+)?$/.test(row[fields.indexOf(k)])),
    ) || "";
  const edges =
    group === "edges"
      ? sample.flatMap((row) => {
          const from = display(row.source ?? row.from);
          const to = display(row.target ?? row.to);
          return from && to ? [{ from, to }] : [];
        })
      : [];
  return {
    tool: display(tool),
    source,
    at,
    facts,
    edges,
    group: failed ? "" : group,
    fields,
    rows,
    chart,
    total: failed ? 0 : (collection?.length ?? 0),
  };
}
export type ThreadCard = ReturnType<typeof threadCard>;

function cell(text: string) {
  return text.replace(/[&<>\\|`*\[\]~]/g, (c) => "&#" + c.charCodeAt(0) + ";");
}
export function threadMarkdown(card: ThreadCard) {
  const lines = [
    `**${cell(card.tool)}** · ${card.source}${card.at ? " · " + cell(card.at) : ""}`,
  ];
  for (const [key, value] of Object.entries(card.facts))
    lines.push(cell(key) + " = " + cell(value));
  if (card.group && card.source !== "Unavailable")
    lines.push(cell(card.group) + " (" + card.total + ")");
  if (card.fields.length) {
    lines.push(
      "",
      "| " + card.fields.map(cell).join(" | ") + " |",
      "| " + card.fields.map(() => "---").join(" | ") + " |",
    );
    for (const row of card.rows)
      lines.push("| " + row.map(cell).join(" | ") + " |");
    if (card.rows.length < card.total)
      lines.push(
        "",
        "Showing " + card.rows.length + " of " + card.total + " rows.",
      );
  } else if (!card.group && !Object.keys(card.facts).length) {
    lines.push("See the original tool response for details.");
  }
  if (card.edges.length) {
    const nodes = [
      ...new Set(card.edges.flatMap((edge) => [edge.from, edge.to])),
    ];
    lines.push("", "```mermaid", "flowchart LR");
    // Encode label punctuation using Mermaid entity codes. Edges use generated IDs.
    nodes.forEach((node, i) =>
      lines.push(
        `  n${i}["${node.replace(/[^a-zA-Z0-9 ]/gu, (c) => "#" + c.codePointAt(0) + ";")}"]`,
      ),
    );
    for (const { from, to } of card.edges)
      lines.push(`  n${nodes.indexOf(from)} --> n${nodes.indexOf(to)}`);
    lines.push("```");
  }
  return lines.join("\n");
}
