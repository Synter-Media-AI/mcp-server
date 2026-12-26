// Upgrade cards: a plan or billing limit never dead-ends the agent. The card
// shows one-click Solo / Scale checkout (attributed), what still works, a
// $0.00 dry-run preview where the tool supports it, and the retry request.

import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const {
  buildUpgradeCard,
  renderUpgradeCardMarkdown,
  upgradeCardToolResult,
  checkoutUrl,
  UPGRADE_CARD_URI,
  UPGRADE_CARD_HTML,
} = await import(new URL("../dist/upgrade-card.js", import.meta.url).href);
const { billingRefusalFromResponse } = await import(new URL("../dist/billing-refusal.js", import.meta.url).href);

const SERVER_PAID_PLAN = {
  success: false,
  error: "PAID_PLAN_REQUIRED",
  code: "PAID_PLAN_REQUIRED",
  billing_refusal: true,
  action: "upgrade",
  action_label: "Start SOLO ($20/mo)",
  action_url: "https://synterai.com/settings/billing?plan=solo&autoCheckout=1&source=mcp",
  message: "The Synter tool `pause_campaign` was not run. This workspace has no paid plan.",
  assistant_instruction: "Tell the user this action is blocked for billing.",
  bug_report_url: "https://synterai.com/support?bug=1&code=PAID_PLAN_REQUIRED",
  plans: [
    { id: "SOLO", price: "$20/mo", included_usage: "$20.00 of monthly usage included" },
    { id: "SCALE", price: "$500/mo", included_usage: "$500.00 of monthly usage included" },
  ],
};

function refusal(body, status = 402) {
  return billingRefusalFromResponse(status, body, "https://synterai.com");
}

test("plan refusal: Solo and Scale with one-click, attributed checkout links", () => {
  const card = buildUpgradeCard({ payload: refusal(SERVER_PAID_PLAN), client: "codex" });
  assert.equal(card.kind, "upgrade");
  assert.equal(card.primary, undefined);
  const [solo, scale, custom] = card.plans;
  assert.equal(solo.id, "SOLO");
  assert.equal(solo.price, "$20/mo");
  assert.equal(scale.price, "$500/mo");
  assert.equal(custom.id, "CUSTOM");
  for (const [p, plan] of [[solo, "solo"], [scale, "synter"]]) {
    const u = new URL(p.url);
    assert.equal(u.origin, "https://synterai.com");
    assert.equal(u.pathname, "/settings/billing");
    assert.equal(u.searchParams.get("plan"), plan);
    assert.equal(u.searchParams.get("autoCheckout"), "1");
    assert.equal(u.searchParams.get("source"), "mcp");
    assert.equal(u.searchParams.get("utm_source"), "mcp-server");
    assert.equal(u.searchParams.get("utm_medium"), "upgrade-card");
    assert.equal(u.searchParams.get("utm_campaign"), "paid-plan-required");
    assert.equal(u.searchParams.get("utm_content"), "codex");
  }
  assert.equal(card.url, solo.url);
});

test("paying workspace out of usage is sent to add funds, not pitched a plan", () => {
  const card = buildUpgradeCard({
    payload: refusal({
      billing_refusal: true,
      code: "INSUFFICIENT_CREDITS",
      action: "add_funds",
      action_label: "Add usage funds",
      action_url: "https://synterai.com/settings/billing?autoCheckout=1&credits=25&source=mcp",
      message: "This workspace's usage balance is used up.",
    }),
    client: "cursor",
  });
  assert.equal(card.kind, "billing_action");
  assert.equal(card.plans.length, 0);
  assert.equal(card.primary.label, "Add usage funds");
  const u = new URL(card.primary.url);
  assert.equal(u.searchParams.get("credits"), "25");
  assert.equal(u.searchParams.get("utm_campaign"), "insufficient-credits");
  assert.equal(u.searchParams.get("utm_content"), "cursor");
});

test("spend cap: raise the limit, with Scale as the only plan option", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "ON_DEMAND_CAP_REACHED" }, 403), client: "vscode" });
  assert.equal(card.primary.label, "Raise spend limit");
  assert.deepEqual(card.plans.map((p) => p.id), ["SCALE", "CUSTOM"]);
});

