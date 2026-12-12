// Cards carry the official Synter mark (the file synterai.com serves), not a drawn "S".
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const { SYNTER_MARK_DATA_URI, SYNTER_MARK_SHA256 } = await import(new URL("../dist/brand.js", import.meta.url).href);
const { CONNECT_CARD_HTML } = await import(new URL("../dist/connect-card-ui.js", import.meta.url).href);
const { UPGRADE_CARD_HTML } = await import(new URL("../dist/upgrade-card-ui.js", import.meta.url).href);

test("embedded mark is byte-identical to apps/web/public/brand/synter-mark-black.png", () => {
  const bytes = Buffer.from(SYNTER_MARK_DATA_URI.split(",")[1], "base64");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), SYNTER_MARK_SHA256);
  assert.equal(SYNTER_MARK_SHA256, "33942fe6c2dd101dca68160c2fd9f66014fa4f8381c77c75565c24ecbd33bb9f");
  assert.deepEqual([...bytes.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
});

for (const [name, html] of [["connect", CONNECT_CARD_HTML], ["upgrade", UPGRADE_CARD_HTML]]) {
  test(`${name} card embeds the official mark and has no drawn S`, () => {
    assert.ok(html.includes(SYNTER_MARK_DATA_URI));
    assert.ok(!html.includes("__SYNTER_MARK__"));
    assert.doesNotMatch(html, /class="mark">S<|charAt\(0\)\.toUpperCase/);
    assert.doesNotMatch(html, /<script[^>]+src=/);
  });
}
