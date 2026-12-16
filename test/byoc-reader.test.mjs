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
      assert.equal(res.isError, true);
      const text = res.content?.[0]?.text ?? "";
      assert.match(text, /Community BYOC mode is strictly restricted to read-only diagnostics/);
      assert.match(text, /upgrade to SOLO/);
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
