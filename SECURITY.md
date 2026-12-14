# Security policy

## Reporting

Mail **security@synterai.com** with the version, the platform, and the smallest reproduction. Do not open a public issue for a vulnerability in the write path, the key model, or the read-only mode.

Expect an acknowledgement inside 48 hours and a fix or a mitigation plan inside 7 days. We will credit you in the release notes unless you ask us not to.

## Scope

In scope:
- the published package `@synterai/mcp-server` and this repository,
- the hosted MCP at `https://mcp.synterai.com`,
- the REST endpoint at `https://synterai.com/api/v1/tools/run`,
- the scoped key model, including `budget:decrease`,
- the read-only mode and the `dry_run` path.

Out of scope: the ad platforms' own APIs, and findings that need a compromised machine.

## The properties we care about most

1. A read-only server that writes anyway.
2. A write reported as applied that the provider does not hold.
3. A key exceeding its scope, especially `budget:decrease` allowing an increase.
4. Token leakage through logs, tool results or error strings.
5. A retry that duplicates a campaign because an idempotency key was ignored.

## Disclosure

90 days, or sooner if a fix ships. We will always say which. If a report is already public elsewhere, say so in the first mail so we do not duplicate.
