#!/usr/bin/env node
import { createRequire } from "node:module";
import { spawn } from "node:child_process";

const require = createRequire(import.meta.url);
const entry = require.resolve("@synterai/mcp-server");

process.env.SYNTER_DEFAULT_PLATFORM = process.env.SYNTER_DEFAULT_PLATFORM || "the_trade_desk";
if (!process.env.SYNTER_TOOLSET && !process.argv.includes("--toolset")) {
  process.env.SYNTER_TOOLSET = "ad-ops";
}

const child = spawn(process.execPath, [entry, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
