import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import {
  THREAD_CARD_KEY,
  THREAD_CARD_URI,
  threadCard,
  threadMarkdown,
} from "../dist/thread-card.js";

test("every published stdio tool has a resolvable view on an Apps host", async () => {
  const client = new Client(
    { name: "card-test", version: "1" },
    {
      capabilities: {
        extensions: {
          "io.modelcontextprotocol/ui": {
            mimeTypes: ["text/html;profile=mcp-app"],
          },
        },
      },
    },
  );
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [new URL("../dist/index.js", import.meta.url).pathname, "--demo"],
      stderr: "ignore",
    }),
  );
  try {
    const { tools } = await client.listTools();
    const uris = new Set(
      (await client.listResources()).resources.map((resource) => resource.uri),
    );
    assert.ok(tools.length > 50);
    assert.equal(tools.find(t => t.name === "connect_platform")._meta.ui.resourceUri, "ui://synter/connect-card");
    for (const tool of tools)
      assert.ok(uris.has(tool._meta?.ui?.resourceUri), tool.name);
    assert.match(
      (await client.readResource({ uri: THREAD_CARD_URI })).contents[0].text,
      /Portable Markdown/,
    );
    const result = await client.callTool({
      name: "list_campaigns",
      arguments: { platform: "google" },
    });
    assert.equal(result._meta[THREAD_CARD_KEY].source, "Demo");
    assert.match(result.content.at(-1).text, /\|.*\|/);
  } finally {
    await client.close();
  }
});

test("CLI receives the snapshot after original JSON without requesting UI", async () => {
  const client = new Client(
    { name: "terminal", version: "1" },
    { capabilities: {} },
  );
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [new URL("../dist/index.js", import.meta.url).pathname, "--demo"],
      stderr: "ignore",
    }),
  );
  try {
    assert.ok(
      (await client.listTools()).tools.every((tool) => !tool._meta?.ui),
    );
    const result = await client.callTool({
      name: "list_campaigns",
      arguments: { platform: "google" },
    });
    assert.ok(JSON.parse(result.content[0].text).sandbox);
    assert.match(result.content.at(-1).text, /\|.*\|/);
  } finally {
    await client.close();
  }
});

test("tool snapshots preserve graph edges, source state, zeroes and missing values", () => {
  const graph = threadCard("journey", {
    graph: { edges: [{ source: "Start", target: 'Done"]' }] },
  });
  assert.deepEqual(graph.edges, [{ from: "Start", to: 'Done"]' }]);
  assert.match(threadMarkdown(graph), /n0 --> n1/);
  // https://mermaid.js.org/syntax/flowchart.html#entity-codes-to-escape-characters
  assert.ok(threadMarkdown(graph).includes('n1["Done#34;#93;"]'));
  const card = threadCard(
    "social",
    {
      posts: [
        { title: "A | B", reach: 0, api_key: "private" },
        { title: "C", reach: null },
        { title: "D", reach: 7 },
      ],
    },
    { workspace_id: "w1" },
  );
  assert.equal(card.chart, "reach");
  assert.equal(card.rows[1][1], "—");
  assert.match(threadMarkdown(card), /A &#124; B \| 0/);
  assert.doesNotMatch(threadMarkdown(card), /private/);
  const failed = threadCard("report", {
    success: false,
    rows: [{ name: "Search", clicks: 5 }],
  });
  assert.equal(failed.source, "Unavailable");
  assert.equal(failed.group, "");
  assert.deepEqual(failed.rows, []);
});

test("native sheet columns retain order and hide credential columns", () => {
  const card = threadCard("read_sheet", {
    columns: ["Channel", "api_key", "Bookings"],
    rows: [
      ["Organic", "private", 0],
      ["Paid", "private", 2],
    ],
  });
  assert.deepEqual(card.fields, ["Channel", "Bookings"]);
  assert.deepEqual(card.rows, [
    ["Organic", "0"],
    ["Paid", "2"],
  ]);
});

test("headerless matrices keep numeric positions without exposing unknown text", () => {
  const card = threadCard("report", [[0, "private", 5], [2]]);
  assert.deepEqual(card.fields, ["Column 1", "Column 3"]);
  assert.deepEqual(card.rows, [["0", "5"], ["2", "—"]]);
  assert.deepEqual(threadCard("report", { columns: ["pin"], rows: [[1234]] }).fields, []);
});

test("lists of values remain readable and preserve false, zero and missing rows", () => {
  const card = threadCard("list_ids", ["A | B", 0, false, null]);
  assert.deepEqual(card.fields, ["value"]);
  assert.deepEqual(card.rows, [["A | B"], ["0"], ["false"], ["—"]]);
  assert.ok(threadMarkdown(card).includes("A &#124; B"));
});
