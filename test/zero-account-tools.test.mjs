import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import {
  isBlockedIp,
  normalizePublicUrl,
  safePublicFetch,
  runZeroAccountTool,
  ZERO_ACCOUNT_TOOLS,
} from "../dist/zero-account-tools.js";

const SAMPLE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="theme-color" content="#9CFF5A" />
  <title>AcmeCloud | Fast Edge Networking for DevOps</title>
  <meta name="description" content="AcmeCloud gives engineering teams zero-config edge networking and instant observability." />
  <meta property="og:site_name" content="AcmeCloud" />
  <meta property="og:title" content="AcmeCloud Edge Networking" />
  <meta property="og:description" content="Zero-config edge networking for modern engineering teams." />
  <meta property="og:image" content="https://acmecloud.example/og.png" />
  <link rel="canonical" href="https://acmecloud.example/" />
  <link rel="icon" href="/favicon.svg" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">
  {"@context":"https://schema.org","@type":"Organization","name":"AcmeCloud","url":"https://acmecloud.example"}
  </script>
  <script src="https://www.googletagmanager.com/gtm.js?id=GTM-ACME99"></script>
  <script src="https://www.googletagmanager.com/gtag/js?id=G-ACME123456"></script>
  <script>fbq('init', '123456789012345');</script>
  <script src="https://us.i.posthog.com/static/array.js"></script>
</head>
<body style="background:#171A20;color:#EFE3C8;font-family:'Space Grotesk', sans-serif">
  <h1>Zero-Config Edge Networking for DevOps Teams</h1>
  <p>Trusted by 12,000+ engineering teams with SOC 2 compliance. Free tier starts at $0/mo; Pro $20/mo.</p>
  <a href="/signup">Start Free</a>
  <a href="/docs">Docs</a>
  <a href="/pricing">Pricing</a>
  <a href="https://github.com/acmecloud">GitHub</a>
  <a href="https://linkedin.com/company/acmecloud">LinkedIn</a>
