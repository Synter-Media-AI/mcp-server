# Launch kit

Copy-paste artifacts for distribution. Every claim here is checked against the live package. Nothing needs an account, an API key, or a card.

**Rule for anything below: never post the same text twice.** Show HN, Reddit, and X audiences overlap, and duplicate text reads as spam.

## 1. awesome-mcp-servers submissions (highest leverage)

**Live PRs, opened 2026-12-13:** `punkpeye/awesome-mcp-servers#22945` (99k stars), `TensorBlock/awesome-mcp-servers#9579`, `MobinX/awesome-mcp-list#2007`, `Sagargupta16/awesome-mcp-servers#1079`. Follow up on all four if they sit a week without review.

`appcypher/awesome-mcp-servers` and `wong2/awesome-mcp-servers` are stale (archived or unpushed since summer) and rejected the PR. Retry those two only if they start accepting again.

For new lists, follow that list's entry format and legend exactly, and put the server in a Marketing or Ads section, never a general one.

Entry for the Marketing or Productivity section:

```markdown
- [jshorwitz/synter-mcp-server](https://github.com/Synter-Media-AI/mcp-server) 📇 ☁️ 🎖️ - Report on and run campaigns across 30+ ad platforms (Google, Meta, LinkedIn, Reddit, TikTok and more) from any MCP client. Free reads, dry-run and readback on every write.
```

Punkpeye's list needs the entry in `README.md` plus the same line in the matching `README.md` of any translated mirrors, if you want the full effect. Keep the PR description to one sentence and say what the server does.

## 2. Directory drops

Submit the canonical URL once per directory, and check afterwards that each one stored `Synter-Media-AI/mcp-server`, not a fork or the old `jshorwitz` path:

| Directory | Where |
| :--- | :--- |
| Official MCP Registry | already published via `server.json` |
| Glama | `glama.json` in the repo, claim the listing |
| Smithery | `smithery.yaml` in the repo |
| PulseMCP | pulsemcp.com submit form |
| mcp.so | submit form |
| mcpservers.org | listing exists, request the category move from Productivity to Marketing/Ads via "Request update" |

## 3. Show HN

Title (pick one, 80 chars max):

```text
Show HN: Open-source MCP server that reports on 30+ ad platforms (no API key)
Show HN: Give your AI agent read/write access to Google, Meta and LinkedIn Ads
```

Body:

```text
I built an MIT-licensed MCP server so an AI client can ask a cross-platform advertising question instead of one network at a time.

    npx -y @synterai/mcp-server --demo

prints a sample weekly report (spend, clicks, conversions, CPA by platform) from sandbox data with no account and no key. Add a key and the same calls hit real accounts.

What made this worth writing rather than wrapping one ad API: every write is governed. Campaign creation defaults to PAUSED, dry_run returns the full payload for $0.00, a single call cannot raise a budget more than 2x, and every write is read back from the platform before the agent reports success. Reads are free and hit the API live.

The local package covers 16 platforms with full read/write; the hosted endpoint covers 30+ and is OAuth. Google Ads and Meta are the two most used, LinkedIn second.

Things I am unsure about and would like feedback on: the 2x budget ceiling as a hard default, and whether a per-tool readback is the right granularity or should be a plan-level check.
```

First comment, posted immediately after submission:

```text
Docs: https://synterai.com/mcp
Source guide per platform is in platforms/ in the repo, one file each.
The read-only mode (`--read-only`) strips every destructive tool from tools/list, so it is safe to leave in an unattended agent.
```

Post Tue to Thu, 8 to 10am ET. Reply to every comment within the first three hours; HN ranks on early comment velocity.

## 4. Reddit

Post a week apart, different text each time.

