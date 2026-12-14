# Competitive field

Measured 2026-12-13. Numbers are from the GitHub API and star-history, not impressions.

## The three players

| | Synter | Ryze (`irinabuht12-oss/google-ads-meta-ads-mcp`) | Pipeboard (`pipeboard-co/meta-ads-mcp`) |
| :--- | :--- | :--- | :--- |
| Stars | 21 | 9,044 | 1,412 |
| Forks | 4 | 376 | 291 |
| Watchers | 1 | **5** | 14 |
| Contributors | 1 | **1** (18 commits) | 1 (537 commits) |
| Created | 2026-01-29 | 2026-04-06 | 2025-04-11 |
| Last push | 2026-12-14 | 2026-10-27 | 2026-12-01, **repo archived** |
| Self-host | MIT, documented | hosted only, no server config (own issue #2) | local install documented |
| Writes | direct, with `dry_run` and readback | "approval-gated" | destructive tools, no read-only mode |

Not in the table but the biggest one: **Meta now ships an official hosted Ads MCP** at `mcp.facebook.com/ads` (POST returns `401 Authentication Required`, so it is live and auth-gated). Meta-only by definition. Assume it wins every "just Meta" search.

## The star curves

| Repo | Days with 25+ stars | Peak day | Last 60 days |
| :--- | :--- | :--- | :--- |
| Ryze | **102** | 235 | **+4,203** (70/day) |
| Pipeboard | 0 | under 25 | +112 (1.9/day) |
| Synter | 0 | under 25 | +1 |

Pipeboard's curve is the textbook organic shape: 610 sampled days of slow crawl, never a spike, and a 20% fork rate because people actually install it.

Ryze's curve is flat at roughly 8 stars/day for four months, then switches to a smooth 70/day for 60 days with no spike days and no plateaus. Organic GitHub traffic arrives in spikes (a launch, a newsletter, a front page) and decays. A straight ramp with no spikes, continuing while the repo has not been pushed to since October, is a funnel running at a steady spend, not a news cycle.

The tell is the ratio. 9,044 stars against 5 watchers is 1,809:1. Normal dev tools sit between 50:1 and 200:1; Pipeboard is at 100:1. Five watchers means almost nobody who starred it reads it. It is a lead magnet, not a project.

## How the funnel is built

Seven `awesome-*` clone repos under the same account (`awesome-mcp-servers`, `awesome-mcp-servers-1`, `awesome-remote-mcp-servers`, `awesome-grok-connectors`, ...), a companion skills repo at 9,301 stars, and a directory site, all pointed at one line: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`.

The mechanics worth copying:

1. **A skills repo as top of funnel.** "49 free marketing skills for Claude Code" pulls people who want prompts, not servers, and the install line is in the first paragraph. The skills repo and the MCP repo ramp together because one feeds the other.
2. **One-line install, no signup, first screen.** The CTA is a single command that works before any account exists.
3. **A demo GIF at the top**, on the ads repo, before any prose.
4. **A 7-day trial** behind the hosted path, so the free step is a trial rather than a paywall.

What is not worth copying: the directory clones carry 0 to 2 stars each and mostly duplicate lists that already exist. They earned nothing and cost maintenance.

## Where they are soft, and we should press

- **Self-hosting.** Ryze has no server config in the repo; its own issue #2 says so. We are MIT with a documented local stdio path and bring-your-own-token mode. Every "hosted only" or "7-day trial" complaint is an opening.
- **Meta-only.** Against the official Meta server, a Meta-only third party has no argument left. Cross-platform with real writes is the only lane, and it is our lane.
- **Writes with a safety story.** `dry_run`, `PAUSED` on create, the 2x budget ceiling, mandatory platform readback, `--read-only` stripping destructive tools from `tools/list`. No competitor documents a comparable write contract.
- **Reads are `$0.00`** and go to the platform API at request time. Pipeboard's own issue #66 asks whether rate limiting exists; the pricing question is live in the category.

## What to do with this

1. Publish the skills repo. Our `skills/` directory is already in this repo; a standalone `marketing-skills` repo with the install line in the first paragraph is the single biggest missing asset.
2. Add the star-history chart to the README so the gap is visible and checkable.
3. Answer live issues in competitor repos with the fix, not the pitch. Done so far: `pipeboard-co/meta-ads-mcp#34`, `#18`, `#96` drafted, blocked by the archive, and `irinabuht12-oss/google-ads-meta-ads-mcp#2` answered on self-hosting.
4. Do not chase star count directly. 70/day is a spend number. The lever we control is conversion at the top of the README.

## Measure our own

`gh api repos/Synter-Media-AI/mcp-server --jq .stargazers_count` weekly, plus npm downloads. If stars move without downloads, the copy is wrong.
