// Run npm run test:campaign-card to compile the package before these tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  campaignResult,
  CAMPAIGN_HTML,
  CAMPAIGN_MIME,
} from "../dist/campaign-view.js";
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
  assert.equal(
    panel.sections.Measurement.cost,
    "304.35 (currency unavailable)",
  );
  assert.equal(panel.sections.Measurement.cpa, undefined);
  const text = campaignResult(data, args, false, false);
  assert.equal(text._meta, undefined);
  assert.doesNotMatch(text.content[0].text, /Other/);
  assert.equal(text.content[1].text, result.content[1].text);
  assert.doesNotMatch(text.content[1].text, /Other|<demo>/);
  assert.match(text.content[1].text, /Matched/);
  const unmatched = campaignResult(
    { ...data, account_id: "14" },
    args,
    true,
    false,
  );
  assert.deepEqual(JSON.parse(unmatched.content[0].text).campaigns, []);
  assert.match(unmatched.content[1].text, /Results are partial/);
  assert.doesNotMatch(JSON.stringify(unmatched), /Matched|304.35/);
  const unconfirmed = campaignResult(
    { campaigns: [campaign] },
    args,
    true,
    false,
  );
  const p = unconfirmed._meta["synter/thread-card"].campaign_panels[0];
  assert.equal(p.preview, true);
  assert.equal(p.unconfirmed, true);
  assert.match(
    unconfirmed.content[1].text,
    /Requested account \(unconfirmed\)/,
  );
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
  assert.match(CAMPAIGN_HTML, /ui\/message/);
  assert.match(CAMPAIGN_HTML, /Do not execute/);
  assert.doesNotMatch(CAMPAIGN_HTML, /tools\/call|innerHTML|fetch\(/);
});

test("actual iframe handlers respect origin and keep unscoped cards read-only", () => {
  assert.equal(CAMPAIGN_MIME, "text/html;profile=mcp-app");
  const sent = [];
  const parent = { postMessage: (body, origin) => sent.push({ body, origin }) };
  let receive;
  function element(tag) {
    return {
      tag,
      children: [],
      textContent: "",
      isConnected: true,
      appendChild(child) {
        this.children.push(child);
      },
      replaceChildren() {
        this.children = [];
        this.textContent = "";
      },
      setAttribute() {},
      focus() {},
    };
  }
  const root = element("article");
  const all = (el) => [el, ...el.children.flatMap(all)];
  const find = (label) => all(root).find((n) => n.textContent === label);
  const sandbox = {
    window: {
      parent,
      addEventListener(type, fn) {
        if (type === "message") receive = fn;
      },
    },
    document: { querySelector: () => root, createElement: element },
    ResizeObserver: class {
      observe() {}
    },
  };
  const script = CAMPAIGN_HTML.split("<script>")[1].split("</script>")[0];
  new Script(script).runInNewContext(sandbox);
  assert.equal(sent[0].body.method, "ui/initialize");
  const post = (data, origin = "https://host.example") =>
    receive({ source: parent, origin, data: { jsonrpc: "2.0", ...data } });
  post({ id: 1, result: { hostCapabilities: {} } });
  assert.equal(sent[1].body.method, "ui/notifications/initialized");
  const show = (data, arguments_, origin) =>
    post(
      {
        method: "ui/notifications/tool-result",
        params: campaignResult(data, arguments_, true, false),
      },
      origin,
    );
  const data = {
    campaigns: [
      { ...campaign, status: "ACTIVE", currency: "USD", name: "Search" },
    ],
  };
  show(data, { platform: "linkedin" }, "https://wrong.example");
  assert.equal(root.children.length, 0);
  show(data, { platform: "linkedin" });
  assert.ok(find("Search"));
  assert.ok(find("$304.35"));
  assert.ok(find("Preview only. Changes unavailable."));
  assert.equal(find("Review a change"), undefined);
  show({ ...data, account_id: "13" }, args);
  find("Refresh settings").onclick();
  assert.ok(find("Copy request"));
  assert.equal(find("Send request to chat"), undefined);
  assert.equal(sent.length, 2);
  post({ method: "ui/notifications/tool-cancelled" });
  assert.equal(root.textContent, "Cancelled.");
});