test("markdown fallback says what still works, has the link and never dead-ends", () => {
  const card = buildUpgradeCard({
    payload: refusal(SERVER_PAID_PLAN),
    client: "codex",
    retry: { tool: "pause_campaign", arguments: { platform: "google", campaign_id: "1" } },
    preview: { tool: "pause_campaign", result: '{"dry_run": true}' },
  });
  const md = renderUpgradeCardMarkdown(card);
  assert.match(md, /^### Upgrade to run this write/);
  assert.ok(md.includes("**Still works:** Reads, reporting, audits, list and get tools keep working"));
  assert.ok(md.includes(`[Start Solo, $20/mo \u2192](${card.plans[0].url})`));
  assert.ok(md.includes(`[Start Scale, $500/mo \u2192](${card.plans[1].url})`));
  assert.ok(md.includes("Preview of `pause_campaign` (dry run, $0.00, nothing changed)"));
  assert.ok(md.includes("I will run `pause_campaign` again"));
  assert.match(md, /^BILLING ACTION REQUIRED \(PAID_PLAN_REQUIRED\)$/m);
  assert.doesNotMatch(md, /\u2014|free trial|free tier|free to connect/i);
});

test("result is a preview (not an error) when a dry run exists, an error otherwise", () => {
  const base = { payload: refusal(SERVER_PAID_PLAN), client: "codex" };
  const withPreview = upgradeCardToolResult(buildUpgradeCard({ ...base, preview: { tool: "x", result: "{}" } }), { ui: true });
  assert.equal(withPreview.isError, undefined);
  assert.equal(withPreview._meta.ui.resourceUri, UPGRADE_CARD_URI);
  assert.equal(withPreview.structuredContent.liveWriteRun, false);
  const noPreview = upgradeCardToolResult(buildUpgradeCard(base), { ui: false });
  assert.equal(noPreview.isError, true);
  assert.equal(noPreview._meta, undefined);
});

test("staging refusals keep staging checkout", () => {
  const u = new URL(checkoutUrl("https://staging.synterai.com", "SCALE", "x", "codex"));
  assert.equal(u.origin, "https://staging.synterai.com");
  assert.equal(u.searchParams.get("plan"), "synter");
});

test("card HTML is self-contained and has no em dashes", () => {
  assert.match(UPGRADE_CARD_HTML, /default-src 'none'/);
  assert.doesNotMatch(UPGRADE_CARD_HTML, /<script[^>]+src=|\u2014/);
  assert.ok(UPGRADE_CARD_HTML.includes("synter.upgrade_card.v1"));
});

// --- stdio end to end ---

async function withApi(status, body, fn) {
  const server = http.createServer((_req, res) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
}

async function connect(apiUrl, capabilities) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env: { PATH: process.env.PATH ?? "", SYNTER_API_KEY: "test-key-not-real", SYNTER_API_URL: apiUrl },
    stderr: "ignore",
  });
  const client = new Client({ name: "codex-mcp-client", version: "0.0.0" }, { capabilities });
  await client.connect(transport);
  return client;
}

const APPS = { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } } };

test("refused write returns a $0.00 dry-run preview plus the upgrade card (MCP Apps client)", async () => {
  await withApi(402, SERVER_PAID_PLAN, async (apiUrl) => {
    const client = await connect(apiUrl, APPS);
    try {
      const res = await client.callTool({ name: "pause_campaign", arguments: { platform: "google", campaign_id: "123" } });
      assert.notEqual(res.isError, true);
      assert.equal(res._meta.ui.resourceUri, UPGRADE_CARD_URI);
      const sc = res.structuredContent;
      assert.equal(sc.schema, "synter.upgrade_card.v1");
      assert.equal(sc.liveWriteRun, false);
      assert.equal(sc.retry.tool, "pause_campaign");
      assert.equal(sc.preview.tool, "pause_campaign");
      assert.match(sc.preview.result, /"dry_run": true/);
      assert.equal(new URL(sc.plans[0].url).searchParams.get("utm_content"), "codex");
      const resources = await client.listResources();
      assert.ok(resources.resources.some((r) => r.uri === UPGRADE_CARD_URI));
      const read = await client.readResource({ uri: UPGRADE_CARD_URI });
      assert.equal(read.contents[0].mimeType, "text/html;profile=mcp-app");
    } finally {
      await client.close();
    }
  });
});

