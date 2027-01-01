#!/usr/bin/env node
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

function resolveEntry() {
  if (typeof import.meta.resolve === "function") {
    try {
      const resolved = import.meta.resolve("@synterai/mcp-server");
      if (typeof resolved === "string" && resolved.startsWith("file:")) {
        return fileURLToPath(resolved);
      }
    } catch {}
  }
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i++) {
    const candidate = join(dir, "node_modules", "@synterai", "mcp-server", "dist", "index.js");
    if (existsSync(candidate)) return candidate;
    const parent = resolve(dir, "..");
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("Could not locate @synterai/mcp-server/dist/index.js");
}

process.env.SYNTER_DEFAULT_PLATFORM = process.env.SYNTER_DEFAULT_PLATFORM || "target_roundel";
if (!process.env.SYNTER_TOOLSET && !process.argv.includes("--toolset")) {
  process.env.SYNTER_TOOLSET = "ad-ops";
}

const child = spawn(process.execPath, [resolveEntry(), ...process.argv.slice(2)], {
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