test("nested budget micros and zero denominators are rendered accurately", () => {
  const row = {
    ...campaign,
    daily_budget: { currency: "EUR", amount_micros: "1500000" },
    conversions: "0.00",
    cpa: 0,
  };
  const result = campaignResult(
    { account_id: "13", campaigns: [row] },
    args,
    true,
    false,
  );
  const sections =
    result._meta["synter/thread-card"].campaign_panels[0].sections;
  assert.equal(sections["Delivery & budget"].daily_budget, "€1.50");
  assert.ok(!Object.hasOwn(sections.Measurement, "cpa"));
  assert.doesNotMatch(result.content[1].text, /cpa =/);
});

test("mixed pages keep scoped rows, drop foreign totals and omit absent ROAS", () => {
  const data = {
    campaigns: [
      null,
      { ...campaign, account_id: "14", name: "Excluded" },
      { ...campaign, account_id: "13", roas: null },
    ],
    summary: { total: 900 },
  };
  const result = campaignResult(data, args, true, false);
  const card = result._meta["synter/thread-card"];
  assert.equal(card.omitted, 2);
  assert.equal(card.campaign_panels.length, 1);
  assert.equal(card.campaign_panels[0].sections.Measurement.roas, undefined);
  assert.doesNotMatch(JSON.stringify(result), /Excluded|900/);
  assert.match(result.content[1].text, /Results are partial/);
});

test("a scoped account with no campaigns is a successful empty read", () => {
  const empty = { success: true, account_id: "13", campaigns: [] };
  const result = campaignResult(empty, args, true, false);
  assert.deepEqual(JSON.parse(result.content[0].text), empty);
  assert.match(result.content[1].text, /No campaigns matched/);
  assert.equal(result._meta["synter/thread-card"].omitted, 0);
});

test("ad destinations are inert and exclude credentials, whitespace and query secrets", () => {
  const ads = [
    "https://[::ffff:127.0.0.1]/private",
    "https://127.0.0.1/private",
    "https://localhost/private",
    "https://example.org /path?token=private",
    "https://user:private@example.org/",
    "https://example.org/demo?token=private#private",
  ].map((destination_url) => ({ destination_url }));
  const r = campaignResult(
    { account_id: "13", campaigns: [{ ...campaign, ads }] },
    args,
    true,
    false,
  );
  const display = r.content[1].text;
  assert.match(display, /Host example\.org · Path \/demo/);
  assert.doesNotMatch(display, /private|https:|\/path/);
});

test("account hints cannot attach child inventories and confirmed pages retain pagination", () => {
  const hint = campaignResult({ campaigns: [campaign] }, args, true, false);
  assert.doesNotMatch(JSON.stringify(hint), /Matched|Other/);
  const result = campaignResult(
    {
      success: true,
      account_id: "13",
      campaigns: [campaign, null],
      has_more: true,
      next_cursor: "abc",
    },
    args,
    false,
    false,
  );
  const page = JSON.parse(result.content[0].text);
  assert.equal(page.success, true);
  assert.equal(page.account_id, "13");
  assert.equal(page.next_cursor, "abc");
  assert.equal(page.has_more, true);
  assert.equal(page.partial, true);
});

test("withhold records with foreign campaign IDs in nested child objects", () => {
  const ads = [
    { name: "Foreign", audiences: [{ campaign_id: "33" }] },
    { name: "Keep", audiences: [{ campaign_id: "21" }] },
  ];
  const result = campaignResult(
    { account_id: "13", campaigns: [{ ...campaign, ads }] },
    args,
    true,
    false,
  );
  assert.doesNotMatch(JSON.stringify(result), /Foreign/);
  assert.match(result.content[1].text, /Keep/);
});

