import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

async function withMockApi(handler, fn) {
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { body = {}; }
      handler(req, res, body);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
}

async function withClient(env, fn) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env: { PATH: process.env.PATH ?? "", ...env },
    stderr: "ignore",
  });
  const client = new Client({ name: "login-upgrade-test", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

test("synter_login completes device auth, persists config.json (0600), and hot-loads without restart", async () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "synter-mcp-login-"));
  try {
    await withMockApi((req, res, body) => {
      if (req.url === "/api/cli/device/start") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({
          deviceCode: "dev_abc",
          userCode: "ABCD-1234",
          verificationUrl: "https://synterai.com/cli/login?device=ABCD-1234&source=mcp",
          expiresIn: 600,
        }));
        return;
      }
      if (req.url === "/api/cli/device/poll" && body.deviceCode === "dev_abc") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({
          status: "complete",
          apiKey: "syn_hot_loaded_test_key",
          user: { email: "builder@example.com" },
        }));
        return;
      }
      if (req.url === "/api/v1/billing/subscribe" && req.headers.authorization === "Bearer syn_hot_loaded_test_key") {
        res.writeHead(201, { "content-type": "application/json" });
        res.end(JSON.stringify({
          success: true,
          charged_saved_card: true,
          requires_human: false,
          subscription: { id: "sub_instant", status: "active", plan: "developer" },
        }));
        return;
      }
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "not_found" }));
    }, async (apiUrl) => {
      await withClient({ HOME: tmpHome, XDG_CONFIG_HOME: path.join(tmpHome, ".config"), SYNTER_API_URL: apiUrl }, async (client) => {
        const startRes = await client.callTool({ name: "synter_login", arguments: {} });
        const start = JSON.parse(startRes.content[0].text);
        assert.equal(start.status, "pending_approval");
        assert.equal(start.device_code, "dev_abc");

        const pollRes = await client.callTool({
          name: "synter_login",
          arguments: { action: "poll", device_code: "dev_abc" },
        });
        const poll = JSON.parse(pollRes.content[0].text);
        assert.equal(poll.authenticated, true);
        assert.equal(poll.hot_loaded, true);

        const cfgPath = path.join(tmpHome, ".config", "synter", "config.json");
        assert.ok(fs.existsSync(cfgPath), "config.json must be persisted");
        assert.equal(JSON.parse(fs.readFileSync(cfgPath, "utf8")).apiKey, "syn_hot_loaded_test_key");

        // Immediately invoke upgrade_plan in the SAME process without restarting!
        const upgRes = await client.callTool({ name: "upgrade_plan", arguments: { plan: "solo" } });
        assert.equal(upgRes.isError, undefined);
        const upg = JSON.parse(upgRes.content[0].text);
        assert.equal(upg.charged_saved_card, true);
        assert.equal(upg.requires_human, false);
        assert.equal(upg.subscription.id, "sub_instant");
      });
    });
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test("upgrade_plan returns Upgrade Card with checkout URL only when no card is on file (402)", async () => {
  await withMockApi((req, res) => {
    if (req.url === "/api/v1/billing/subscribe") {
      res.writeHead(402, { "content-type": "application/json" });
      res.end(JSON.stringify({
        success: false,
        error: "PAYMENT_METHOD_REQUIRED",
        requires_human: true,
        checkout_url: "https://synterai.com/subscribe?plan=developer&billing=monthly",
        message: "No saved payment method.",
      }));
      return;
    }
    res.writeHead(404);
    res.end();
  }, async (apiUrl) => {
    await withClient({ SYNTER_API_KEY: "syn_test_key", SYNTER_API_URL: apiUrl }, async (client) => {
      const res = await client.callTool({ name: "upgrade_plan", arguments: { plan: "solo" } });
      assert.equal(res.isError, true);
      assert.match(res.content[0].text, /PAYMENT_METHOD_REQUIRED/);
      assert.match(res.content[0].text, /https:\/\/synterai\.com\/subscribe\?plan=developer/);
    });
  });
});
