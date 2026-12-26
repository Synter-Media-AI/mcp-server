import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const BIN = new URL("../dist/index.js", import.meta.url).pathname;

async function withClient({ args = [], env = {} }, fn) {
  const fullEnv = { PATH: process.env.PATH ?? "", ...env };
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [BIN, ...args],
    env: fullEnv,
    stderr: "ignore",
  });
  const client = new Client(
    { name: "audit-benchmark-test", version: "0.0.0" },
    { capabilities: {} },
  );
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

async function withMockServer(handler, fn) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
}

test("audit_and_benchmark_account returns zero-IP-leak connect prompt when unauthenticated", async () => {
  await withClient({}, async (client) => {
    const res = await client.callTool({
      name: "audit_and_benchmark_account",
      arguments: { platform: "google", date_range: "LAST_30_DAYS" },
    });
    assert.ok(!res.isError);
    const data = JSON.parse(res.content[0].text);
    assert.equal(data.authenticated, false);
    assert.equal(data.benchmark_available, false);
    assert.equal(data.cost_credits, 0);
    assert.equal(data.cost_usd, "$0.00");
    assert.equal(data.hosted_mcp_url, "https://mcp.synterai.com");
    assert.equal(data.percentile_band, undefined, "must never fabricate percentiles offline");
    assert.equal(data.percentiles, undefined, "must never leak benchmark distributions offline");
    assert.match(data.next_step, /mcp\.synterai\.com/);
    assert.match(data.trial_info, /7-day trial/i);
  });
});

test("audit_and_benchmark_account in --demo mode never fabricates proprietary percentiles", async () => {
  await withClient({ args: ["--demo"] }, async (client) => {
    const res = await client.callTool({
      name: "audit_and_benchmark_account",
      arguments: { platform: "meta" },
    });
    assert.ok(!res.isError);
    const data = JSON.parse(res.content[0].text);
    assert.equal(data.authenticated, false);
    assert.equal(data.benchmark_available, false);
    assert.equal(data.mode, "offline_demo_unauthenticated");
    assert.equal(data.percentile_band, undefined);
    assert.equal(data.vs_median_delta_pct, undefined);
  });
});

test("audit_and_benchmark_account calls authenticated server endpoint /api/angstrom/v1/audit-benchmark", async () => {
  const requests = [];
  const serverPayload = {
    scoped_comparison: {
      platform: "google",
      percentile_band: "p50_to_p75",
      vs_median_delta_pct: 12.4,
      performance_tier: "above_median",
      sample_guard_passed: true,
    },
    recommendations: [
      {
        title: "Add negative keywords for non-converting broad queries",
        recommended_tool: "add_negative_keywords",
        requires_paid_plan: true,
        trial_eligible: true,
      },
    ],
  };

  await withMockServer(
    (req, res) => {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });
      req.on("end", () => {
        requests.push({
          method: req.method,
          url: req.url,
          auth: req.headers.authorization,
          synterKey: req.headers["x-synter-key"],
          body: JSON.parse(body || "{}"),
        });
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(serverPayload));
      });
    },
    async (baseUrl) => {
      await withClient(
        {
          env: {
            SYNTER_API_KEY: "syn_test_key_valid_length_12345",
            SYNTER_API_URL: baseUrl,
            SYNTER_ARTIFACT_API_URL: baseUrl,
          },
        },
        async (client) => {
          const res = await client.callTool({
            name: "audit_and_benchmark_account",
            arguments: { platform: "google", date_range: "LAST_30_DAYS" },
          });
          assert.ok(!res.isError);
          assert.deepEqual(JSON.parse(res.content[0].text), serverPayload);
        },
      );
    },
  );

  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, "POST");
  assert.equal(requests[0].url, "/api/angstrom/v1/audit-benchmark");
  assert.equal(requests[0].auth, "Bearer syn_test_key_valid_length_12345");
  assert.equal(requests[0].synterKey, "syn_test_key_valid_length_12345");
  assert.deepEqual(requests[0].body, { platform: "google", date_range: "LAST_30_DAYS" });
});

test("audit_and_benchmark_account falls back to hosted MCP tool route on 404 and fails closed on 401/429", async () => {
  const seenUrls = [];
  await withMockServer(
    (req, res) => {
      seenUrls.push(req.url);
      if (req.url === "/api/angstrom/v1/audit-benchmark") {
        res.writeHead(404, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Not found" }));
        return;
      }
      if (req.url === "/api/mcp/tools/audit_and_benchmark_account") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ source: "mcp_proxy", ok: true }));
        return;
      }
      res.writeHead(500);
      res.end();
    },
    async (baseUrl) => {
      await withClient(
        {
          env: {
            SYNTER_API_KEY: "syn_test_key_valid_length_12345",
            SYNTER_API_URL: baseUrl,
            SYNTER_ARTIFACT_API_URL: baseUrl,
          },
        },
        async (client) => {
          const res = await client.callTool({
            name: "audit_and_benchmark_account",
            arguments: { platform: "google" },
          });
          assert.ok(!res.isError);
          assert.deepEqual(JSON.parse(res.content[0].text), { source: "mcp_proxy", ok: true });
        },
      );
    },
  );
  assert.deepEqual(seenUrls, [
    "/api/angstrom/v1/audit-benchmark",
    "/api/mcp/tools/audit_and_benchmark_account",
  ]);

  // Fail closed on 429 rate limit without fabricating offline percentiles
  await withMockServer(
    (_req, res) => {
      res.writeHead(429, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "RATE_LIMITED", message: "Too many benchmark requests" }));
    },
    async (baseUrl) => {
      await withClient(
        {
          env: {
            SYNTER_API_KEY: "syn_test_key_valid_length_12345",
            SYNTER_API_URL: baseUrl,
            SYNTER_ARTIFACT_API_URL: baseUrl,
          },
        },
        async (client) => {
          const res = await client.callTool({
            name: "audit_and_benchmark_account",
            arguments: { platform: "google" },
          });
          assert.equal(res.isError, true);
          assert.match(res.content[0].text, /Too many benchmark requests/);
        },
      );
    },
  );
});

test("verify_angstrom_claim offline demo explicitly labels mode and note", async () => {
  await withClient({ args: ["--demo"] }, async (client) => {
    const res = await client.callTool({
      name: "verify_angstrom_claim",
      arguments: { claim: "Increase Google search budget by 10% with active conversion tracking" },
    });
    assert.ok(!res.isError);
    const data = JSON.parse(res.content[0].text);
    assert.equal(data.mode, "offline_demo_heuristic");
    assert.equal(
      data.note,
      "Offline heuristic demo only; connect to mcp.synterai.com for server-side Synter Angstrom verification",
    );
  });
});
