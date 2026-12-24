# CPAI Event Contract, Attribution Join Spec & Server-Side CAPI Mappings

Operational reference for `mcp-install-attribution-bridge`.

---

## 1. Three-Stage Attribution Event Contract

Every MCP acquisition funnel separates click capture, landing-page intent, and verified tool activation across `Synter Attribution` and `Synter Warehouse`:

| Stage | Canonical Event | Authoritative Source | Required Join Keys |
|---|---|---|---|
| **1. Paid Click** | `ad_click` | Ad Platform + `Synter Attribution` first-party capture | `twclid` / `gclid` / `fbclid` / `li_fat_id` / `ttclid`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `session_id`, `clicked_at` |
| **2. Install Intent (Proxy)** | `mcp_config_copied` | Landing / Docs surface -> `Synter Attribution` | `session_id`, `client_surface` (`claude-code`, `cursor`, `codex`, `antigravity`, `chatgpt`), preserved click ID + `utm_*`, `copied_at` |
| **3. Activated MCP Install (Truth)** | `mcp_install_activated` (1st authenticated Synter MCP tool call) | `Synter Warehouse` + `Synter Attribution` | `event_id` (unique idempotent key), `workspace_id` / `user_hash`, `first_tool_name`, `activated_at`, joined click-ID envelope |

### Deterministic Join Hierarchy
1. **Exact Click-ID Match** (`twclid` / `gclid` / `fbc` / `li_fat_id` / `ttclid` captured within attribution window, default `30d` click-through).
2. **First-Party Session + Hashed Identity Bridge** (links anonymous `mcp_config_copied` session to authenticated workspace issuing the first Synter MCP tool call).
3. **UTM Campaign Fallback** (`utm_source` + `utm_medium` + `utm_campaign` + `utm_content` when privacy browsers strip click IDs; flagged as `utm_only` so CAPI click-ID match coverage stays transparent).

### Idempotent `event_id` Deduplication Key
- Format: `mcp_install_activated:<workspace_id>:<first_auth_day_utc>` (stable across retries; never exceeds `255` characters).
- Reject or skip duplicate `event_id` emissions before platform CAPI fan-out so server-side conversions are never double-counted.

---

## 2. CPAI Math & No-Fabricated-Zeros State Matrix

### Core Formulas
$$\text{CPAI} = \frac{\text{Complete-Day Verified Platform Spend}}{\text{Verified Activated MCP Installs}}$$

$$\text{Intent-to-Activation Rate} = \frac{\text{Verified Activated MCP Installs}}{\text{Verified } \texttt{mcp\_config\_copied} \text{ Sessions}}$$

### Mandatory Source-Health Display Contract

| Spend Source | Attribution / Warehouse Source | Verified Activations | Required CPAI Output | Permitted Budget Action |
|---|---|---|---|---|
| `VERIFIED` | `VERIFIED` | `> 0` | Exact `$XX.XX` CPAI + lag caveat | Eligible for closed-loop optimization |
| `VERIFIED` | `VERIFIED` | `0` (positive spend) | `undefined (0 verified activations on $X spend)` | Evaluate funnel break (`Click -> Copy -> Activation`) before cutting |
| `VERIFIED` | `STALE (> 24h)` | any | `stale (attribution lag > 24h)` | **HOLD** - do not cut or scale |
| `VERIFIED` | `UNAVAILABLE / ERROR` | any | `unavailable (Synter Attribution read failed)` | **HOLD** - never fabricate `0` installs |
| `UNAVAILABLE` | `VERIFIED` | any | `unavailable (platform spend read failed)` | **HOLD** - never fabricate `$0` spend |

---

## 3. Verified Server-Side CAPI Mapping Matrix

Upload only deduplicated `mcp_install_activated` truth events (never raw `mcp_config_copied` proxy clicks) after operator approval:

| Platform | Click Identifier | Server-Side Destination | Hashing & Deduplication Rules |
|---|---|---|---|
| **X Ads (X CAPI)** | `twclid` | X Conversions API (`x_ads_create_conversion` + `configure_pixel_destination`) | Pass raw `twclid`, `conversion_id` = `event_id`, lowercase-trimmed SHA-256 `email_address` when consented |
| **Google Ads** | `gclid` / `gbraid` / `wbraid` | Enhanced Conversions / Offline Upload (`create_conversion`) | Pass raw `gclid`, `order_id` = `event_id`, SHA-256 normalized email |
| **Meta Ads** | `fbc`, `fbp` | Meta Conversions API (`configure_pixel_destination`) | Never hash `fbc`, `fbp`, `client_ip_address`, `client_user_agent`; SHA-256 hash `em`/`ph`/`external_id`; match `event_id` |
| **LinkedIn Ads** | `li_fat_id` | LinkedIn CAPI (`linkedin_ads_create_conversion`) | Pass raw `li_fat_id`, SHA-256 lowercase email, deduplicate on `event_id` |
| **TikTok Ads** | `ttclid` | TikTok Events API (`configure_pixel_destination`) | Pass raw `ttclid`, `event_id`, SHA-256 normalized email |

**Strict PII Guardrail**: Never print raw emails, tokens, or unhashed user identifiers in reports, chat responses, or `Synter Observability` logs.

---

## 4. Worked CPAI Reconciliation & CAPI Teardown

- **Window**: Complete 14-day cohort (excluding today).
- **X Ads Campaign `<CAMPAIGN_ID>`**:
  - Verified Spend (`x_ads_get_analytics` + `get_spend_reconciliation`): `$840.00`.
  - Clicks with intact `twclid` + `utm_*` (`get_click_attribution`): `610` (`94.6%` capture rate).
  - `mcp_config_copied` sessions (`Synter Attribution`): `92` (`15.1%` Click -> Copy rate; `$9.13` Cost per Copy).
  - First authenticated Synter MCP tool calls (`Synter Warehouse`): `21` (`22.8%` Copy -> Activation rate).
  - **Verified CPAI**: `$840.00 / 21 = $40.00` (`14d` cohort; `4` of `21` activated in `days 3-7`).
  - **X CAPI Status**: `21 / 21` deduplicated `mcp_install_activated` events delivered (`event_id` unique, `0` duplicates, `get_pixel_health` healthy).
  - **Ångström Proof**: `angstrom_verify_output` verified spend, click-ID coverage, `mcp_config_copied`, activated installs, and CPAI against same-run receipts.
