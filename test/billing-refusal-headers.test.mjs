// Verify that outbound Synter API requests send the correct client identification
// headers: User-Agent, X-Synter-MCP-Client, X-Synter-MCP-Version, and X-Synter-MCP-Transport.
//
// Uses a local mock HTTP server that records the request headers and returns a
// billing response, so we can inspect what the tool dispatcher actually sent.

import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

async function withCapturingServer(fn) {
  const requests = [];
  const server = http.createServer((req, res) => {
    requests.push({
      method: req.method,
      url: req.url,
      headers: req.headers,
    });
    res.writeHead(402, { "content-type": "application/json" });
    res.end(JSON.stringify({
      success: false,
      error: "INSUFFICIENT_CREDITS",
      code: "INSUFFICIENT_CREDITS",
      billing_refusal: true,
      message: "Insufficient credits.",
      action_url: "https://synterai.com/settings/billing?source=mcp",
    }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`, requests);
  } finally {
    server.close();
  }
}

async function callTool(apiUrl, name, args) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env: {
      PATH: process.env.PATH ?? "",
      SYNTER_API_KEY: "syn_test-header-checks",
      SYNTER_API_URL: apiUrl,
      SYNTER_ARTIFACT_API_URL: apiUrl,
    },
    stderr: "ignore",
  });
  const client = new Client({ name: "header-test-client", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    return await client.callTool({ name, arguments: args });
  } finally {
    await client.close();
  }
}

test("outbound API requests send User-Agent: synter-mcp-server/<version>", async () => {
  await withCapturingServer(async (apiUrl, requests) => {
    await callTool(apiUrl, "list_landing_pages", {});
    assert.ok(requests.length >= 1, "expected at least one HTTP request");
    const req = requests.find((r) => r.url && r.url.startsWith("/api/v1/"));
    assert.ok(req, "expected at least one /api/v1/ request", requests.map((r) => r.url));
    const ua = req.headers["user-agent"];
    assert.ok(
      typeof ua === "string" && ua.startsWith("synter-mcp-server/"),
      `User-Agent should start with 'synter-mcp-server/', got: ${ua}`,
    );
  });
});

test("outbound API requests send X-Synter-MCP-Client header", async () => {
  await withCapturingServer(async (apiUrl, requests) => {
    await callTool(apiUrl, "list_landing_pages", {});
    const req = requests.find((r) => r.url && r.url.startsWith("/api/v1/"));
    assert.ok(req, "expected at least one /api/v1/ request");
    assert.ok(req.headers["x-synter-mcp-client"], "X-Synter-MCP-Client header should be present");
    assert.equal(typeof req.headers["x-synter-mcp-client"], "string");
  });
});

test("outbound API requests send X-Synter-MCP-Version header", async () => {
  await withCapturingServer(async (apiUrl, requests) => {
    await callTool(apiUrl, "list_landing_pages", {});
    const req = requests.find((r) => r.url && r.url.startsWith("/api/v1/"));
    assert.ok(req, "expected at least one /api/v1/ request");
    assert.ok(req.headers["x-synter-mcp-version"], "X-Synter-MCP-Version header should be present");
    assert.equal(typeof req.headers["x-synter-mcp-version"], "string");
  });
});

test("outbound API requests send X-Synter-MCP-Transport: stdio", async () => {
  await withCapturingServer(async (apiUrl, requests) => {
    await callTool(apiUrl, "list_landing_pages", {});
    const req = requests.find((r) => r.url && r.url.startsWith("/api/v1/"));
    assert.ok(req, "expected at least one /api/v1/ request");
    assert.equal(
      req.headers["x-synter-mcp-transport"],
      "stdio",
      "X-Synter-MCP-Transport should be 'stdio'",
    );
  });
});
