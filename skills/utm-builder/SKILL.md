---
name: utm-builder
description: "Generate, append, validate, and audit canonical UTM parameters and ValueTrack URL suffixes across paid search, paid social, and CRM flows. Use when the user asks to build tracking URLs, set Google or Microsoft FinalUrlSuffix macros, clean legacy HubSpot tracking templates, or fix internal CTA UTM leaks; do not use for diagnosing server-side CAPI webhook failures (use synter-conversion-pipeline)."
---

# UTM Builder

Generate, append, validate, and audit UTM-tagged URLs and platform URL suffixes using Synter's canonical attribution taxonomy so every click maps cleanly through `synter-pixel.js` into Attio, HubSpot, Salesforce, or Pipedrive.

## Prerequisites & Inputs

- **Destination URL(s)**: Clean landing page URL(s) on the canonical public domain (e.g., `https://synterai.com/get-started`).
- **Target Platform(s)**: One or more platforms (`google`, `meta`, `linkedin`, `reddit`, `tiktok`, `x`, `microsoft`, `openai_ads`, `email`, or `organic_<platform>`).
- **Campaign & Variant Identifiers**: Campaign slug (`{descriptor}_{date_or_quarter}`), optional creative variant (`utm_content`), and optional workspace access when running `update_campaign_utms` or `google_ads_set_url_suffix.py`.

## Canonical UTM Taxonomy

### `utm_source` & `utm_medium`

| Platform / Channel | `utm_source` | `utm_medium` | URL Delivery Method |
|--------------------|--------------|--------------|---------------------|
| Google Ads (Search / PMax) | `google` | `cpc` (or `pmax`) | Account/campaign `final_url_suffix` (bare Final URL) |
| Microsoft Ads | `microsoft` | `cpc` | Campaign `FinalUrlSuffix` (bare Final URL) |
| Meta (FB, IG, Audience Network) | `meta` | `paid_social` | Ad `url_tags` (bare Website URL) |
| LinkedIn / Reddit / TikTok / X | `linkedin` / `reddit` / `tiktok` / `x` | `paid_social` | Static UTMs baked into destination URL or X website card |
| OpenAI Ads | `openai_ads` | `paid_social` or `display` | Static UTMs baked into destination URL |
| Email / Organic Social | `email` / `organic_[platform]` | `email` / `organic` | Static UTMs on external links only |

**Hard Taxonomy Rules:**
- Never use `facebook`, `fb`, `instagram`, `ig`, `an`, `twitter`, or `bing` as `utm_source`. Never use Meta's `{{site_source_name}}` (expands to `an` on Audience Network and splits CRM attribution).
- Use underscores in `utm_medium` (`paid_social`, never `paid-social`, `paid`, or `ppc`).
- Format static `utm_campaign` as lowercase `{descriptor}_{date_or_quarter}` (e.g., `synter_trial_q2_2026`).

### Platform Dynamic Macros (Do NOT URL-Encode)

- **Google Ads `final_url_suffix`**:
  `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={adgroupid}&utm_term={keyword}`
- **Microsoft Ads `FinalUrlSuffix`**:
  `utm_source=microsoft&utm_medium=cpc&utm_campaign={CampaignName}&utm_content={AdId}&utm_term={Keyword}`
- **Meta Ads `url_tags`**:
  `utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.id}}`

## Critical Rule: Internal CTAs Must NEVER Set UTMs

