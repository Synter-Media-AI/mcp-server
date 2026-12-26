// Connect cards: what tool calls return when they need an account, key or platform connection.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { CallToolResultSchema, ElicitRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import {
  detectMissingConnection,
  resolvePlatformId,
  slugifyClient,
  PLATFORM_CARDS,
  renderCardMarkdown,
  buildPlatformCard,
  signUpUrl,
  buildSignUpCard,
  buildGithubCard,
  codexCallThread,
  MCP_SERVER_VERSION,
  MCP_TRANSPORT,
} from "../dist/connect-card.js";
import { ADVERTISED_PLATFORMS } from "../dist/platform-routing.js";

async function withClient({ env = {}, clientName = "cursor-vscode", capabilities = {}, setup } = {}, fn) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env: { PATH: process.env.PATH ?? "", ...env },
    stderr: "ignore",
  });
  const client = new Client({ name: clientName, version: "0.0.0" }, { capabilities });
  if (setup) setup(client);
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

const UI_CAPS = { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } } };
const linksIn = (text) => [...text.matchAll(/\]\((https?:[^)]+)\)/g)].map((m) => m[1]);

test("every advertised platform has a card with a logo and a connect slug", () => {
  for (const id of ADVERTISED_PLATFORMS) {
    const p = PLATFORM_CARDS[id];
    assert.ok(p, id);
    assert.match(p.logo, /^https:\/\/synterai\.com\/logos\/platforms\/[a-z0-9_]+\.(svg|png)$/);
    assert.match(p.slug, /^[a-z0-9-]+$/);
  }
});

test("platform and client name normalisation", () => {
  assert.equal(resolvePlatformId("Google Ads"), "google");
  assert.equal(resolvePlatformId("BING"), "microsoft");
  assert.equal(resolvePlatformId("twitter"), "x");
  assert.equal(resolvePlatformId("nope"), undefined);
  assert.equal(slugifyClient("Visual Studio Code"), "vscode");
  assert.equal(slugifyClient("codex-mcp-client"), "codex");
  assert.equal(slugifyClient("cursor-vscode"), "cursor");
  assert.equal(slugifyClient("mcp-inspector"), "mcp-inspector");
  assert.equal(slugifyClient(undefined), "unknown");
});

test("detectMissingConnection reads backend errors", () => {
  assert.deepEqual(detectMissingConnection("No active META connection found for this workspace"), { platformId: "meta", rawName: "META" });
  assert.equal(detectMissingConnection("Reddit Ads account is not connected")?.platformId, "reddit");
  assert.equal(detectMissingConnection("Invalid budget: must be positive"), undefined);
  assert.equal(detectMissingConnection("SYNTER_API_KEY not set"), undefined);
});