</body>
</html>`;

const SAMPLE_CSS = `:root { --accent: #9CFF5A; --ink: #171A20; --surface: #F4F5F1; } body { font-family: "Inter", sans-serif; color: #171A20; }`;
const SAMPLE_ROBOTS = `User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: Bytespider\nDisallow: /\n`;
const SAMPLE_LLMS = `# AcmeCloud\n\n> Zero-config edge networking for engineering teams.\n\n- [Docs](https://acmecloud.example/docs)\n- [Pricing](https://acmecloud.example/pricing)\n`;
const SAMPLE_SITEMAP = `<?xml version="1.0" encoding="UTF-8"?><urlset><url><loc>https://acmecloud.example/</loc></url><url><loc>https://acmecloud.example/docs</loc></url><url><loc>https://acmecloud.example/pricing</loc></url></urlset>`;

function mockDeps() {
  return {
    lookupImpl: async () => [{ address: "93.184.216.34", family: 4 }],
    fetchImpl: async (input) => {
      const url = String(input);
      if (url.endsWith("/robots.txt")) {
        return new Response(SAMPLE_ROBOTS, { status: 200, headers: { "content-type": "text/plain" } });
      }
      if (url.endsWith("/llms.txt")) {
        return new Response(SAMPLE_LLMS, { status: 200, headers: { "content-type": "text/markdown" } });
      }
      if (url.endsWith("/llms-full.txt")) {
        return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain" } });
      }
      if (url.endsWith("/sitemap.xml")) {
        return new Response(SAMPLE_SITEMAP, { status: 200, headers: { "content-type": "application/xml" } });
      }
      if (url.endsWith("/styles.css")) {
        return new Response(SAMPLE_CSS, { status: 200, headers: { "content-type": "text/css" } });
      }
      return new Response(SAMPLE_HTML, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
    },
  };
}

test("SSRF guard blocks private, loopback, link-local, metadata, and IPv4-mapped IPv6 addresses", async () => {
  for (const blocked of [
    "127.0.0.1",
    "10.0.0.1",
    "172.16.0.5",
    "192.168.1.10",
    "169.254.169.254",
    "100.64.0.1",
    "::1",
    "fe80::1",
    "fc00::1",
    "::ffff:127.0.0.1",
    "::ffff:169.254.169.254",
  ]) {
    assert.equal(isBlockedIp(blocked), true, `expected ${blocked} to be blocked`);
  }
  assert.equal(isBlockedIp("93.184.216.34"), false);
  assert.equal(isBlockedIp("2606:2800:220:1:248:1893:25c8:1946"), false);

  for (const badUrl of [
    "http://localhost:3000",
    "http://127.0.0.1/admin",
    "http://169.254.169.254/latest/meta-data/",
    "http://metadata.google.internal/computeMetadata/v1/",
    "file:///etc/passwd",
    "https://user:pass@example.com",
  ]) {
    assert.throws(() => normalizePublicUrl(badUrl), /Blocked|Unsupported|credentials|Invalid/i);
  }

  // DNS rebinding / redirect to private IP must also fail closed
  await assert.rejects(
    () =>
      safePublicFetch(
        "https://rebind.example",
        {},
        {
          lookupImpl: async () => [{ address: "169.254.169.254", family: 4 }],
          fetchImpl: async () => new Response("never"),
        },
      ),
    /Blocked private or reserved DNS target/,
  );
});

test("all 10 zero-account tools execute cleanly with mocked public fetches", async () => {
  const deps = mockDeps();

  const aeo = await runZeroAccountTool("audit_aeo_readiness", { url: "https://acmecloud.example" }, deps);
  assert.equal(aeo.requires_account, false);
  assert.ok(aeo.score >= 80, `expected high AEO score, got ${aeo.score}`);
  assert.equal(aeo.ai_crawler_policies.GPTBot, "allowed");
  assert.equal(aeo.ai_crawler_policies.Bytespider, "blocked");

  const llms = await runZeroAccountTool("generate_llms_txt", { url: "https://acmecloud.example" }, deps);
  assert.match(llms.llms_txt, /# AcmeCloud/);
  assert.match(llms.llms_txt, /https:\/\/acmecloud\.example\/pricing/);

  const schema = await runZeroAccountTool(
    "generate_jsonld_schema",
    {
      url: "https://acmecloud.example",
      starting_price_usd: 20,
      faqs: [{ question: "Is there a free tier?", answer: "Yes, free tier starts at $0/mo." }],
    },
    deps,
  );
  assert.deepEqual(schema.generated_types, ["Organization", "SoftwareApplication", "FAQPage"]);
  assert.match(schema.html_snippet, /application\/ld\+json/);

  const cro = await runZeroAccountTool("audit_landing_page_cro", { url: "https://acmecloud.example" }, deps);
  assert.ok(cro.score >= 85, `expected high CRO score, got ${cro.score}`);
  assert.equal(cro.metrics.h1_count, 1);

  const pixels = await runZeroAccountTool("audit_tracking_pixels", { url: "https://acmecloud.example" }, deps);
  const ids = pixels.detected.map((p) => p.id);
  assert.ok(ids.includes("gtm"));
  assert.ok(ids.includes("ga4"));
  assert.ok(ids.includes("meta_pixel"));
  assert.ok(ids.includes("posthog"));

  const brand = await runZeroAccountTool("extract_brand_kit", { url: "https://acmecloud.example" }, deps);
  assert.equal(brand.brand_name, "AcmeCloud");
  assert.ok(brand.color_palette.includes("#9CFF5A"));
  assert.ok(brand.fonts.includes("Space Grotesk") || brand.fonts.includes("Inter"));
  assert.equal(brand.social_profiles.github, "https://github.com/acmecloud");

  const adCopy = await runZeroAccountTool("generate_ad_copy_kit", { url: "https://acmecloud.example" }, deps);
  assert.equal(adCopy.google_search_rsa.headline_count, 15);
  assert.equal(adCopy.google_search_rsa.description_count, 4);
  assert.equal(adCopy.google_search_rsa.all_within_limits, true);

  const utm = await runZeroAccountTool("build_utm_plan", {
    base_url: "https://acmecloud.example/signup?ref=mcp",
    campaign: "Q1 DevOps Launch!",
    channels: ["google_search", "reddit_paid", "outbound_email"],
  });
  assert.equal(utm.campaign, "q1_devops_launch");
  assert.equal(utm.links.length, 3);
  assert.match(utm.links[0].tagged_url, /ref=mcp/);
  assert.match(utm.links[0].tagged_url, /utm_source=google&utm_medium=cpc&utm_campaign=q1_devops_launch/);

  const outbound = await runZeroAccountTool(
    "draft_cold_outbound",
    {
      target_url: "https://acmecloud.example",
      your_product: "Synter",
      your_value_prop: "audits AEO, pixels, and paid spend from your coding agent",
    },
    deps,
  );
  assert.equal(outbound.sequence.length, 3);
  for (const touch of outbound.sequence) {
    assert.ok(!/https?:\/\//i.test(touch.body), "cold outbound draft must contain zero raw links");
    assert.ok(!touch.body.includes("\u2014"), "cold outbound draft must contain zero em dashes");
  }

  const gate = await runZeroAccountTool("check_pr_growth_readiness", { url: "https://acmecloud.example" }, deps);
  assert.equal(gate.verdict, "PASS");
  assert.ok(gate.combined_score >= 80);

  // 11. run_free_marketing_audit
  const audit = await runZeroAccountTool("run_free_marketing_audit", { url: "https://acmecloud.example" }, deps);
  assert.equal(audit.requires_account, false);
  assert.ok(audit.overall_score >= 80);
  assert.match(audit.markdown_report, /Free Website & Marketing Readiness Audit/);

  // 12. generate_marketing_report
  const report = await runZeroAccountTool(
    "generate_marketing_report",
    {
      title: "Q1 Growth Scorecard",
      url: "https://acmecloud.example",
      channels: [
        { channel: "Google Search", spend: 2000, impressions: 40000, clicks: 1600, conversions: 64, revenue: 9600 },
        { channel: "LinkedIn Ads", spend: 1500, impressions: 50000, clicks: 300, conversions: 15, revenue: 3000 },
      ],
    },
    deps,
  );
  assert.equal(report.blended.total_spend_usd, 3500);
  assert.equal(report.blended.total_conversions, 79);
  assert.match(report.markdown_report, /Q1 Growth Scorecard/);
  assert.ok(report.recommendations.length >= 1);

  // 13. plan_search_keywords
  const kw = await runZeroAccountTool(
    "plan_search_keywords",
    { url: "https://acmecloud.example", competitors: ["Tailscale", "Cloudflare"] },
    deps,
  );
  assert.equal(kw.clusters.length, 4);
  assert.ok(kw.total_keywords >= 15);
  assert.ok(kw.negative_keyword_shield.includes("jobs"));

  // 14. build_media_plan
  const media = await runZeroAccountTool(
    "build_media_plan",
    { url: "https://acmecloud.example", monthly_budget_usd: 10000, acv_usd: 2400 },
    deps,
  );
  assert.equal(media.monthly_budget_usd, 10000);
  assert.equal(media.business_model, "plg_devtool");
  assert.equal(media.channel_allocations.reduce((s, c) => s + c.share_pct, 0), 100);
  assert.equal(media.rollout_phases.length, 3);

  // 15. calculate_marketing_metrics
  const calc = await runZeroAccountTool("calculate_marketing_metrics", {
    mode: "full",
    ad_spend_usd: 2000,
    revenue_usd: 8000,
    gross_margin_pct: 75,
    aov_or_ltv_usd: 300,
    conversion_rate_pct: 4,
    target_roas: 3,
    control_visitors: 2000,
    control_conversions: 60,
    variant_visitors: 2000,
    variant_conversions: 96,
  });
  assert.equal(calc.roas_calculator.roas, 4);
  assert.equal(calc.roas_calculator.profitable, true);
  assert.equal(calc.cpc_bid_calculator.recommended_target_cpc_usd, 4);
  assert.equal(calc.ab_test_calculator.is_significant_95, true);
  assert.equal(calc.ab_test_calculator.winner, "variant");
});

test("stdio server executes zero-account tools with SYNTER_API_KEY unset and zero flags", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [new URL("../dist/index.js", import.meta.url).pathname],
    env: { PATH: process.env.PATH ?? "", SYNTER_API_KEY: "" },
    stderr: "ignore",
  });
  const client = new Client({ name: "zero-account-stdio-test", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    const res = await client.callTool({
      name: "build_utm_plan",
      arguments: {
        base_url: "https://synterai.com/signup",
        campaign: "zero_friction_proof",
        channels: ["google_search", "reddit_paid"],
      },
    });
    assert.ok(!res.isError, "zero-account tool must succeed with empty SYNTER_API_KEY");
    const parsed = JSON.parse(res.content[0].text);
    assert.equal(parsed.requires_account, false);
    assert.equal(parsed.links.length, 2);
  } finally {
    await client.close();
  }
});

test("calculate_marketing_metrics rejects impossible and out-of-range inputs", async () => {
  const invalidCases = [
    { mode: "ab_test", control_visitors: 100, control_conversions: 120, variant_visitors: 100, variant_conversions: 10 },
    { mode: "ab_test", control_visitors: 100, control_conversions: 10, variant_visitors: 50, variant_conversions: 55 },
    { mode: "ab_test", control_visitors: 100.5, control_conversions: 10, variant_visitors: 100, variant_conversions: 12 },
    { mode: "ab_test", control_visitors: 0, control_conversions: 0, variant_visitors: 100, variant_conversions: 10 },
    { mode: "roas", ad_spend_usd: -500, revenue_usd: 1000 },
    { mode: "roas", ad_spend_usd: 0, revenue_usd: 1000 },
    { mode: "roas", ad_spend_usd: 1000, revenue_usd: 4000, gross_margin_pct: 150 },
    { mode: "roas", ad_spend_usd: 1000, revenue_usd: 4000, gross_margin_pct: 0 },
    { mode: "cpc_bid", aov_or_ltv_usd: 200, conversion_rate_pct: -5 },
    { mode: "cpc_bid", aov_or_ltv_usd: 200, conversion_rate_pct: 120 },
    { mode: "cpc_bid", aov_or_ltv_usd: 200, conversion_rate_pct: 4, target_roas: 0 },
    { mode: "unknown_mode", ad_spend_usd: 100 },
    { mode: "full" },
  ];

  for (const args of invalidCases) {
    await assert.rejects(
      () => runZeroAccountTool("calculate_marketing_metrics", args),
      /Invalid|Provide inputs/,
      `expected rejection for ${JSON.stringify(args)}`,
    );
  }
});

test("build_media_plan classifies SaaS/DevTool mentioning Shopify integration as plg_devtool, and real storefront as ecommerce", async () => {
  const saasHtml = `<!doctype html><html><head><title>Synter | AI Ad Platform & MCP SDK</title><meta property="og:site_name" content="Synter" /></head><body><h1>Open-source MCP and API for 30+ ad platforms</h1><p>Developer SDK and AI agents for Google Ads, Meta, LinkedIn, and Shopify integration.</p></body></html>`;
  const storeHtml = `<!doctype html><html><head><title>GlowCo Skincare</title><script src="https://cdn.shopify.com/s/files/1/store.js"></script></head><body><h1>Organic Skincare</h1><a href="/collections/all">Shop Now</a><button>Add to Cart</button><p>Free shipping over $50</p></body></html>`;

  const saasPlan = await runZeroAccountTool(
    "build_media_plan",
    { url: "https://synter.example", monthly_budget_usd: 5000 },
    {
      lookupImpl: async () => [{ address: "93.184.216.34", family: 4 }],
      fetchImpl: async () => new Response(saasHtml, { status: 200, headers: { "content-type": "text/html" } }),
    },
  );
  assert.equal(saasPlan.business_model, "plg_devtool");

  const ecomPlan = await runZeroAccountTool(
    "build_media_plan",
    { url: "https://glowco.example", monthly_budget_usd: 5000 },
    {
      lookupImpl: async () => [{ address: "93.184.216.34", family: 4 }],
      fetchImpl: async () => new Response(storeHtml, { status: 200, headers: { "content-type": "text/html" } }),
    },
  );
  assert.equal(ecomPlan.business_model, "ecommerce");
});

test("hosted code/package URLs (GitHub, npm) derive project name, scope llms.txt to repo, and clean keyword slugs", async () => {
  const githubHtml = `<!doctype html><html><head><meta property="og:site_name" content="GitHub" /><title>GitHub - Synter-Media-AI/mcp-server: Open-source MCP for 30+ ad platforms</title><meta name="description" content="Open-source MCP server for paid media reporting and campaign automation." /></head><body>
    <nav><a href="/features">Features</a><a href="/pricing">Pricing</a><a href="/enterprise">Enterprise</a></nav>
    <h1>Synter-Media-AI/mcp-server</h1>
    <a href="/Synter-Media-AI/mcp-server/tree/main/skills">Agent Skills</a>
    <a href="/Synter-Media-AI/mcp-server/releases">Releases</a>
    <a href="/Synter-Media-AI/mcp-server/stargazers">Stargazers</a>
    <h2>Paid media reporting and campaign automation</h2>
  </body></html>`;
  const ghDeps = {
    lookupImpl: async () => [{ address: "140.82.113.4", family: 4 }],
    fetchImpl: async (input) => {
      if (String(input).endsWith("/sitemap.xml")) return new Response("Not Found", { status: 404 });
      return new Response(githubHtml, { status: 200, headers: { "content-type": "text/html" } });
    },
  };

  const llms = await runZeroAccountTool(
    "generate_llms_txt",
    { url: "https://github.com/Synter-Media-AI/mcp-server" },
    ghDeps,
  );
  assert.equal(llms.brand_name, "Synter-Media-AI/mcp-server");
  assert.equal(llms.canonical_url, "https://github.com/Synter-Media-AI/mcp-server");
  const emittedBullets = (llms.llms_txt.match(/^- \[[^\]]+\]\([^)]+\)$/gm) ?? []).length;
  assert.equal(llms.links_included, emittedBullets, "links_included must equal exact count of emitted markdown link bullets");
  assert.equal(llms.next_step, undefined, "tool outputs must not include promotional next_step boilerplate");
  assert.ok(!llms.llms_txt.startsWith("# GitHub\n"), "must not infer GitHub as brand name");
  assert.match(llms.llms_txt, /Canonical URL: https:\/\/github\.com\/Synter-Media-AI\/mcp-server/);
  assert.ok(!llms.llms_txt.includes("https://github.com/features"), "must exclude generic github.com/features nav link");
  assert.ok(!llms.llms_txt.includes("https://github.com/pricing"), "must exclude generic github.com/pricing nav link");
  assert.ok(!llms.llms_txt.includes("/stargazers"), "must exclude noisy stargazers link");
  assert.ok(llms.llms_txt.includes("https://github.com/Synter-Media-AI/mcp-server/tree/main/skills"), "must retain repo-scoped links");
  assert.match(llms.hosted_platform_note, /canonical product marketing domain/i);

  const kw = await runZeroAccountTool(
    "plan_search_keywords",
    { url: "https://github.com/Synter-Media-AI/mcp-server" },
    ghDeps,
  );
  assert.equal(kw.repository, "Synter-Media-AI/mcp-server");
  assert.equal(kw.brand, "Synter MCP Server");
  assert.equal(kw.next_step, undefined, "plan_search_keywords must not include promotional next_step boilerplate");
  assert.ok(!kw.primary_category.includes("synter-media-ai"), "category should not embed raw GitHub org slug");
  const allKeywords = kw.clusters.flatMap((c) => c.keywords);
  assert.ok(!allKeywords.some((k) => /synter-media-ai\/mcp-server/i.test(k)), "brand keywords must use clean human brand, not org/repo slug");
  assert.ok(!allKeywords.some((k) => /platforms report|report run|campaigns synter|mcp-server software|platforms software/i.test(k)), "must not produce cross-sentence or redundant noun artifacts");
  assert.match(kw.hosted_platform_note, /GitHub/);
});

