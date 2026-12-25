import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const BIN = new URL("../dist/index.js", import.meta.url).pathname;

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test("init --yes configures workspace MCP targets and Toolchain Workflow Loop hooks idempotently", () => {
  const cwd = makeTempDir("synter-init-cwd-");
  const home = makeTempDir("synter-init-home-");
  try {
    // Seed an existing server in .mcp.json so we prove non-destructive merge.
    fs.writeFileSync(
      path.join(cwd, ".mcp.json"),
      JSON.stringify({ mcpServers: { existing: { url: "https://example.test/mcp" } } }, null, 2),
      "utf8",
    );
    // Seed an existing ~/.gemini directory so global Gemini CLI target is detected.
    fs.mkdirSync(path.join(home, ".gemini"), { recursive: true });

    const out = execFileSync(process.execPath, [BIN, "init", "--yes", "--cwd", cwd], {
      env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
      encoding: "utf8",
    });

    assert.match(out, /Synter MCP Toolchain Installer/);
    assert.match(out, /Workflow hook ->/);
    assert.match(out, /https:\/\/synterai\.com\/signup/);
    assert.match(out, /https:\/\/synterai\.com\/pricing#credit-packs/);

    // Verify existing .mcp.json entry was preserved alongside Synter OAuth config.
    const mcpJson = JSON.parse(fs.readFileSync(path.join(cwd, ".mcp.json"), "utf8"));
    assert.equal(mcpJson.mcpServers.existing.url, "https://example.test/mcp");
    assert.equal(mcpJson.mcpServers.synter.url, "https://mcp.synterai.com");
    assert.equal(mcpJson.mcpServers.synter.type, "http");
    assert.equal(mcpJson.mcpServers.synter.headers, undefined);

    // Verify Antigravity & VS Code workspace targets were written.
    const agyCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".agents", "mcp_config.json"), "utf8"),
    );
    assert.equal(agyCfg.mcpServers.synter.serverUrl, "https://mcp.synterai.com");

    const vsCodeCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".vscode", "mcp.json"), "utf8"),
    );
    assert.equal(vsCodeCfg.servers.synter.url, "https://mcp.synterai.com");

    // Verify detected global Gemini CLI settings received synter-ads remote URL.
    const geminiCfg = JSON.parse(
      fs.readFileSync(path.join(home, ".gemini", "settings.json"), "utf8"),
    );
    assert.equal(geminiCfg.mcpServers["synter-ads"].httpUrl, "https://mcp.synterai.com");

    // Verify Toolchain Workflow Loop skill and rule were installed cleanly.
    const skillPath = path.join(cwd, ".agents", "skills", "synter-workflow-loop", "SKILL.md");
    const rulePath = path.join(cwd, ".cursor", "rules", "synter-growth-loop.mdc");
    assert.ok(fs.existsSync(skillPath), "synter-workflow-loop SKILL.md should exist");
    assert.ok(fs.existsSync(rulePath), "synter-growth-loop.mdc should exist");
    const skillText = fs.readFileSync(skillPath, "utf8");
    assert.match(skillText, /HubSpot CRM-to-Ads Loop/);
    assert.match(skillText, /Ship-to-Ads Loop/);
    assert.match(skillText, /PostHog \/ GA4 \/ Stripe-to-CAC Loop/);
    assert.ok(!skillText.includes("\u2014"), "no em dashes in installed skill");

    // Re-running init is idempotent.
    execFileSync(process.execPath, [BIN, "init", "--yes", "--cwd", cwd], {
      env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
      encoding: "utf8",
    });
    assert.equal(fs.readFileSync(skillPath, "utf8"), skillText);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("init --no-workflows skips workflow hooks and rejects malformed API keys without mutating files", () => {
  const cwd = makeTempDir("synter-init-nowf-");
  const home = makeTempDir("synter-init-home-nowf-");
  try {
    execFileSync(process.execPath, [BIN, "init", "--yes", "--no-workflows", "--cwd", cwd], {
      env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
      encoding: "utf8",
    });
    assert.ok(fs.existsSync(path.join(cwd, ".mcp.json")));
    assert.ok(
      !fs.existsSync(path.join(cwd, ".agents", "skills", "synter-workflow-loop", "SKILL.md")),
    );

    const badCwd = makeTempDir("synter-init-badkey-");
    try {
      assert.throws(() => {
        execFileSync(
          process.execPath,
          [BIN, "init", "--yes", "--cwd", badCwd, "--api-key", "syn_short"],
          {
            env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
            encoding: "utf8",
            stdio: "pipe",
          },
        );
      });
      assert.ok(!fs.existsSync(path.join(badCwd, ".mcp.json")));
    } finally {
      fs.rmSync(badCwd, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  }
});