test("markdown fallback carries exactly one link, with attribution", () => {
  const md = renderCardMarkdown(buildPlatformCard({ client: "codex", platformId: "linkedin", retry: { tool: "list_campaigns", arguments: {} } }));
  const links = linksIn(md).filter((l) => !l.includes("/logos/"));
  assert.equal(links.length, 1);
  const u = new URL(links[0]);
  assert.equal(u.pathname, "/mcp/linkedin/connect");
  assert.equal(u.searchParams.get("source"), "mcp");
  assert.equal(u.searchParams.get("utm_source"), "mcp-server");
  assert.equal(u.searchParams.get("utm_content"), "codex");
  assert.match(md, /\[Connect LinkedIn Ads/);
});

test("connect-card URLs include mcp_version and mcp_transport=stdio", () => {
  const url = signUpUrl({ client: "cursor", campaign: "missing-key" });
  const u = new URL(url);
  assert.equal(u.searchParams.get("mcp_version"), MCP_SERVER_VERSION);
  assert.equal(u.searchParams.get("mcp_transport"), "stdio");
  const card = buildPlatformCard({ client: "codex", platformId: "google", campaign: "missing-connection" });
  if (card.url) {
    const cu = new URL(card.url);
    assert.equal(cu.searchParams.get("mcp_version"), MCP_SERVER_VERSION);
    assert.equal(cu.searchParams.get("mcp_transport"), "stdio");
  }
});

test("no key: a write returns a sign-up card (structured, MCP App bound, markdown fallback)", async () => {
  await withClient({}, async (client) => {
    const res = await client.callTool({ name: "pause_campaign", arguments: { platform: "google", campaign_id: "1" } });
    assert.equal(res.isError, true);
    assert.equal(res.structuredContent.schema, "synter.connect_card.v1");
    assert.equal(res.structuredContent.kind, "sign_up");
    assert.equal(res.structuredContent.retry.tool, "pause_campaign");
    assert.equal(res._meta, undefined, "clients that did not declare MCP Apps are not pointed at the UI resource");
    const text = res.content[0].text;
    assert.match(text, /SYNTER_API_KEY not set/);
    assert.match(text, /--demo/);
    const links = linksIn(text);
    assert.equal(links.length, 1);
    const u = new URL(links[0]);
    assert.equal(u.pathname, "/sign-up");
    assert.equal(u.searchParams.get("utm_content"), "cursor");
    assert.equal(u.searchParams.get("utm_campaign"), "missing-key");
    assert.match(text, /\[Sign up \/ Add API key/);
  });
});

test("MCP Apps clients: connect_platform is bound to the card, results carry the UI, resource is served", async () => {
  await withClient({ capabilities: UI_CAPS }, async (client) => {
    const { tools } = await client.listTools();
    const t = tools.find((x) => x.name === "connect_platform");
    assert.ok(t);
    assert.equal(t._meta.ui.resourceUri, "ui://synter/connect-card");
    assert.equal(t.annotations.readOnlyHint, true);
    const { resources } = await client.listResources();
    assert.ok(resources.some((r) => r.uri === "ui://synter/connect-card" && r.mimeType === "text/html;profile=mcp-app"));
    const read = await client.readResource({ uri: "ui://synter/connect-card" });
    assert.equal(read.contents[0].mimeType, "text/html;profile=mcp-app");
    assert.match(read.contents[0].text, /ui\/open-link/);
    assert.match(read.contents[0].text, /ui\/initialize/);
    assert.deepEqual(read.contents[0]._meta.ui.csp.resourceDomains, ["https://synterai.com"]);
    const res = await client.callTool({ name: "pause_campaign", arguments: { platform: "google", campaign_id: "1" } });
    assert.equal(res._meta.ui.resourceUri, "ui://synter/connect-card");
    assert.equal(res.structuredContent.kind, "sign_up");
  });
});

test("other clients: no UI metadata is advertised, the card is still served on request", async () => {
  await withClient({}, async (client) => {
    const { tools } = await client.listTools();
    assert.equal(tools.find((x) => x.name === "connect_platform")._meta, undefined);
    const { resources } = await client.listResources();
    assert.ok(!resources.some((r) => r.uri.startsWith("ui://")));
    const read = await client.readResource({ uri: "ui://synter/connect-card" });
    assert.equal(read.contents[0].mimeType, "text/html;profile=mcp-app");
  });
});

test("no key: connect_platform(platform) returns one sign-up-and-connect action", async () => {
  await withClient({ clientName: "claude-code" }, async (client) => {
    const res = await client.callTool({ name: "connect_platform", arguments: { platform: "Google Ads" } });
    assert.notEqual(res.isError, true);
    assert.equal(res.structuredContent.kind, "connect_platform");
    assert.equal(res.structuredContent.platform.id, "google");
    assert.match(res.structuredContent.ctaLabel, /Sign up & connect Google Ads/);
    const links = linksIn(res.content[0].text).filter((l) => !l.includes("/logos/"));
    assert.equal(links.length, 1);
    assert.match(links[0], /^https:\/\/synterai\.com\/mcp\/google\/connect\?/);
    assert.equal(new URL(links[0]).searchParams.get("utm_content"), "claude-code");
  });
});

test("no key: connect_platform() with no platform returns the sign-up card", async () => {
  await withClient({}, async (client) => {
    const res = await client.callTool({ name: "connect_platform", arguments: {} });
    assert.equal(res.structuredContent.kind, "sign_up");
  });
});

test("clients that declare URL elicitation are asked to open the link; others are not", async () => {
  const seen = [];
  await withClient(
    {
      capabilities: { elicitation: { url: {} } },
      setup: (client) =>
        client.setRequestHandler(ElicitRequestSchema, async (req) => {
          seen.push(req.params);
          return { action: "accept" };
        }),
    },
    async (client) => {
      const res = await client.callTool({ name: "connect_platform", arguments: { platform: "meta" } });
      assert.equal(seen.length, 1);
      assert.equal(seen[0].mode, "url");
      assert.match(seen[0].url, /^https:\/\/synterai\.com\/mcp\/meta\/connect\?/);
      assert.equal(res.structuredContent.elicitation, "accept");
    },
  );
  await withClient({}, async (client) => {
    const res = await client.callTool({ name: "connect_platform", arguments: { platform: "meta" } });
    assert.equal(res.structuredContent.elicitation, undefined);
  });
});

function fakeBackend(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

const conversation = "018d7988-1fbd-7f45-a473-1c2a33ee2031";
test("Codex aliases preserve attribution and require a matching launch thread", () => {
  for (const client of ["codex", "codex_cli_rs", "codex-cli", "codex-mcp-client", "codex-desktop", "codex_vscode"]) {
    assert.equal(slugifyClient(client), "codex");
    const thread = codexCallThread(client, conversation, conversation);
    assert.equal(thread, conversation);
    assert.equal(codexCallThread(client, conversation, undefined), undefined);
    const url = new URL(buildGithubCard(client, thread, 17).url);
    assert.equal(url.searchParams.get("utm_content"), client);
    assert.equal(url.hash, "#agent_thread=" + conversation);
  }
  assert.equal(new URL(buildGithubCard("codex-other", conversation, 17).url).hash, "");
});

test("registration ignores conversation metadata even from an untyped caller", () => {
  const opts = { client: "codex", campaign: "missing-key", codexThreadId: conversation };
  const card = buildSignUpCard(opts);
  const url = new URL(signUpUrl(opts));
  assert.equal(url.pathname, "/sign-up");
  assert.equal(url.hash, "");
  assert.equal(url.searchParams.get("utm_content"), "codex");
  assert.equal(card.url, url.href);
  assert.equal(JSON.stringify(card).includes(conversation), false);
  assert.equal(url.href.includes(conversation), false);
});

function cardRequest(client, args, id, name = "connect_platform") {
  return client.request({
    method: "tools/call",
    params: { name, arguments: args, _meta: id === undefined ? {} : { "codex/threadId": id } },
  }, CallToolResultSchema);
}

test("only the current Codex call can add a conversation fragment to a Synter platform card", async () => {
  const env = { CODEX_THREAD_ID: conversation };
  await withClient({ clientName: "codex_cli_rs", env, capabilities: UI_CAPS }, async (client) => {
    const res = await cardRequest(client, { platform: "meta" }, conversation);
    const url = new URL(res.structuredContent.url);
    assert.equal(url.hash, "#agent_thread=" + conversation);
    assert.equal(url.search.includes(conversation), false);
    assert.deepEqual(linksIn(res.content[0].text).filter((link) => link.includes("/mcp/meta/connect")), [url.href]);
    const other = "018d7988-1fbd-7f45-a473-1c2a33ee2032";
    const mismatch = await cardRequest(client, { platform: "meta" }, other);
    assert.equal(new URL(mismatch.structuredContent.url).hash, "");
    assert.equal(JSON.stringify(mismatch).includes(other), false);
    assert.equal(JSON.stringify(mismatch).includes(conversation), false);
    for (const id of [undefined, "https://example.org", 123, conversation+"#anything", conversation.replace("-7f45", "-0f45"), conversation.replace("-a473", "-0473")]) {
      const reply = await cardRequest(client, { platform: "google", origin_thread_id: conversation }, id);
      assert.equal(new URL(reply.structuredContent.url).hash, "");
    }
    const signUp = await cardRequest(client, {}, conversation);
    assert.equal(signUp.structuredContent.kind, "sign_up");
    assert.equal(JSON.stringify(signUp).includes(conversation), false);
  });
});

test("other clients and custom web origins never get a Codex conversation fragment", async () => {
  for (const config of [
    {clientName:"codex", env:{CODEX_THREAD_ID:""}},
    {clientName:"cursor-vscode"},
    {clientName:"codex-other"},
    {clientName:"codex", env:{SYNTER_WEB_URL:"https://synterai.com:444"}},
    {clientName:"codex", env:{SYNTER_WEB_URL:"https://synterai.com.example.org"}},
  ]) {
    await withClient({ ...config, env: { CODEX_THREAD_ID: conversation, ...config.env } }, async (client) => {
      const res = await cardRequest(client, { platform:"meta" }, conversation);
      assert.equal(res.structuredContent.kind, "connect_platform");
      assert.equal(JSON.stringify(res).includes(conversation), false);
    });
  }
});

test("with a key: connection state comes from the backend and drives the card", async () => {
  const backend = await fakeBackend((req, res) => {
    res.setHeader("content-type", "application/json");
    if (req.url.startsWith("/api/mcp/connected-accounts")) {
      res.end(JSON.stringify({ accounts: [{ platform: "GOOGLE" }, { platform: "LINKEDIN" }] }));
    } else if (req.url.startsWith("/api/v1/tools/run")) {
      res.statusCode = 400;
      res.end(JSON.stringify({ message: "No active META connection found for this workspace" }));
    } else {
      res.statusCode = 404;
      res.end("{}");
    }
  });
  const base = `http://127.0.0.1:${backend.address().port}`;
  const env = { SYNTER_API_KEY: "syn_test", SYNTER_API_URL: base, SYNTER_ARTIFACT_API_URL: base, SYNTER_WEB_URL: "https://synterai.com" };
  try {
    await withClient({ env, clientName: "mcp-inspector" }, async (client) => {
      const list = await client.callTool({ name: "connect_platform", arguments: {} });
      assert.equal(list.structuredContent.kind, "platform_list");
      const byId = Object.fromEntries(list.structuredContent.platforms.map((p) => [p.id, p]));
      assert.equal(byId.google.connected, true);
      assert.equal(byId.linkedin.connected, true);
      assert.equal(byId.meta.connected, false);
      assert.match(list.content[0].text, /Meta Ads \(not connected\): \[Connect Meta Ads\]/);

      const connected = await client.callTool({ name: "connect_platform", arguments: { platform: "google" } });
      assert.equal(connected.structuredContent.kind, "connected");

      const notConnected = await client.callTool({ name: "connect_platform", arguments: { platform: "meta" } });
      assert.equal(notConnected.structuredContent.kind, "connect_platform");
      assert.equal(notConnected.structuredContent.canPoll, true);

      // A real tool call that fails because the platform is not connected becomes a card.
      const failing = await client.callTool({ name: "list_campaigns", arguments: { platform: "meta" } });
      assert.equal(failing.isError, true);
      assert.equal(failing.structuredContent.kind, "connect_platform");
      assert.equal(failing.structuredContent.platform.id, "meta");
      assert.equal(failing.structuredContent.retry.tool, "list_campaigns");
      const u = new URL(linksIn(failing.content[0].text).find((l) => l.includes("/mcp/meta/connect")));
      assert.equal(u.searchParams.get("utm_content"), "mcp-inspector");
      assert.equal(u.searchParams.get("utm_campaign"), "missing-connection");
    });
    await withClient({env: {...env, CODEX_THREAD_ID: conversation}, clientName:"codex-mcp-client"}, async (client) => {
      const list = await cardRequest(client, {}, conversation);
      assert.equal(list.structuredContent.platforms.length, ADVERTISED_PLATFORMS.length);
      for (const entry of list.structuredContent.platforms) {
        assert.equal(new URL(entry.url).hash, "#agent_thread=" + conversation);
      }
      const missing = await cardRequest(client, {platform:"meta"}, conversation, "list_campaigns");
      assert.equal(missing.structuredContent.kind, "connect_platform");
      assert.equal(new URL(missing.structuredContent.url).hash, "#agent_thread=" + conversation);
      assert.equal(JSON.stringify(missing.structuredContent.retry).includes(conversation), false);
      const connected = await cardRequest(client, {platform:"google"}, conversation);
      assert.equal(connected.structuredContent.kind, "connected");
      assert.equal(JSON.stringify(connected).includes(conversation), false);
    });
  } finally {
    backend.close();
  }
});

test("with a key but no backend answer: still returns a usable card, never a crash", async () => {
  await withClient({ env: { SYNTER_API_KEY: "syn_test", SYNTER_ARTIFACT_API_URL: "http://127.0.0.1:9" } }, async (client) => {
    const res = await client.callTool({ name: "connect_platform", arguments: { platform: "x" } });
    assert.equal(res.structuredContent.kind, "connect_platform");
    assert.equal(res.structuredContent.canPoll, false);
  });
});

function assertWorkspaceHelp(result, origin = "https://synterai.com") {
  const url = new URL(result.structuredContent.url);
  assert.equal(url.origin, origin);
  assert.equal(url.pathname, "/settings/credentials");
  assert.equal(url.hash, "");
  assert.equal(url.searchParams.get("source"), "mcp");
  assert.equal(url.searchParams.get("utm_source"), "mcp-server");
  assert.equal(url.searchParams.get("utm_medium"), "connect-card");
  assert.equal(url.searchParams.get("utm_campaign"), "connect-platform");
  assert.equal(url.searchParams.get("utm_content"), "codex");
  assert.equal(url.searchParams.get("mcp_version"), MCP_SERVER_VERSION);
  assert.equal(url.searchParams.get("mcp_transport"), "stdio");
}

test("GitHub scopes live consent to verified workspace membership and refuses ambiguous selection", async () => {
  let active = true;
  const selected = {id:4328, current:true};
  let workspaces = [selected];
  let warning;
  const backend = await fakeBackend((req, res) => {
    if (req.headers.authorization !== "Bearer syn_test" || req.url !== "/api/mcp/workspaces") {
      res.writeHead(401);
      res.end();
      return;
    }
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({success:true, current_workspace:{id:4328, active_member:active}, workspaces, warning, total: workspaces?.length, workspace_locked:true}));
  });
  try {
    const env = { SYNTER_API_KEY:"syn_test", SYNTER_ARTIFACT_API_URL:`http://127.0.0.1:${backend.address().port}` };
    await withClient({env: {...env, CODEX_THREAD_ID: conversation}, clientName:"codex"}, async (client) => {
      const res = await cardRequest(client, {platform:"github", workspaceId:17}, conversation);
      const url = new URL(res.structuredContent.url);
      assert.equal(url.pathname, "/settings/credentials/direct-connect");
      assert.equal(url.searchParams.get("workspaceId"), "4328");
      assert.equal(url.searchParams.get("platform"), "github");
      assert.equal(url.hash, "#agent_thread=" + conversation);
      for (const invalid of [undefined, [], [{id:17, current:true}], [selected, {id:17, current:true}], [{id:4328, current:false}]]) {
        workspaces = invalid;
        const blocked = await cardRequest(client, {platform:"github", workspaceId:17}, conversation);
        assert.equal(blocked.isError, true);
        assertWorkspaceHelp(blocked);
        if (invalid === undefined) assert.match(blocked.structuredContent.message, /WORKSPACE_LOOKUP_UNAVAILABLE/);
        assert.equal(JSON.stringify(blocked).includes(conversation), false);
      }
      workspaces = [selected];
      warning = {code:"WORKSPACE_MODE_MISMATCH"};
      const mismatch = await cardRequest(client, {platform:"github"}, conversation);
      assert.equal(mismatch.isError, true);
      assertWorkspaceHelp(mismatch);
      warning = undefined;
      active = false;
      const refused = await cardRequest(client, {platform:"github"}, conversation);
      assertWorkspaceHelp(refused);
      assert.equal(refused.isError, true);
      assert.match(refused.structuredContent.message, /membership/);
      assert.equal(JSON.stringify(refused).includes(conversation), false);
    });
    await withClient({clientName:"codex", env:{CODEX_THREAD_ID:conversation}}, async (client) => {
      const res = await cardRequest(client, {platform:"github"}, conversation);
      const url = new URL(res.structuredContent.url);
      assert.equal(url.pathname,"/settings/credentials");
      assert.equal(url.searchParams.get("connect"),"github");
      assert.equal(url.hash,"#agent_thread=" + conversation);
    });
  } finally {
    backend.close();
  }
});

test("GitHub shows a workspace check card during a service outage without starting consent", async () => {
  const backend = await fakeBackend((_req, res) => { res.writeHead(503); res.end(); });
  try {
    const env = {SYNTER_WEB_URL:"https://workspace.example.org", SYNTER_API_KEY:"syn_test", SYNTER_ARTIFACT_API_URL:`http://127.0.0.1:${backend.address().port}`};
    await withClient({env: {...env, CODEX_THREAD_ID: conversation}, clientName:"codex"}, async (client) => {
      const result = await cardRequest(client, {platform:"github", workspaceId:17}, conversation);
      assert.equal(result.structuredContent.kind, "connect_platform");
      assert.equal(result.isError, true);
      assert.match(result.structuredContent.message, /WORKSPACE_LOOKUP_UNAVAILABLE/);
      assertWorkspaceHelp(result, "https://workspace.example.org");
      assert.ok(result.content[0].text.includes(result.structuredContent.url));
      assert.equal(JSON.stringify(result).includes(conversation), false);
    });
  } finally { backend.close(); }
});
