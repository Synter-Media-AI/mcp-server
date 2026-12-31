// Tests for SYNTER_READ_ONLY and --read-only mode.
// Verifies that when read-only mode is active, only tools annotated with
// readOnlyHint: true are listed, and mutating tools are blocked.

import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const READ_ONLY_TOOLS = [
  "list_campaigns",
  "get_performance",
  "get_daily_spend",
  "diagnose_tracking",
  "lookup_targeting_options",
  "estimate_audience_reach",
  "check_pixel_health",
  "get_funding_readiness",
  "list_ad_accounts",
  "connect_platform",
  "list_landing_pages",
  "run_gaql_query",
  "audit_and_benchmark_account",
];

async function withClient(options, fn) {
  const env = {
    PATH: process.env.PATH ?? "",
    ...(options.env ?? {}),
  };
  const args = [
    new URL("../dist/index.js", import.meta.url).pathname,
    ...(options.args ?? []),
  ];
  const transport = new StdioClientTransport({
    command: process.execPath,
    args,
    env,
    stderr: "ignore",
  });
  const client = new Client(
    { name: "read-only-test", version: "0.0.0" },
    { capabilities: {} }
  );
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

test("read-only mode via SYNTER_READ_ONLY=true lists only read-only tools", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    const { tools } = await client.listTools();
    const toolNames = tools.map((t) => t.name);

    for (const roTool of READ_ONLY_TOOLS) {
      assert.ok(toolNames.includes(roTool), `read-only tool "${roTool}" should be listed`);
    }

    assert.ok(!toolNames.includes("create_search_campaign"), "create_search_campaign must not be listed");
    assert.ok(!toolNames.includes("pause_campaign"), "pause_campaign must not be listed");
    assert.ok(!toolNames.includes("update_campaign_budget"), "update_campaign_budget must not be listed");
    assert.ok(!toolNames.includes("sync_audience"), "sync_audience must not be listed");
  });
});

test("read-only mode via --read-only CLI arg filters mutating tools", async () => {
  await withClient({ args: ["--read-only"] }, async (client) => {
    const { tools } = await client.listTools();
    const toolNames = tools.map((t) => t.name);

    assert.ok(!toolNames.includes("create_meta_campaign"), "create_meta_campaign must not be listed");
    assert.ok(!toolNames.includes("upload_image"), "upload_image must not be listed");
  });
});

test("calling mutating tool in read-only mode returns isError response", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    const res = await client.callTool({
      name: "create_search_campaign",
      arguments: { name: "Test", daily_budget: 50, keywords: ["test"] },
    });
    assert.equal(res.isError, true, "callTool must return isError: true");
    const text = res.content?.[0]?.text ?? "";
    assert.match(text, /disabled in read-only mode/, "error text must indicate read-only restriction");
  });
});

test("run_tool is filtered and blocked in read-only mode", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    const { tools } = await client.listTools();
    const toolNames = tools.map((t) => t.name);
    assert.ok(!toolNames.includes("run_tool"), "run_tool must not be listed in read-only mode");

    const res = await client.callTool({
      name: "run_tool",
      arguments: { script_name: "google_ads_list_audiences" },
    });
    assert.equal(res.isError, true, "run_tool call must return isError: true");
    const text = res.content?.[0]?.text ?? "";
    assert.match(text, /disabled in read-only mode/, "run_tool error text must indicate read-only restriction");
  });
});

test("run_gaql_query is accessible and succeeds in read-only mode", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    const { tools } = await client.listTools();
    const toolNames = tools.map((t) => t.name);
    assert.ok(toolNames.includes("run_gaql_query"), "run_gaql_query must be listed in read-only mode");

    const res = await client.callTool({
      name: "run_gaql_query",
      arguments: { query: "SELECT campaign.id, campaign.name FROM campaign LIMIT 5" },
    });
    assert.equal(res.isError, undefined, "run_gaql_query should succeed in read-only mode");
    const data = JSON.parse(res.content?.[0]?.text ?? "{}");
    assert.equal(data.sandbox, true);
    assert.ok(Array.isArray(data.rows));
  });
});

test("account allowlist (--allow-accounts / SYNTER_ALLOWED_ACCOUNTS) blocks unauthorized accounts", async () => {
  await withClient({ env: { SYNTER_ALLOWED_ACCOUNTS: "1234567890,9876543210" } }, async (client) => {
    const resAllowed = await client.callTool({
      name: "run_gaql_query",
      arguments: { query: "SELECT campaign.id FROM campaign", customer_id: "1234567890" },
    });
    assert.equal(resAllowed.isError, undefined, "allowed account must succeed");

    const resBlocked = await client.callTool({
      name: "run_gaql_query",
      arguments: { query: "SELECT campaign.id FROM campaign", customer_id: "5555555555" },
    });
    assert.equal(resBlocked.isError, true, "disallowed account must be blocked");
    assert.match(resBlocked.content?.[0]?.text ?? "", /blocked by client account allowlist/);
  });
});

