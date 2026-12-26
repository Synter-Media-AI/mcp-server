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

    // Pass an ambient SYNTER_API_KEY in env to prove init NEVER leaks ambient shell keys
    // into git-tracked workspace MCP configs unless --api-key is explicitly supplied.
    const out = execFileSync(process.execPath, [BIN, "init", "--yes", "--cwd", cwd], {
      env: {
        PATH: process.env.PATH ?? "",
        HOME: home,
        CI: "true",
        SYNTER_API_KEY: "syn_ambient_secret_must_never_be_written_12345",
      },
      encoding: "utf8",
    });

    assert.match(out, /Synter MCP Toolchain Installer/);
    assert.match(out, /Workflow hook ->/);
    assert.match(out, /Instant Zero-Account Prompts/);
    assert.match(out, /https:\/\/synterai\.com\/settings\/billing/);
    assert.match(out, /SOLO \(\$20\/mo, \$20\.00 of monthly usage included, 1 seat\)/);
    assert.match(out, /SCALE \(\$500\/mo, up to 5 seats, \$500\.00 of monthly usage included\)/);
    assert.doesNotMatch(out, /credit.packs|free plan|free tier|free trial|\u2014/i);
    assert.notEqual(out.includes("free to connect"), true);

    // Verify existing .mcp.json entry was preserved alongside zero-key Synter OAuth config.
    const mcpJson = JSON.parse(fs.readFileSync(path.join(cwd, ".mcp.json"), "utf8"));
    assert.equal(mcpJson.mcpServers.existing.url, "https://example.test/mcp");
    assert.equal(mcpJson.mcpServers.synter.url, "https://mcp.synterai.com");
    assert.equal(mcpJson.mcpServers.synter.type, "http");
    assert.equal(mcpJson.mcpServers.synter.headers, undefined);
    assert.ok(
      !fs.readFileSync(path.join(cwd, ".mcp.json"), "utf8").includes("syn_ambient_secret"),
      "ambient SYNTER_API_KEY must never be written to workspace .mcp.json",
    );

    // Verify Antigravity & VS Code workspace targets were written without ambient keys.
    const agyCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".agents", "mcp_config.json"), "utf8"),
    );
    assert.equal(agyCfg.mcpServers.synter.serverUrl, "https://mcp.synterai.com");
    assert.equal(agyCfg.mcpServers.synter.headers, undefined);

    const vsCodeCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".vscode", "mcp.json"), "utf8"),
    );
    assert.equal(vsCodeCfg.servers.synter.url, "https://mcp.synterai.com");

    // Verify detected global Gemini CLI settings received synter-ads remote URL.
    const geminiCfg = JSON.parse(
      fs.readFileSync(path.join(home, ".gemini", "settings.json"), "utf8"),
    );
    assert.equal(geminiCfg.mcpServers["synter-ads"].httpUrl, "https://mcp.synterai.com");

    // Verify Zero-Account-First Workflow Loop skill and rule were installed cleanly.
    const skillPath = path.join(cwd, ".agents", "skills", "synter-workflow-loop", "SKILL.md");
    const rulePath = path.join(cwd, ".cursor", "rules", "synter-growth-loop.mdc");
    assert.ok(fs.existsSync(skillPath), "synter-workflow-loop SKILL.md should exist");
    assert.ok(fs.existsSync(rulePath), "synter-growth-loop.mdc should exist");
    const skillText = fs.readFileSync(skillPath, "utf8");
    assert.match(skillText, /Answer Engine Optimization/);
    assert.match(skillText, /Landing Pages & Brand Extraction/);
    assert.match(skillText, /Instant Ad Copy & Creatives/);
    assert.match(skillText, /ICP Research & Outbound Emails/);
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
