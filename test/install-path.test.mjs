// Install-path guarantees: no key needed to start, clear signup hint, mcpb manifest.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

async function withClient(extraEnv, fn) {
  const env = { PATH: process.env.PATH ?? "", ...extraEnv };
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env,
    stderr: "ignore",
  });
  const client = new Client({ name: "install-path-test", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    return await fn(client);
  } finally {
    await client.close();
  }
}

test("server.json and manifest.json mark the API key optional", () => {
  const server = JSON.parse(read("server.json"));
  const key = server.packages[0].environmentVariables.find((e) => e.name === "SYNTER_API_KEY");
  assert.equal(key.isRequired, false);
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.user_config.api_key.required, false);
});

for (const [label, env] of [
  ["unset", {}],
  ["empty", { SYNTER_API_KEY: "" }],
  ["unexpanded ${SYNTER_API_KEY}", { SYNTER_API_KEY: "${SYNTER_API_KEY}" }],
  ["unexpanded ${user_config.api_key}", { SYNTER_API_KEY: "${user_config.api_key}" }],
]) {
  test(`key ${label}: lists tools, reads return sandbox data, live writes return a signup hint`, async () => {
    await withClient(env, async (client) => {
      const { tools } = await client.listTools();
      assert.equal(tools.length, 61);
      const read = await client.callTool({ name: "list_campaigns", arguments: { platform: "google" } });
      assert.ok(!read.isError);
      assert.equal(JSON.parse(read.content[0].text).sandbox, true);
      const write = await client.callTool({
        name: "pause_campaign",
        arguments: { platform: "google", campaign_id: "123" },
      });
      assert.equal(write.isError, true);
      const text = write.content[0].text;
      assert.match(text, /SYNTER_API_KEY not set/);
      assert.match(text, /https:\/\/synterai\.com\/sign-up\?source=mcp/);
      assert.match(text, /--demo/);
    });
  });
}

test("tool descriptions no longer claim a blanket $0.25 per write", async () => {
  await withClient({}, async (client) => {
    const { tools } = await client.listTools();
    for (const tool of tools) {
      assert.doesNotMatch(tool.description, /\$0\.25 per verified write/, tool.name);
    }
  });
});

test("README has one-click installs and a working Quick Start", () => {
  const readme = read("README.md");
  assert.match(readme, /vscode\.dev\/redirect\/mcp\/install\?name=synter-ads/);
  assert.match(readme, /gemini extensions install https:\/\/github\.com\/Synter-Media-AI\/mcp-server/);
  assert.ok(readme.includes("**Any MCP client (hosted)**"), "README needs a generic hosted MCP install");
  assert.ok(readme.includes("**Any MCP client (local)**"), "README needs a generic local stdio install");
  assert.doesNotMatch(readme, /\b(Claude|ChatGPT|Cursor|Codex)\b/, "README must not name other AI clients");
  assert.ok(!readme.includes("node examples/weekly-report"), "Quick Start must not depend on a git clone");
  assert.ok(!readme.includes("\u2014"), "no em dashes in README");
});
