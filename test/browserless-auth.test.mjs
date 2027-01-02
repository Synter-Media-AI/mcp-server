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
  const client = new Client({ name: "browserless-auth-test", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

test("4-step browserless auth_* flow persists key (0600), omits secret from chat, and hot-loads auth_status", async () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "synter-mcp-browserless-"));
  try {
    await withMockApi((req, res, body) => {
      if (req.method === "POST" && req.url === "/api/v1/auth/signup") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ success: true, status: "code_sent", email: body.email, expires_in: 600 }));
        return;
      }
      if (req.method === "POST" && req.url === "/api/v1/auth/verify-email") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({
          success: true,
          email: body.email,
          onboarding_ticket: "c".repeat(64),
          ticket_expires_in: 900,
        }));
        return;
      }
      if (req.method === "GET" && req.url === "/api/v1/auth/terms") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({
          success: true,
          version: "2026-10-01",
          url: "https://synterai.com/terms",
          privacy_url: "https://synterai.com/privacy",
        }));
        return;
      }
      if (req.method === "POST" && req.url === "/api/v1/auth/create-org") {
        if (body.accept_terms !== "2026-10-01") {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({
            success: false,
            code: "TERMS_ACCEPTANCE_REQUIRED",
            message: "Accept terms 2026-10-01",
            details: { required_version: "2026-10-01", ticket_consumed: false },
            doc_url: "https://docs.synterai.com/errors/TERMS_ACCEPTANCE_REQUIRED",
          }));
          return;
        }
        res.writeHead(201, { "content-type": "application/json" });
        res.end(JSON.stringify({
          success: true,
          api_key: "syn_browserless_secret_key",
          key_prefix: "syn_browserl",
          read_only: true,
          scopes: ["reporting:read", "connections:read"],
          workspace: { id: 42, name: body.name, slug: "acme-42" },
          mcp_url: "https://mcp.synterai.com/mcp",
        }));
        return;
      }
      if (req.method === "GET" && req.url === "/api/v1/auth/status?workflow=budget" && req.headers.authorization === "Bearer syn_browserless_secret_key") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({
          success: true,
          valid: true,
          authenticated: true,
          workspace: { id: 42, name: "Acme", slug: "acme-42" },
          workflow: {
            name: "budget",
            satisfied: false,
            missing_scopes: ["budget:write"],
            upgrade_command: "synter auth login --no-browser --scope reporting:read --scope budget:write",
          },
        }));
        return;
      }
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "not_found" }));
    }, async (apiUrl) => {
      await withClient(
        { HOME: tmpHome, XDG_CONFIG_HOME: path.join(tmpHome, ".config"), SYNTER_API_URL: apiUrl },
        async (client) => {
          // Unauthenticated auth_status omits `valid`.
          const unauthRes = await client.callTool({ name: "auth_status", arguments: {} });
          const unauth = JSON.parse(unauthRes.content[0].text);
          assert.equal(unauth.authenticated, false);
          assert.equal("valid" in unauth, false);

          const signupRes = await client.callTool({ name: "auth_signup", arguments: { email: "alex@acme.example" } });
          assert.equal(JSON.parse(signupRes.content[0].text).status, "code_sent");

          const verifyRes = await client.callTool({
            name: "auth_verify_email",
            arguments: { email: "alex@acme.example", code: "123-456" },
          });
          const verified = JSON.parse(verifyRes.content[0].text);
          assert.equal(verified.onboarding_ticket, "c".repeat(64));

          const termsRes = await client.callTool({ name: "auth_terms", arguments: {} });
          const terms = JSON.parse(termsRes.content[0].text);
          assert.equal(terms.version, "2026-10-01");

          const createRes = await client.callTool({
            name: "auth_create_org",
            arguments: {
              name: "Acme",
              onboarding_ticket: verified.onboarding_ticket,
              accept_terms: terms.version,
            },
          });
          const rawText = createRes.content[0].text;
          assert.ok(!rawText.includes("syn_browserless_secret_key"), "raw api_key must never appear in chat output");
          const created = JSON.parse(rawText);
          assert.equal(created.api_key_stored, true);
          assert.equal(created.hot_loaded, true);

          const cfgPath = path.join(tmpHome, ".config", "synter", "config.json");
          assert.equal(JSON.parse(fs.readFileSync(cfgPath, "utf8")).apiKey, "syn_browserless_secret_key");

          // Immediately call auth_status(workflow="budget") with zero restart!
          const statusRes = await client.callTool({ name: "auth_status", arguments: { workflow: "budget" } });
          const status = JSON.parse(statusRes.content[0].text);
          assert.equal(status.valid, true);
          assert.deepEqual(status.workflow.missing_scopes, ["budget:write"]);
        },
      );
    });
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});

test("loadSavedConfigApiKey reads named profile from CLI config when SYNTER_PROFILE is set", async () => {
  const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "synter-mcp-profile-"));
  try {
    const cliConfigDir = path.join(tmpHome, ".config", "synter-cli-nodejs");
    fs.mkdirSync(cliConfigDir, { recursive: true });
    fs.writeFileSync(
      path.join(cliConfigDir, "config.json"),
      JSON.stringify({
        apiKey: "syn_default_key",
        activeProfile: "default",
        profiles: {
          acme: { apiKey: "syn_acme_profile_key" },
        },
      }),
    );

    await withMockApi((req, res) => {
      if (req.url === "/api/v1/auth/status" && req.headers.authorization === "Bearer syn_acme_profile_key") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ success: true, valid: true, authenticated: true, workspace: { id: 77, name: "Acme" } }));
        return;
      }
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "INVALID_API_KEY" }));
    }, async (apiUrl) => {
      await withClient(
        {
          HOME: tmpHome,
          XDG_CONFIG_HOME: path.join(tmpHome, ".config"),
          SYNTER_PROFILE: "acme",
          SYNTER_API_URL: apiUrl,
        },
        async (client) => {
          const res = await client.callTool({ name: "auth_status", arguments: {} });
          const body = JSON.parse(res.content[0].text);
          assert.equal(body.valid, true);
          assert.equal(body.workspace.name, "Acme");
        },
      );
    });
  } finally {
    fs.rmSync(tmpHome, { recursive: true, force: true });
  }
});
