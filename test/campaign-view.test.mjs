// Run npm run test:campaign-card to compile the package before these tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { campaignResult, CAMPAIGN_HTML } from "../dist/campaign-view.js";
import { Script } from "node:vm";
const campaign = {
  id: "21",
  name: "<demo>",
  cost: 304.34999999999997,
  clicks: 42,
  impressions: 4839,
  conversions: 0,
  cpa: 0,
  ads: [
    { name: "Other", campaign_id: "22" },
    { name: "Matched", campaign_id: "21" },
  ],
};
const args = { platform: "linkedin", account_id: "13" };
test("MCP Apps and text share campaign scope and formatted metrics", () => {
  const data = { account_id: "13", campaigns: [campaign] };
  const result = campaignResult(
    { result: { parsed: data } },
    args,
    true,
    false,
  );
  const panel = result._meta["synter/thread-card"].campaign_panels[0];
  assert.equal(panel.sections.Measurement.ctr, "0.87%");
  assert.equal(panel.sections.Measurement.cost, "304.35");
  assert.equal(panel.sections.Measurement.cpa, undefined);
  const text = campaignResult(data, args, false, false);
  assert.equal(text._meta, undefined);
  assert.doesNotMatch(text.content[0].text, /Other/);
  assert.equal(text.content[1].text, result.content[1].text);
  assert.doesNotMatch(text.content[1].text, /Other|<demo>/);
  assert.match(text.content[1].text, /Matched/);
  assert.throws(
    () => campaignResult({ ...data, account_id: "14" }, args, true, false),
    /scope/,
  );
  const unconfirmed = campaignResult(
    { campaigns: [campaign] },
    args,
    true,
    false,
  );
  const p = unconfirmed._meta["synter/thread-card"].campaign_panels[0];
  assert.equal(p.preview, true);
  assert.equal(p.unconfirmed, true);
  assert.match(unconfirmed.content[1].text, /Requested account .unconfirmed/);
  assert.doesNotMatch(unconfirmed.content[1].text, /Ask for a draft/);
  assert.equal(
    campaignResult({ ...data, success: false }, args, true, false),
    undefined,
  );
  assert.equal(
    campaignResult(data, args, true, true)._meta["synter/thread-card"]
      .campaign_panels[0].preview,
    true,
  );
});
test("campaign view is standalone and requests drafts only", () => {
  new Script(CAMPAIGN_HTML.split("<script>")[1].split("</script>")[0]);
  assert.match(CAMPAIGN_HTML, /ui\/message/);
  assert.match(CAMPAIGN_HTML, /Do not execute/);
  assert.doesNotMatch(CAMPAIGN_HTML, /tools\/call|innerHTML|fetch\(/);
});
