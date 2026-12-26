/**
 * Dynamic package version and transport constants.
 *
 * Reads `version` from package.json at runtime via createRequire so the
 * version string is never duplicated in source. Falls back to "0.0.0" when
 * the import fails (e.g. bundled or test environments without package.json).
 */

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let pkgVersion: string;
try {
  pkgVersion = require("../package.json").version;
} catch {
  pkgVersion = "0.0.0";
}

/** Semver string from package.json (e.g. "1.4.27"). */
export const MCP_SERVER_VERSION: string = pkgVersion;

/** Transport identifier sent in attribution and headers. */
export const MCP_TRANSPORT: string = "stdio";