test("plain client gets the markdown card and no UI metadata", async () => {
  await withApi(402, SERVER_PAID_PLAN, async (apiUrl) => {
    const client = await connect(apiUrl, {});
    try {
      const res = await client.callTool({ name: "list_landing_pages", arguments: {} });
      assert.equal(res.isError, true);
      assert.equal(res._meta, undefined);
      const text = res.content[0].text;
      assert.match(text, /^### Upgrade to run this\n/);
      assert.ok(text.includes("Still works:"));
      assert.ok(text.includes("utm_medium=upgrade-card"));
      const resources = await client.listResources();
      assert.ok(!resources.resources.some((r) => r.uri === UPGRADE_CARD_URI));
    } finally {
      await client.close();
    }
  });
});

// --- Upgrade card parameter attribution ---

const MCP_VERSION = "1.4.27";

test("upgrade card URLs include mcp_version and mcp_transport params", () => {
  const card = buildUpgradeCard({ payload: refusal(SERVER_PAID_PLAN), client: "codex" });
  for (const plan of card.plans) {
    if (plan.id === "CUSTOM") continue;
    const u = new URL(plan.url);
    assert.equal(u.searchParams.get("mcp_version"), MCP_VERSION);
    assert.equal(u.searchParams.get("mcp_transport"), "stdio");
  }
  // Primary URL also carries attribution
  if (card.primary) {
    const u = new URL(card.primary.url);
    assert.ok(u.searchParams.has("mcp_version"));
    assert.ok(u.searchParams.has("mcp_transport"));
  }
});

test("SEAT_LIMIT_REACHED offers Scale and Custom, not Solo", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "SEAT_LIMIT_REACHED" }, 403), client: "codex" });
  const planIds = card.plans.map((p) => p.id);
  assert.deepEqual(planIds, ["SCALE", "CUSTOM"]);
});

test("WORKSPACE_LIMIT_REACHED offers Scale and Custom, not Solo", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "WORKSPACE_LIMIT_REACHED" }, 403), client: "codex" });
  const planIds = card.plans.map((p) => p.id);
  assert.deepEqual(planIds, ["SCALE", "CUSTOM"]);
});

test("MULTI_ACCOUNT_UPGRADE_REQUIRED offers Scale and Custom, not Solo", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "MULTI_ACCOUNT_UPGRADE_REQUIRED" }, 403), client: "codex" });
  const planIds = card.plans.map((p) => p.id);
  assert.deepEqual(planIds, ["SCALE", "CUSTOM"]);
});

test("BYOC_WRITE_REQUIRES_UPGRADE offers Solo, Scale, and Custom", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "BYOC_WRITE_REQUIRES_UPGRADE" }, 403), client: "codex" });
  const planIds = card.plans.map((p) => p.id);
  assert.deepEqual(planIds, ["SOLO", "SCALE", "CUSTOM"]);
});

test("PAYMENT_VERIFICATION_UNAVAILABLE card has retry billing action with billing link", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "PAYMENT_VERIFICATION_UNAVAILABLE" }, 403), client: "vscode" });
  assert.equal(card.primary.label, "Retry billing");
  assert.match(card.primary.url, /synterai\.com\/settings\/billing/);
  assert.equal(card.kind, "billing_action");
});

test("Scale plan checkout maps to plan=synter, Solo to plan=solo", () => {
  const solo = checkoutUrl("https://synterai.com", "SOLO", "test", "cursor");
  const scale = checkoutUrl("https://synterai.com", "SCALE", "test", "cursor");
  assert.equal(new URL(solo).searchParams.get("plan"), "solo");
  assert.equal(new URL(scale).searchParams.get("plan"), "synter");
  // Both carry mcp attribution
  for (const url of [solo, scale]) {
    const u = new URL(url);
    assert.equal(u.searchParams.get("mcp_version"), MCP_VERSION);
    assert.equal(u.searchParams.get("mcp_transport"), "stdio");
  }
});

test("PAYMENT_FAILED upgrade card has update payment method action and no plan pitches", () => {
  const card = buildUpgradeCard({
    payload: refusal({
      billing_refusal: true,
      code: "PAYMENT_FAILED",
      action: "add_card",
      action_label: "Update payment method",
      action_url: "https://synterai.com/settings/billing?setup=payment&source=mcp",
      message: "Payment failed. Update your card to continue.",
    }, 402),
    client: "cursor",
  });
  assert.equal(card.kind, "billing_action");
  assert.equal(card.primary.label, "Update payment method");
  assert.equal(card.plans.length, 0);
});

test("INSUFFICIENT_CREDITS upgrade card has billing link action and no plan pitches when server sends action", () => {
  const card = buildUpgradeCard({
    payload: refusal({
      billing_refusal: true,
      code: "INSUFFICIENT_CREDITS",
      action: "add_funds",
      action_label: "Add usage funds",
      action_url: "https://synterai.com/settings/billing?autoCheckout=1&credits=25&source=mcp",
      message: "Insufficient credits.",
    }, 402),
    client: "cursor",
  });
  assert.equal(card.kind, "billing_action");
  assert.equal(card.primary.label, "Add usage funds");
  assert.equal(card.plans.length, 0);
});

test("ON_DEMAND_CAP_REACHED offers Scale plus Custom as plan options, primary action is raise limit", () => {
  const card = buildUpgradeCard({ payload: refusal({ error: "ON_DEMAND_CAP_REACHED" }, 403), client: "codex" });
  assert.equal(card.primary.label, "Raise spend limit");
  assert.deepEqual(card.plans.map((p) => p.id), ["SCALE", "CUSTOM"]);
});
