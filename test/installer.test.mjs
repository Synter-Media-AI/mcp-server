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

function clinePathForHome(home) {
  if (process.platform === "darwin") {
    return path.join(
      home,
      "Library",
      "Application Support",
      "Code",
      "User",
      "globalStorage",
      "saoudrizwan.claude-dev",
      "settings",
      "cline_mcp_settings.json",
    );
  }
  if (process.platform === "win32") {
    return path.join(
      process.env.APPDATA || path.join(home, "AppData", "Roaming"),
      "Code",
      "User",
      "globalStorage",
      "saoudrizwan.claude-dev",
      "settings",
      "cline_mcp_settings.json",
    );
  }
  return path.join(
    home,
    ".config",
    "Code",
    "User",
    "globalStorage",
    "saoudrizwan.claude-dev",
    "settings",
    "cline_mcp_settings.json",
  );
}

test("init --yes configures workspace MCP targets, detected global agents, and workflow hooks idempotently", () => {
  const cwd = makeTempDir("synter-init-cwd-");
  const home = makeTempDir("synter-init-home-");
  try {
    // Seed an existing server in .mcp.json so we prove non-destructive merge.
    fs.writeFileSync(
      path.join(cwd, ".mcp.json"),
      JSON.stringify({ mcpServers: { existing: { url: "https://example.test/mcp" } } }, null, 2),
      "utf8",
    );
    // Seed existing ~/.gemini and ~/.codex/config.toml so global detection & TOML preservation are tested.
    fs.mkdirSync(path.join(home, ".gemini"), { recursive: true });
    fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
    fs.writeFileSync(
      path.join(home, ".codex", "config.toml"),
      'model = "gpt-5"\n\n[mcp_servers.other]\nurl = "https://example.test/mcp"\n',
      "utf8",
    );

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
    assert.match(out, /audit_and_benchmark_account/);
    assert.match(out, /\$0\.00/);
    assert.match(out, /7-day trial/i);
    assert.match(out, /SOLO \(\$20\/mo/);
    assert.match(out, /TEAM \(\$149\/mo/);
    assert.match(out, /SCALE \(\$500\/mo/);
    assert.match(
      out,
      /codex mcp add synter-ads --url https:\/\/mcp\.synterai\.com && codex mcp login synter-ads/,
    );
    assert.ok(!out.includes("\u2014"), "no em dashes in installer output");

    // 1. Claude Code (.mcp.json)
    const mcpJson = JSON.parse(fs.readFileSync(path.join(cwd, ".mcp.json"), "utf8"));
    assert.equal(mcpJson.mcpServers.existing.url, "https://example.test/mcp");
    assert.equal(mcpJson.mcpServers["synter-ads"].url, "https://mcp.synterai.com");
    assert.equal(mcpJson.mcpServers["synter-ads"].type, "http");
    assert.equal(mcpJson.mcpServers["synter-ads"].headers, undefined);
    assert.ok(
      !fs.readFileSync(path.join(cwd, ".mcp.json"), "utf8").includes("syn_ambient_secret"),
      "ambient SYNTER_API_KEY must never be written to workspace .mcp.json",
    );

    // 2. Cursor (.cursor/mcp.json)
    const cursorCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".cursor", "mcp.json"), "utf8"),
    );
    assert.equal(cursorCfg.mcpServers["synter-ads"].url, "https://mcp.synterai.com");
    assert.equal(cursorCfg.mcpServers["synter-ads"].headers, undefined);

    // 3. Google Antigravity (.agents/mcp_config.json)
    const agyCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".agents", "mcp_config.json"), "utf8"),
    );
    assert.equal(agyCfg.mcpServers["synter-ads"].serverUrl, "https://mcp.synterai.com");
    assert.equal(agyCfg.mcpServers["synter-ads"].headers, undefined);

    // 4. VS Code / GitHub Copilot (.vscode/mcp.json)
    const vsCodeCfg = JSON.parse(
      fs.readFileSync(path.join(cwd, ".vscode", "mcp.json"), "utf8"),
    );
    assert.equal(vsCodeCfg.servers["synter-ads"].type, "http");
    assert.equal(vsCodeCfg.servers["synter-ads"].url, "https://mcp.synterai.com");

    // 5. OpenCode (opencode.json)
    const opencodeCfg = JSON.parse(fs.readFileSync(path.join(cwd, "opencode.json"), "utf8"));
    assert.equal(opencodeCfg.$schema, "https://opencode.ai/config.json");
    assert.deepEqual(opencodeCfg.mcp["synter-ads"], {
      type: "remote",
      url: "https://mcp.synterai.com",
      enabled: true,
    });

    // 8. Codex CLI (~/.codex/config.toml) preserved existing sections and added synter-ads
    const codexToml = fs.readFileSync(path.join(home, ".codex", "config.toml"), "utf8");
    assert.match(codexToml, /model = "gpt-5"/);
    assert.match(codexToml, /\[mcp_servers\.other\]/);
    assert.match(codexToml, /\[mcp_servers\.synter-ads\]\nurl = "https:\/\/mcp\.synterai\.com"/);

    // Optional detected global Gemini CLI settings received synter-ads remote URL.
    const geminiCfg = JSON.parse(
      fs.readFileSync(path.join(home, ".gemini", "settings.json"), "utf8"),
    );
    assert.equal(geminiCfg.mcpServers["synter-ads"].httpUrl, "https://mcp.synterai.com");

    // Undetected global Windsurf & Cline should NOT be created without --all
    assert.ok(!fs.existsSync(path.join(home, ".codeium", "windsurf", "mcp_config.json")));
    assert.ok(!fs.existsSync(clinePathForHome(home)));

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
    assert.match(skillText, /audit_and_benchmark_account/);
    assert.ok(!skillText.includes("\u2014"), "no em dashes in installed skill");

    // Re-running init is idempotent (including Codex TOML).
    execFileSync(process.execPath, [BIN, "init", "--yes", "--cwd", cwd], {
      env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
      encoding: "utf8",
    });
    assert.equal(fs.readFileSync(skillPath, "utf8"), skillText);
    assert.equal(fs.readFileSync(path.join(home, ".codex", "config.toml"), "utf8"), codexToml);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("init --yes --all configures all 8 coding agents in a clean scratch HOME", () => {
  const cwd = makeTempDir("synter-init-all-cwd-");
  const home = makeTempDir("synter-init-all-home-");
  try {
    const out = execFileSync(process.execPath, [BIN, "init", "--yes", "--all", "--cwd", cwd], {
      env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
      encoding: "utf8",
    });

    assert.match(out, /Configured 8 MCP target\(s\)/);

    // 1. Claude Code
    const claude = JSON.parse(fs.readFileSync(path.join(cwd, ".mcp.json"), "utf8"));
    assert.equal(claude.mcpServers["synter-ads"].type, "http");
    assert.equal(claude.mcpServers["synter-ads"].url, "https://mcp.synterai.com");

    // 2. Cursor
    const cursor = JSON.parse(fs.readFileSync(path.join(cwd, ".cursor", "mcp.json"), "utf8"));
    assert.equal(cursor.mcpServers["synter-ads"].url, "https://mcp.synterai.com");
    assert.ok(fs.existsSync(path.join(cwd, ".cursor", "rules", "synter-growth-loop.mdc")));

    // 3. Antigravity
    const agy = JSON.parse(fs.readFileSync(path.join(cwd, ".agents", "mcp_config.json"), "utf8"));
    assert.equal(agy.mcpServers["synter-ads"].serverUrl, "https://mcp.synterai.com");
    assert.ok(fs.existsSync(path.join(cwd, ".agents", "skills", "synter-workflow-loop", "SKILL.md")));

    // 4. VS Code / GitHub Copilot
    const vscode = JSON.parse(fs.readFileSync(path.join(cwd, ".vscode", "mcp.json"), "utf8"));
    assert.equal(vscode.servers["synter-ads"].type, "http");
    assert.equal(vscode.servers["synter-ads"].url, "https://mcp.synterai.com");

    // 5. OpenCode
    const opencode = JSON.parse(fs.readFileSync(path.join(cwd, "opencode.json"), "utf8"));
    assert.equal(opencode.$schema, "https://opencode.ai/config.json");
    assert.equal(opencode.mcp["synter-ads"].type, "remote");
    assert.equal(opencode.mcp["synter-ads"].url, "https://mcp.synterai.com");
    assert.equal(opencode.mcp["synter-ads"].enabled, true);

    // 6. Windsurf
    const windsurf = JSON.parse(
      fs.readFileSync(path.join(home, ".codeium", "windsurf", "mcp_config.json"), "utf8"),
    );
    assert.equal(windsurf.mcpServers["synter-ads"].serverUrl, "https://mcp.synterai.com");

    // 7. Cline (camelCase type: "streamableHttp")
    const cline = JSON.parse(fs.readFileSync(clinePathForHome(home), "utf8"));
    assert.equal(cline.mcpServers["synter-ads"].type, "streamableHttp");
    assert.equal(cline.mcpServers["synter-ads"].url, "https://mcp.synterai.com");
    assert.equal(cline.mcpServers["synter-ads"].disabled, false);

    // 8. Codex CLI (~/.codex/config.toml)
    const codexToml = fs.readFileSync(path.join(home, ".codex", "config.toml"), "utf8");
    assert.equal(
      codexToml,
      '[mcp_servers.synter-ads]\nurl = "https://mcp.synterai.com"\n',
    );
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test("init --workspace-only skips global targets even when their directories exist", () => {
  const cwd = makeTempDir("synter-init-ws-cwd-");
  const home = makeTempDir("synter-init-ws-home-");
  try {
    fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
    fs.mkdirSync(path.join(home, ".codeium", "windsurf"), { recursive: true });

    execFileSync(
      process.execPath,
      [BIN, "init", "--yes", "--workspace-only", "--cwd", cwd],
      {
        env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
        encoding: "utf8",
      },
    );

    assert.ok(fs.existsSync(path.join(cwd, ".mcp.json")));
    assert.ok(fs.existsSync(path.join(cwd, "opencode.json")));
    assert.ok(!fs.existsSync(path.join(home, ".codex", "config.toml")));
    assert.ok(!fs.existsSync(path.join(home, ".codeium", "windsurf", "mcp_config.json")));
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

test("init --yes --ci installs GitHub Actions PR growth check workflow", () => {
  const cwd = makeTempDir("synter-init-ci-");
  const home = makeTempDir("synter-init-ci-home-");
  try {
    const out = execFileSync(
      process.execPath,
      [BIN, "init", "--yes", "--workspace-only", "--ci", "--cwd", cwd],
      {
        env: { PATH: process.env.PATH ?? "", HOME: home, CI: "true" },
        encoding: "utf8",
      },
    );
    const wfPath = path.join(cwd, ".github", "workflows", "synter-growth-check.yml");
    assert.ok(fs.existsSync(wfPath), "synter-growth-check.yml should exist");
    const wfText = fs.readFileSync(wfPath, "utf8");
    assert.match(wfText, /Synter-Media-AI\/synter-aeo-seo-action@v1/);
    assert.match(out, /CI workflow -> \.github\/workflows\/synter-growth-check\.yml/);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  }
});
