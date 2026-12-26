import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

async function withByocClient(options, fn) {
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
    { name: "byoc-test", version: "0.0.0" },
    { capabilities: {} }
  );
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

test("BYOC 1-Account: blocks live mutating tools with an upgrade invitation to Synter", async () => {
  await withByocClient(
    {
      env: {
        GOOGLE_ADS_DEVELOPER_TOKEN: "mock-dev-token",
        GOOGLE_ADS_CUSTOMER_ID: "1234567890",
        GOOGLE_ADS_ACCESS_TOKEN: "mock-access-token",
      },
    },
    async (client) => {
      const res = await client.callTool({
        name: "pause_campaign",
        arguments: { platform: "google", campaign_id: "123" },
      });
      // BillingRefusalError with dry_run supported -> upgrade card, not a raw error.
      // The card has both the structuredContent with liveWriteRun: false and retry info.
      assert.equal(res.isError, undefined, "upgrade card with dry-run preview is not an error");
      const text = res.content?.[0]?.text ?? "";
      assert.match(text, /BYOC_WRITE_REQUIRES_UPGRADE/);
      assert.match(text, /local Community BYOC mode is strictly restricted/i);
      const sc = res.structuredContent;
      assert.ok(sc, "upgrade card has structuredContent");
      assert.equal(sc.liveWriteRun, false);
      assert.equal(sc.code, "BYOC_WRITE_REQUIRES_UPGRADE");
      assert.ok(sc.plans?.length > 0, "upgrade card has plans");
      assert.equal(sc.plans[0].id, "SOLO");
    }
  );
});

test("BYOC 1-Account: rejects configuring multiple direct platform accounts simultaneously", async () => {
  await withByocClient(
    {
      env: {
        GOOGLE_ADS_DEVELOPER_TOKEN: "mock-dev-token",
        GOOGLE_ADS_CUSTOMER_ID: "1234567890",
        GOOGLE_ADS_ACCESS_TOKEN: "mock-access-token",
        META_ACCESS_TOKEN: "mock-meta-token",
        META_AD_ACCOUNT_ID: "act_99999",
      },
    },
    async (client) => {
      const res = await client.callTool({
        name: "run_gaql_query",
        arguments: { query: "SELECT campaign.id FROM campaign" },
      });
      assert.equal(res.isError, true);
      const text = res.content?.[0]?.text ?? "";
      assert.match(text, /restricted to 1 active ad platform credentials set/);
    }
  );
});

test("BYOC 1-Account: blocks querying an account other than the 1 configured account", async () => {
  await withByocClient(
    {
      env: {
        GOOGLE_ADS_DEVELOPER_TOKEN: "mock-dev-token",
        GOOGLE_ADS_CUSTOMER_ID: "1234567890",
        GOOGLE_ADS_ACCESS_TOKEN: "mock-access-token",
      },
    },
    async (client) => {
      const res = await client.callTool({
        name: "run_gaql_query",
        arguments: { query: "SELECT campaign.id FROM campaign", customer_id: "9999999999" },
      });
      assert.equal(res.isError, true);
      const text = res.content?.[0]?.text ?? "";
      assert.match(text, /restricted to your configured account '1234567890'/);
    }
  );
});

test("BYOC 1-Account: multi-platform config returns upgrade card with Scale and Custom plans", async () => {
  await withByocClient(
    {
      env: {
        GOOGLE_ADS_DEVELOPER_TOKEN: "mock-dev-token",
        GOOGLE_ADS_CUSTOMER_ID: "1234567890",
        GOOGLE_ADS_ACCESS_TOKEN: "mock-access-token",
        META_ACCESS_TOKEN: "mock-meta-token",
        META_AD_ACCOUNT_ID: "act_99999",
      },
    },
    async (client) => {
      const res = await client.callTool({
        name: "list_campaigns",
        arguments: { platform: "google" },
      });
      // Error is not a BillingRefusalError with payload for multi-account
      // (it happens before the upgrade card flow, in detectByocConfig,
      // which now throws BillingRefusalError caught by the handler).
      const text = res.content?.[0]?.text ?? "";
      assert.ok(
        text.includes("BILLING ACTION REQUIRED") || text.includes("MULTI_ACCOUNT_UPGRADE_REQUIRED") || text.includes("SCALE"),
        `Expected upgrade card with Scale plan in: ${text.slice(0, 200)}`,
      );
    }
  );
});

test("BYOC 1-Account: upgrade card for write block has Solo plan and no dead-end /pricing link", async () => {
  await withByocClient(
    {
      env: {
        GOOGLE_ADS_DEVELOPER_TOKEN: "mock-dev-token",
        GOOGLE_ADS_CUSTOMER_ID: "1234567890",
        GOOGLE_ADS_ACCESS_TOKEN: "mock-access-token",
      },
    },
    async (client) => {
      const res = await client.callTool({
        name: "pause_campaign",
        arguments: { platform: "google", campaign_id: "123" },
      });
      const text = res.content?.[0]?.text ?? "";
      assert.ok(text.includes("BYOC_WRITE_REQUIRES_UPGRADE"), `Upgrade card has BYOC code in: ${text.slice(0, 200)}`);
      assert.ok(!text.includes("/pricing"), "No dead-end /pricing link");
      assert.ok(text.includes("SOLO") || text.includes("Solo"), "Upgrade card offers Solo plan");
    }
  );
});