**r/ClaudeAI has an OP karma gate of 50 on feed showcase posts.** Below that, the automod removes the post within a minute and replies pointing at the [Build with Claude Project Showcase Megathread](https://www.reddit.com/r/ClaudeAI/comments/1yj2bcz/built_with_claude_project_showcase_megathread/), where the project does belong. Post the showcase copy as a megathread comment, not a feed post, until the account clears 50 karma. Also required there: say you built it, say it was built with Claude, and keep pricing claims minimal.

**Flood control is one post per hour, and a removed post still counts.** Every retry resets the clock, so a removal loop never clears on its own: wait a full 60 minutes from the most recent attempt, not from the original. Successful state is "Post is awaiting moderator approval", not "posted".

Scheduling trap: measure from the most recent post, not from "now". A retry queued 40 minutes after an attempt that was itself 40 minutes old lands at 46 minutes and gets flooded again. Queue retries at +65 minutes from the last post and have the job re-check the age stamp first.

**r/mcp needs the `showcase` flair** (rule 4) or it reads as a bare link drop. The composer also disables Post on some long bodies; short post plus a detail comment works.

**r/mcp** (technical, lead with the tool-contract part):

```text
Built a governed-write MCP server for ad platforms. Read-only mode strips destructive tools from tools/list

npx -y @synterai/mcp-server --demo

Topic I want to compare notes on: how you handle writes in MCP servers. Mine creates campaigns PAUSED, forces a dry_run path, caps a single budget increase at 2x, and reads every write back from the platform before reporting success. --read-only removes all destructiveHint tools from tools/list instead of failing on call.

16 platforms locally, 30+ hosted. MIT. Curious whether others do the readback at tool level or plan level.
```

**r/PPC** (practitioner, lead with the report):

```text
Pulling a cross-platform spend/ROAS report in Claude instead of four dashboards

Connect the accounts once, then ask "pull a 7-day report across Google, Meta and LinkedIn with CPA by campaign". It returns live numbers from each API, and the same connection can pause or change budgets after a dry run.

npx -y @synterai/mcp-server --demo if you want to see the output shape before signing up for anything.

Free reads. Writes need a $20 plan.
```

**r/ClaudeAI** (usage, lead with a prompt):

```text
Gave Claude access to my ad accounts and the useful part was not the reports

Prompt that earned its keep: "pull last week's spend and CPA by campaign, flag any campaign above 2x target CPA, and stage a pause for each with a dry run first."

It came back with the numbers and the exact pause payloads, then paused the three that cleared the bar after I said go. Reading the dry runs first is the whole reason this beats clicking in a dashboard.

Install: claude mcp add --transport http synter-ads https://mcp.synterai.com
Demo without an account: npx -y @synterai/mcp-server --demo
```

## 4b. Answer live issues (do this weekly, no pitching)

Short, on-topic replies that fix the reporter's problem and name the affiliation once at the end. Best value: issues where the fix is a pattern we already ship.

Live venues: `irinabuht12-oss/google-ads-meta-ads-mcp` (open issues), any fresh single-platform ad MCP with open bugs. `pipeboard-co/meta-ads-mcp` is archived as of 2026-12-01, so comments only land on a locked thread, and the node family plus `pipeboard-cli` is where their discussion moved.

Answered so far: `irinabuht12-oss/google-ads-meta-ads-mcp#2` (self-hosting). Drafted but blocked by the archive: `pipeboard-co/meta-ads-mcp#18`, `#34`, `#96`.

## 4c. Positioning lines

- Against Meta's official server (`mcp.facebook.com/ads`, live and auth-gated): it is Meta only, by definition. Never argue Meta depth; argue the second platform, the write contract and self-hosting.
- Against hosted-only competitors: MIT, local stdio, bring-your-own-token, no trial clock. Their "hosted only" complaints are our copy.
- Field detail in [docs/competitive.md](./docs/competitive.md).

## 5. X thread (artifacts, not copy)

Post the terminal recording, not a wall of text. The demo GIF is the artifact that travels.

```text
1/ Your AI agent can read your ad accounts now.
   npx -y @synterai/mcp-server --demo
   No key, no account. [GIF of the report]

2/ 30+ platforms. Google, Meta, LinkedIn, Reddit, TikTok, Amazon, DV360, The Trade Desk.
   One connection instead of 30.

3/ Writes are governed. Campaigns create PAUSED. dry_run returns the payload for $0.00. A call can't raise a budget more than 2x.

4/ Every write is read back from the platform before the agent says done. No "probably worked".

5/ --read-only strips every destructive tool from tools/list. Safe to leave running.

6/ MIT. Self-host in your VPC with your own tokens.
   npx -y @synterai/mcp-server@1.4.13
```

## 6. Artifact drops in other repos

Each of these is a PR or a gist that stands on its own and links back once:

- A `.mcp.json` starter per client (Claude Code, Codex, Cursor, Windsurf, Gemini CLI) as one gist, linked from the README client table.
- A `recipes/` PR to any MCP cookbook repo that has one: "Weekly ad report recipe".
- Issue comments where people ask "how do I connect Claude to Google Ads" on popular ad-tool repos. Answer with the recipe, mention the server once, keep it short.
- A `good first issue` batch (three to five real tasks) so a visitor has something to do on arrival.

## 7. Tracking

| What | Cadence | Check |
| :--- | :--- | :--- |
| Stars | weekly | `gh api repos/Synter-Media-AI/mcp-server --jq .stargazers_count` |
| Listings pointing at a non-canonical URL | monthly | eyeball the table in section 2 |
| npm downloads | weekly | `npm view @synterai/mcp-server` |
| Sign-ups from `utm_source=mcp` | weekly | sign-up source breakdown |

Stars follow installs. If downloads do not move after a push, the copy is wrong, not the timing.