test("unknown tool calls fail closed in read-only mode", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    const res = await client.callTool({
      name: "unknown_arbitrary_mutation",
      arguments: {},
    });
    assert.equal(res.isError, true, "unknown tool call must return isError: true");
    const text = res.content?.[0]?.text ?? "";
    assert.match(text, /disabled in read-only mode/, "unknown tool error text must indicate read-only restriction");
  });
});

test("cross-platform read parity tools succeed in read-only mode", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    for (const [name, args] of [
      ["lookup_targeting_options", { platform: "snapchat", query: "tech" }],
      ["estimate_audience_reach", { platform: "spotify", countries: "US" }],
      ["check_pixel_health", { platform: "pinterest" }],
      ["get_funding_readiness", { platform: "amazon_ads" }],
    ]) {
      const res = await client.callTool({ name, arguments: args });
      assert.equal(res.isError, undefined, `${name} should succeed in read-only mode`);
      const data = JSON.parse(res.content?.[0]?.text ?? "{}");
      assert.equal(data.sandbox, true);
      assert.equal(data.platform, args.platform);
    }
  });
});

test("--toolset ad-ops filters out organic social and outbound prospector tools (42 paid-ad & account tools only)", async () => {
  await withClient({ args: ["--toolset", "ad-ops"] }, async (client) => {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 42, "ad-ops toolset should expose only the 42 core paid-ad & account tools");
    const toolNames = tools.map((t) => t.name);
    assert.ok(toolNames.includes("list_campaigns"), "list_campaigns must be included in ad-ops");
    assert.ok(toolNames.includes("audit_and_benchmark_account"), "audit_and_benchmark_account must be included in ad-ops");
    assert.ok(toolNames.includes("get_performance"), "get_performance must be included in ad-ops");
    assert.ok(toolNames.includes("pause_campaign"), "pause_campaign must be included in ad-ops");
    assert.ok(!toolNames.includes("draft_organic_post"), "draft_organic_post must be filtered out in ad-ops");
    assert.ok(!toolNames.includes("prospector_create_campaign"), "prospector_create_campaign must be filtered out in ad-ops");

    const res = await client.callTool({
      name: "draft_organic_post",
      arguments: { platform: "linkedin", body: "Test" },
    });
    assert.equal(res.isError, true, "calling an organic tool in ad-ops mode must return isError: true");
    assert.match(res.content?.[0]?.text ?? "", /disabled when --toolset ad-ops/);
  });
});

test("--toolset free-tools exposes only the 15 zero-account Free Tools and blocks paid-ad/write tools", async () => {
  await withClient({ args: ["--toolset", "free-tools"] }, async (client) => {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 15, "free-tools toolset should expose exact 15 zero-account Free Tools");
    const toolNames = tools.map((t) => t.name);
    assert.ok(toolNames.includes("run_free_marketing_audit"));
    assert.ok(toolNames.includes("audit_aeo_readiness"));
    assert.ok(toolNames.includes("plan_search_keywords"));
    assert.ok(toolNames.includes("build_media_plan"));
    assert.ok(toolNames.includes("calculate_marketing_metrics"));
    assert.ok(!toolNames.includes("list_campaigns"), "list_campaigns must not be exposed in free-tools mode");
    assert.ok(!toolNames.includes("pause_campaign"), "pause_campaign must not be exposed in free-tools mode");
    assert.ok(!toolNames.includes("run_tool"), "run_tool must not be exposed in free-tools mode");

    // Calling a Free Tool succeeds with zero API key
    const okRes = await client.callTool({
      name: "calculate_marketing_metrics",
      arguments: { mode: "roas", ad_spend_usd: 1000, revenue_usd: 4000, gross_margin_pct: 70 },
    });
    assert.equal(okRes.isError, undefined, "Free Tool must succeed under --toolset free-tools");
    const calc = JSON.parse(okRes.content?.[0]?.text ?? "{}");
    assert.equal(calc.roas_calculator.roas, 4);

    // Calling a paid-ad or write tool fails closed
    const blockedRes = await client.callTool({
      name: "list_campaigns",
      arguments: { platform: "google" },
    });
    assert.equal(blockedRes.isError, true, "paid-ad tool must fail closed in free-tools mode");
    assert.match(blockedRes.content?.[0]?.text ?? "", /disabled when --toolset free-tools/);
  });
});

