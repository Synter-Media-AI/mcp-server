#!/usr/bin/env node
// Builds the Claude Desktop extension (synter.mcpb) from the compiled server.
//
//   npm run build && node scripts/build-mcpb.mjs [outfile]
//
// The bundle is self-contained: dist/, production node_modules, manifest.json,
// icon and license. The API key is optional (manifest user_config.api_key).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(process.argv[2] ?? path.join(root, "synter.mcpb"));
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

if (manifest.version !== pkg.version) {
  throw new Error(`manifest.json version ${manifest.version} must match package.json version ${pkg.version}`);
}
if (!fs.existsSync(path.join(root, "dist", "index.js"))) {
  throw new Error("dist/index.js is missing. Run `npm run build` first.");
}

const stage = fs.mkdtempSync(path.join(os.tmpdir(), "synter-mcpb-"));
try {
  for (const entry of ["manifest.json", "icon.png", "LICENSE", "README.md"]) {
    fs.copyFileSync(path.join(root, entry), path.join(stage, entry));
  }
  fs.cpSync(path.join(root, "dist"), path.join(stage, "dist"), { recursive: true });
  fs.cpSync(path.join(root, "assets"), path.join(stage, "assets"), { recursive: true });
  fs.writeFileSync(
    path.join(stage, "package.json"),
    JSON.stringify(
      {
        name: pkg.name,
        version: pkg.version,
        type: pkg.type,
        main: pkg.main,
        license: pkg.license,
        dependencies: pkg.dependencies,
      },
      null,
      2,
    ),
  );
  execFileSync("npm", ["install", "--omit=dev", "--no-audit", "--no-fund", "--ignore-scripts"], {
    cwd: stage,
    stdio: "inherit",
  });
  fs.rmSync(out, { force: true });
  execFileSync("npx", ["--yes", "@anthropic-ai/mcpb@2", "pack", stage, out], { stdio: "inherit" });
  console.log(`Built ${out}`);
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
