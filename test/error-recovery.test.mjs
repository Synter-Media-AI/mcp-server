import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

import {
  SynterApiError,
  buildStructuredErrorResult,
  classifyStdioError,
  parseRetryAfterSeconds,
} from "../dist/error-recovery.js";

async function withMockApi(handler, fn) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
}

async function withClient({ env = {}, args = [] } = {}, fn) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname, ...args],
    env: { PATH: process.env.PATH ?? "", ...env },
    stderr: "ignore",
  });
  const client = new Client({ name: "error-recovery-test", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

test("classifyStdioError maps transient, correctable, and terminal errors deterministically", () => {
  const rateLimit = classifyStdioError(
    new SynterApiError("Too many requests", { status: 429, retryAfter: "23" }),
  );
  assert.equal(rateLimit.schema, "synter.error.v1");
  assert.equal(rateLimit.code, "RATE_LIMIT_EXCEEDED");
  assert.equal(rateLimit.recovery, "transient");
  assert.equal(rateLimit.retry_after, 23);

  const defaultRateLimit = classifyStdioError(
    new SynterApiError("Rate limit exceeded", { status: 429 }),
  );
  assert.equal(defaultRateLimit.recovery, "transient");
  assert.equal(defaultRateLimit.retry_after, 60);

  const outage = classifyStdioError(
    new SynterApiError("Upstream timeout", { status: 503 }),
  );
  assert.equal(outage.recovery, "transient");
  assert.equal(outage.retry_after, 5);

  const badInput = classifyStdioError(
    new SynterApiError("Invalid campaign_id", { status: 400, code: "INVALID_PARAM" }),
  );
  assert.equal(badInput.recovery, "correctable");
  assert.equal(badInput.retry_after, undefined);

  const internal = classifyStdioError(
    new SynterApiError("Unexpected crash", { status: 500, code: "INTERNAL_ERROR" }),
  );
  assert.equal(internal.recovery, "terminal");
  assert.equal(internal.retry_after, undefined);

  assert.equal(parseRetryAfterSeconds(true), null);
  assert.equal(parseRetryAfterSeconds(0), null);
  assert.equal(parseRetryAfterSeconds(0.2), 1);
  assert.equal(parseRetryAfterSeconds(999999), 86400);
});

test("buildStructuredErrorResult formats Recovery line alongside Error prefix", () => {
  const res = buildStructuredErrorResult(
    new SynterApiError("Slow down", { status: 429, retryAfter: "15" }),
  );
  assert.equal(res.isError, true);
  assert.equal(res.structuredContent.recovery, "transient");
  assert.equal(res.structuredContent.retry_after, 15);
  assert.equal(res.content[0].text, "Error: Slow down");
  assert.match(res.content[1].text, /Recovery: transient \(retry_after: 15s\)/);
});

test("stdio server returns structured transient recovery + Retry-After header on HTTP 429", async () => {
  await withMockApi((req, res) => {
    res.writeHead(429, {
      "Content-Type": "application/json",
      "Retry-After": "18",
    });
    res.end(JSON.stringify({ code: "RATE_LIMIT_EXCEEDED", message: "Google Ads rate limit hit" }));
  }, async (apiUrl) => {
    await withClient(
      { env: { SYNTER_API_KEY: ["syn", "mock", "0000"].join("_"), SYNTER_API_URL: apiUrl } },
      async (client) => {
        const result = await client.callTool({
          name: "list_campaigns",
          arguments: { platform: "google" },
        });
        assert.equal(result.isError, true);
        assert.equal(result.structuredContent?.schema, "synter.error.v1");
        assert.equal(result.structuredContent?.code, "RATE_LIMIT_EXCEEDED");
        assert.equal(result.structuredContent?.recovery, "transient");
        assert.equal(result.structuredContent?.retry_after, 18);
        assert.equal(result.content[0].text, "Error: Google Ads rate limit hit");
        assert.match(result.content[1].text, /Recovery: transient \(retry_after: 18s\)/);
      },
    );
  });
});

test("read-only mode error carries structured correctable recovery without retry_after", async () => {
  await withClient({ env: { SYNTER_READ_ONLY: "true" } }, async (client) => {
    const result = await client.callTool({
      name: "pause_campaign",
      arguments: { platform: "google", campaign_id: "123" },
    });
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent?.code, "READ_ONLY_MODE");
    assert.equal(result.structuredContent?.recovery, "correctable");
    assert.equal(result.structuredContent?.retry_after, undefined);
  });
});