test("unmatched nested records cannot restore foreign summaries and sensitive labels stay out of presentation", () => {
  const ads = [
    { name: "Bearer_token" },
    { name: "PASSWORD = sample" },
    { name: "Foreign", account_id: "44" },
  ];
  const result = campaignResult(
    {
      account_id: "13",
      campaigns: [{ ...campaign, ads }],
      summary: { total: 722 },
    },
    args,
    true,
    false,
  );
  const raw = JSON.parse(result.content[0].text);
  assert.equal(raw.partial, true);
  assert.equal(raw.summary, undefined);
  assert.doesNotMatch(JSON.stringify(raw.campaigns), /Foreign/);
  assert.doesNotMatch(result.content[1].text, /Bearer_token|PASSWORD/);
  assert.doesNotMatch(JSON.stringify(result._meta), /Bearer_token|PASSWORD/);
});

test("Meta pages keep their cursor when the provider prefixes the same account", () => {
  const result = campaignResult(
    {
      account_id: "act_13",
      campaigns: [
        { id: "21", account_id: "13" },
        { id: "22", account_id: "act_14" },
      ],
      has_more: true,
      next_cursor: "next",
    },
    { platform: "META", account_id: "13" },
    true,
    false,
  );
  const page = JSON.parse(result.content[0].text);
  assert.equal(page.partial, true);
  assert.equal(page.account_id, "act_13");
  assert.equal(page.next_cursor, "next");
  assert.equal(page.has_more, true);
  assert.deepEqual(
    page.campaigns.map((row) => row.id),
    ["21"],
  );
});

test("row-confirmed pages can paginate without an account envelope, hints alone cannot", () => {
  for (const confirmed of [true, false]) {
    const result = campaignResult(
      {
        campaigns: [
          { id: "21", ...(confirmed ? { account_id: "13" } : {}) },
          null,
        ],
        next_cursor: "next",
        has_more: true,
      },
      { platform: "LINKEDIN", account_id: "13" },
      false,
      false,
    );
    const page = JSON.parse(result.content[0].text);
    assert.equal(page.partial, true);
    assert.equal(page.next_cursor, confirmed ? "next" : undefined);
    assert.equal(page.has_more, confirmed ? true : undefined);
  }
});

test("CTR accepts tagged rates and never guesses a unit or overrides actual counts", () => {
  for (const [ctr, expected] of [
    [{ value: 5.23, unit: "percent" }, "5.23%"],
    [{ value: 0.0523, unit: "ratio" }, "5.23%"],
    [{ value: 0, unit: "percentage_points" }, "0.00%"],
    [{ value: 5 }, undefined],
    [{ value: "5%", unit: "ratio" }, undefined],
  ]) {
    const read = (rest) =>
      campaignResult(
        { account_id: "13", campaigns: [{ id: "21", ctr, ...rest }] },
        args,
        true,
        false,
      )._meta["synter/thread-card"].campaign_panels[0].sections.Measurement.ctr;
    assert.equal(read({}), expected);
    assert.equal(read({ clicks: 42, impressions: 4839 }), "0.87%");
  }
});

test("effective-only, shared and mixed-currency budgets cannot become campaign drafts", () => {
  for (const [budget, expected] of [
    [{ effective_daily_budget: 5 }, false],
    [{ daily_budget: 5, budget_level: "ad_group" }, false],
    [{ daily_budget: { amount: 5, currency: "EUR" } }, false],
    [{ daily_budget: 5 }, true],
  ]) {
    const panel = campaignResult(
      {
        account_id: "13",
        campaigns: [{ id: "21", currency: "USD", ...budget }],
      },
      args,
      true,
      false,
    )._meta["synter/thread-card"].campaign_panels[0];
    assert.equal(panel.canDraftBudget, expected);
  }
});
test("foreign rows past display limit and fully foreign pages never reach either output", () => {
  for (const apps of [true, false])
    for (const count of [0, 1, 13]) {
      const local = Array.from({ length: count }, (_, i) => ({
        id: String(100 + i),
        account_id: "13",
      }));
      const data = {
        campaigns: [
          ...local,
          { id: "25", account_id: "14", name: "Other account" },
        ],
      };
      const r = campaignResult(data, args, apps, false);
      const page = JSON.parse(r.content[0].text);
      assert.equal(page.omitted, 1);
      assert.equal(page.partial, true);
      assert.deepEqual(page.campaigns, local);
      assert.doesNotMatch(JSON.stringify(r), /Other account/);
    }
});
