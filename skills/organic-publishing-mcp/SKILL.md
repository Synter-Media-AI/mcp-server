---
name: organic-publishing-mcp
description: "Drafts, validates, approves, schedules, and publishes organic social posts across LinkedIn, Facebook Pages, Reddit, and X via unified OAuth. Use when the user asks to draft an organic social post, check publishing readiness, schedule LinkedIn or X posts, or cancel scheduled publications; do not use for paid ad campaign creation or cold outbound email sequences."
---

# Organic Publishing & Social Scheduling Protocol

Inspect organic publishing readiness, create tenant-bound drafts, run provider capability preflights, record operator approvals, and schedule or publish organic social posts across LinkedIn, Meta (Facebook Pages), Reddit, and X.

## Inputs & Prerequisites

1. **Target Platform & Destination Identity** - `platform`, `account_kind`, `account_ref`, `platform_connection_id`, and `provider_config_key`.
2. **Post Body & Idempotency Key** - final copy within platform character limits plus a unique `idempotency_key` (`1-255` chars).
3. **Unified OAuth Scopes** - connections must hold organic scopes alongside paid scopes. Always run `get_organic_publishing_readiness` before drafting; if `ready: false`, surface `operator_action` and direct the user to `/settings/credentials`.

## Supported Platform Matrix

| Platform Token | Account Kind | Account Ref Format | Character Limit | Required Scopes |
| :--- | :--- | :--- | :--- | :--- |
| `linkedin_member` | `member` | `urn:li:person:<id>` | 3,000 chars | `openid`, `profile`, `w_member_social` |
| `linkedin_company` | `company` | `urn:li:organization:<id>` | 3,000 chars | `r_organization_social`, `w_organization_social` |
| `facebook_page` | `page` | `<page_id>` | 63,206 chars | `pages_manage_posts`, `pages_read_engagement`, `pages_show_list` |
| `reddit` | `subreddit` | `r/<subreddit_name>` | 40,000 chars | `identity`, `submit`, `mysubreddits` |
| `x` | `profile` | `<handle>` | 280 chars / tweet | `tweet.read`, `tweet.write`, `users.read`, `offline.access` |

## Step-by-Step Execution Lifecycle (Strict 4-Gate State Machine)

Never skip steps: `draft_organic_post` → `validate_organic_post` → `approve_organic_post` → `schedule_organic_post` (or `publish_organic_post`). Any edit to body or destination computes a new cryptographic `revision_hash` requiring fresh validation and approval.

### Step 1: Preflight Readiness Check (`get_organic_publishing_readiness`)
```json
{
  "platform": "linkedin_member",
  "account_kind": "member",
  "account_ref": "urn:li:person:ZgWrR0EvWT",
  "platform_connection_id": 2166,
  "provider_config_key": "linkedin-ads"
}
```
- **Checkpoint:** Require `ready: true`, `destination_identity_verified: true`, and `missing_scopes: []` before proceeding.

### Step 2: Create Immutable Draft (`draft_organic_post`)
```json
{
  "platform": "linkedin_member",
  "account_kind": "member",
  "account_ref": "urn:li:person:ZgWrR0EvWT",
  "platform_connection_id": 2166,
  "provider_config_key": "linkedin-ads",
  "body": "Empirical analysis of $502M in viewable ad spend...",
  "idempotency_key": "daily-teardown-day-02-2026-10-01"
}
```
Returns `{ "id": <post_id>, "status": "draft", "revision_hash": "<hash>" }`.

### Step 3: Capability Preflight (`validate_organic_post`)
Simulates the exact provider payload (character limits, URN/subreddit format, parameter bindings) without publishing:
```json
{
  "post_id": 33,
  "revision_hash": "b4e7559dfc93635b2dd8b55cead31931fc249c428564dc27efda0006fc814f2b"
}
```

### Step 4: Operator Approval (`approve_organic_post`)
Present the validated preview and exact destination to the user. After confirmation, transition to approved status:
```json
{
  "post_id": 33,
  "revision_hash": "b4e7559dfc93635b2dd8b55cead31931fc249c428564dc27efda0006fc814f2b"
}
```

### Step 5: Schedule or Publish Live
- **Schedule (`schedule_organic_post`):** Enqueue at an exact ISO-8601 UTC timestamp:
  ```json
  {
    "post_id": 33,
    "revision_hash": "b4e7559dfc93635b2dd8b55cead31931fc249c428564dc27efda0006fc814f2b",
    "scheduled_for": "2026-10-01T12:30:00Z"
  }
  ```
- **Immediate Publish (`publish_organic_post`):** Fires immediately to the provider API; requires explicit human confirmation in `ask` / `draft` mode.

### Step 6: Queue Inspection & Cancellation
- Inspect upcoming jobs and receipts with `list_scheduled_posts`.
- Cancel a pending job via `cancel_scheduled_post` (resets status to `approved`):
  ```json
  {
    "post_id": 33,
    "revision_hash": "b4e7559dfc93635b2dd8b55cead31931fc249c428564dc27efda0006fc814f2b"
  }
  ```

## Safety Gates & Error Recovery

- **Revision Hash Integrity:** Never pass a stale `revision_hash` after editing copy; create a new draft revision and re-run `validate_organic_post`.
- **Idempotency Conflict:** Reusing an `idempotency_key` with identical content safely returns the existing draft; reusing it with modified text fails closed - mint a new revision suffix (e.g. `-v2`).
- **Autonomous Cron Safeguards:** On scheduled runs, check the receipts ledger (`<repo-root>/scripts/data/daily-teardowns-ledger.json`) first to skip already-published days (`--auto-today`), persist live post IDs/URLs/timestamps after publish, and post the receipt link to `#growth`.

## Output Format

Return a **Publishing Receipt** with `post_id`, `platform`, `account_ref`, `revision_hash`, `status` (`draft` | `validated` | `approved` | `scheduled` | `published`), scheduled/published UTC timestamp, and live post URL when published.