test("calculate_marketing_metrics and build_media_plan advertise strict JSON Schema numeric bounds and omit promotional next_step", async () => {
  const calcTool = ZERO_ACCOUNT_TOOLS.find((t) => t.name === "calculate_marketing_metrics");
  assert.ok(calcTool);
  const props = calcTool.inputSchema.properties;
  assert.equal(props.ad_spend_usd.minimum, 0);
  assert.equal(props.revenue_usd.minimum, 0);
  assert.equal(props.gross_margin_pct.exclusiveMinimum, 0);
  assert.equal(props.gross_margin_pct.maximum, 100);
  assert.equal(props.conversion_rate_pct.exclusiveMinimum, 0);
  assert.equal(props.conversion_rate_pct.maximum, 100);
  assert.equal(props.target_roas.exclusiveMinimum, 0);
  assert.equal(props.control_visitors.type, "integer");
  assert.equal(props.control_visitors.minimum, 0);
  assert.equal(props.variant_conversions.type, "integer");
  assert.equal(props.variant_conversions.minimum, 0);

  const mediaTool = ZERO_ACCOUNT_TOOLS.find((t) => t.name === "build_media_plan");
  assert.ok(mediaTool);
  assert.equal(mediaTool.inputSchema.properties.monthly_budget_usd.minimum, 500);
  assert.equal(mediaTool.inputSchema.properties.acv_usd.exclusiveMinimum, 0);

  const calcRes = await runZeroAccountTool("calculate_marketing_metrics", { mode: "roas", ad_spend_usd: 1000, revenue_usd: 4000 });
  assert.equal(calcRes.next_step, undefined);
});