Links navigating between pages on the **same** website (e.g., `synterai.com`, `syntermedia.ai`, or a customer's own domain) must **never** include `utm_*` query parameters. Internal UTMs (`?utm_source=pricing&utm_medium=cta` or `?utm_source=blog`) overwrite the external acquisition cookie stored by middleware/`synter-pixel.js` and destroy true paid attribution in CRM.

- **Wrong**: `<a href="/get-started?utm_source=pricing&utm_medium=cta">Get started</a>`
- **Right**: `<a href="/get-started">Get started</a>` or `<a href="/subscribe?plan=solo">Subscribe to Solo</a>`

## Execution Workflow

### Step 1: Build or Append Canonical UTMs Safely

When appending UTMs to a URL that may already carry query parameters, replace existing `utm_*` keys rather than duplicating them, and preserve raw `{...}` / `{{...}}` macros unencoded:

```python
from urllib.parse import urlencode, urlparse, urlunparse, parse_qs

def append_utms(base_url: str, utms: dict) -> str:
    parsed = urlparse(base_url if base_url.startswith("http") else f"https://{base_url}")
    params = parse_qs(parsed.query, keep_blank_values=True)
    for key, value in utms.items():
        params[key] = [value]
    query = urlencode({k: v[0] for k, v in params.items()}, safe="{}")
    return urlunparse(parsed._replace(query=query))
```

### Step 2: Audit Existing Account & Campaign Suffixes

Run a read-only audit across connected ad platforms before modifying any live account or campaign suffix:

```bash
# Cross-platform UTM inventory audit
update_campaign_utms --audit --platform all

# Google Ads suffix + legacy HubSpot tracking_url_template audit
python google_ads_set_url_suffix.py --audit
```

### Step 3: Preview & Apply Suffixes / Clear Legacy Tracking Templates

Always use `final_url_suffix` on Google Ads - never `tracking_url_template`, which injects duplicate `utm_term`, `utm_medium=ppc`, and `hsa_*` noise. Preview changes with `--dry-run` first:

```bash
# 1. Dry-run clearing legacy tracking_url_template (sets passthrough {lpurl})
python google_ads_set_url_suffix.py --clear-tracking-template --dry-run

# 2. Apply after user confirmation
python google_ads_set_url_suffix.py --clear-tracking-template
python google_ads_set_url_suffix.py --account-level \
  --suffix "utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={adgroupid}&utm_term={keyword}"

# 3. Or apply platform-by-platform via unified tool
update_campaign_utms --apply --platform google

# 4. Re-audit to verify clean post-state
python google_ads_set_url_suffix.py --audit
```

### Step 4: Verify Downstream Pixel & CRM Schema Readiness

Confirm that CRM schemas are provisioned via `attio_ensure_utm_attributes` or `hubspot_ensure_utm_properties` (never bake custom CRM keys into ad URLs) and that `synter-pixel.js` forwards UTMs on `Lead` / `Submit` / `CompleteRegistration` events to `/api/pixel/events`.

## Safety & Approval Gates

- **Read-Before-Write**: Always run `--audit` and `--dry-run` first and show the exact before/after `final_url_suffix` or `tracking_url_template` diff before executing `--apply` or `--clear-tracking-template`.
- **Third-Party Redirect Preservation**: If `tracking_url_template` points to an active third-party click tracker (e.g., Campaign Manager 360 or DoubleClick redirect, rather than legacy HubSpot `{lpurl}?utm_...`), stop and ask the operator before clearing it.
- **Zero Internal UTM Pollution**: Reject any request to tag internal navigation links, navbar buttons, or in-app CTAs with `utm_source`.

## Error Recovery & Fallbacks

- **Encoded Macros (`%7Bcampaignid%7D`)**: If a tool or URL builder percent-encodes curly braces, Google/Microsoft/Meta will pass literal `%7B...%7D` strings into analytics. Strip encoding around `{...}` and `{{...}}` immediately.
- **Duplicate UTM Keys (`?utm_source=google&utm_source=adwords`)**: Strip all `utm_*` parameters from the ad's Final URL on Google/Microsoft/Meta so `final_url_suffix` / `url_tags` acts as the single authoritative source.
- **Missing CRM UTM Fields**: If `/api/pixel/events` logs dropped attributes on Attio or HubSpot, run `attio_ensure_utm_attributes` or `hubspot_ensure_utm_properties` rather than altering URL parameter names.

## Output Contract & Concrete Example

Return a concise table containing Platform, Final Destination URL (or bare URL + Suffix/`url_tags`), Validation Status, and any remediated issues.

**Example - Launching `q2_growth_eng` Across Google Search and LinkedIn:**
- **Google Ads**: Bare Final URL `https://synterai.com/demo` + Account `final_url_suffix`: `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={adgroupid}&utm_term={keyword}`
- **LinkedIn Ads**: Static Destination URL `https://synterai.com/demo?utm_source=linkedin&utm_medium=paid_social&utm_campaign=q2_growth_eng&utm_content=single_image_v1`
