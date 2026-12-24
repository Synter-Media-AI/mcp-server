# StackAdapt API Quirks, Creative Specs & 4-Layer ICP Hygiene

## GraphQL API Quirks (`https://api.stackadapt.com/graphql`)

| Quirk | Detail |
|---|---|
| `cost`, `ecpc`, `ecpm`, `ecpe` are **strings** | Returned as string-encoded floats. `stackadapt_pull_metrics` auto-coerces; coerce with `float()` before math if reading raw GraphQL. |
| `ctr` is **already a percent** | `0.214` means `0.214%`. Never multiply by 100. |
| No `state`/`status` scalar on read types | `Campaign` and `Ad` have **no** `state` or `status` scalar. Reads use `isDraft` + `campaignStatus { ... }` (campaign) and `paused` + `isDraft` (ad). `--state ACTIVE\|PAUSED` is a script-level convenience. |
| `impressionsBigint` vs `impressions` | Delivery GraphQL uses `Bigint`-suffixed fields (`impressionsBigint`, `clicksBigint`, `conversionsBigint`, `engagementsBigint`, `uniqueImpressionsBigint`). |
| UNION delivery responses | `campaignDelivery` returns `CampaignDeliveryOutcome \| Progress`. Wide date ranges return `Progress { jobId, progress }` and are auto-polled by `stackadapt_pull_metrics`. |
| Filters use **`[ID!]`**, not `[Int!]` | `filterBy: { advertiserIds: [ID!], campaignGroupIds: [ID!], ids: [ID!], campaignIds: [ID!] }` and mutations (`id: ID!`) require string IDs. |
| No top-level `profileLists` query | `Query.profileLists` does not exist - read via `advertiser(id: ID!) { profileLists }`. `Query.audiences` returns `AudienceCatalogue` (`demographicSegments`, `interestSegments`), not profile lists. First-party audiences live on top-level `customSegments`. |
| `CustomSegment` is an INTERFACE | 30 concrete types (`B2bCustomSegment`, `UserUploadedCustomSegment`, `CombinedAudienceCustomSegment`, `ThirdPartyCrmCustomSegment`, ...). Select `__typename` (`segment_type`); `CustomSegmentFilters` accepts only `ids, nameContains, providers, types`; `size`/`duidSize` arrive as strings. |
| Managed-seat audience scoping | On `STACKADAPT_TOKEN_SOURCE=synter_managed`, `stackadapt_list_audiences` returns only segments where `advertiserRestricted` permits the mapped advertiser and reports seat-wide (`advertiserRestricted: false`) segments as withheld in `warnings`. Seat-wide client segments (e.g. Anteriad's 13 Lotame/1P segments on advertiser `137202`) require a client-owned API key. |
| Optional `campaign_group_id` | Synter auto-creates a parent Campaign Group budget container when `campaign_group_id` is omitted on single-campaign builds. Never ask the user to manually create or supply one unless adding to an existing multi-campaign group. |

### Connection Storage
API keys from **StackAdapt → Platform Settings → API** are stored encrypted in `platform_connections.access_token` (`PROVIDER_REQUIRED_TIER`: Performance / Enterprise / Agency Growth+) and injected as `STACKADAPT_API_KEY` + `STACKADAPT_ADVERTISER_ID`.

---

## 2026 Creative Specifications & Synthetic Media Policy

### Display & Native Dimensions (`create_stackadapt_creative` exact `width`×`height`)
- **Display:** `300×250` (default, highest inventory), `728×90`, `160×600`, `300×600`, `970×250`, `320×50`, `300×50`, `320×100`, `320×480`, `970×90`. (`1200×628` and `600×500` are rejected on display!)
- **Native:** `1200×627`, `600×600`, or `800×600`.
- **Channel match:** Ad `channel_type` must match the campaign channel.

### Video (IAB / CTV Baseline) & Standalone Audio

| Channel | Format & Codec | Aspect / Duration | Delivery & Audio |
|---|---|---|---|
| **Video / CTV** | MP4, H.264, 1080p + mezzanine ladder | 16:9; `:15` or `:30` | VAST 2.0 (no VPAID); 48 kHz, ≥192 kbps, sound-on for CTV |
| **Standalone Audio** | MP3 / M4A / WAV, ~160 kbps | `:15` / `:30` / `:60` | VAST wrap + optional companion banner |

**Synthetic Media:** Run `synthetic-media-disclosure` before shipping AI-generated or cloned-voice creative, embed C2PA credentials, and comply with the NY synthetic-performer law (effective Jun 9, 2026).

---

## 4-Layer Programmatic Negative Domain Shield & Geo Fencing (MANDATORY)

B2B programmatic RTB bidstreams resolve device DUIDs via IP-to-domain graphs (Bombora, D&B, LiveRamp). Without domain and geo shields, shared VPNs, hospital networks, universities, and residential ISPs leak non-ICP impressions and inflate Bombora DUID pools. Skipping any layer requires an explicit `--allow-non-icp` override.

### Layer 1 - Domain Hygiene & Seniority Locks at Audience Creation (`stackadapt_create_audience.py`, `stackadapt_upload_audience.py`)
- **Hard-blocked domains (fail-closed without leaking PII):**
  - Healthcare systems: `aurora.org`, `advocatehealth.org`, `ascension.org`, `kaiser.org`, `mayo.edu`, `clevelandclinic.org`, `hopkinsmedicine.org`
  - Public sector & education: `.gov`, `.mil`, `.edu`, `.k12`, `.k12.us`, `.us`, `.gov.uk`, `.ac.uk`, `.nhs.uk`, `isd.org`, `schools.org`
  - Consumer ISPs & freemail/disposable: `gmail.com`, `yahoo.com`, `aol.com`, `hotmail.com`, `outlook.com`, `icloud.com`, `comcast.net`, `verizon.net`, `att.net`, `sbcglobal.net`, `cox.net`, `charter.net`, `twc.com`, `mailinator.com`, `yopmail.com`
  - Cloud/CDN exits: `googleusercontent.com`, `cloudfront.net`, `amazonaws.com`
- **B2B Seniority Locks:** Permitted: `Director`, `VP`, `C_Level`, `Founder/Owner/Partner`. Hard-blocked: `INTERN`, `NON_MANAGER`, `ENTRY_LEVEL`, `TRAINEE`, `INDIVIDUAL_CONTRIBUTOR`, or empty `b2bSeniorities: []`.
- **No Expansion / Consumer CRM:** `expandable` must stay `false` (no Lookalikes on B2B). Consumer CRM (`USER_UPLOADED` / `EXPERIAN_LIVERAMP_WATERFALL_CRM`) requires verified B2B domain locks.
- **DUID Inflation Alert:** If `<=25` seed domains resolve to `>5,000` DUIDs, `DUID_INFLATION_ALERT` fires; tighten qualifiers before re-running.

### Layer 2 - Negative Domain Exclusions on Campaign Groups & Campaigns (`stackadapt_create_campaign_group.py`, `stackadapt_create_campaign.py`)
Attach at **both** Campaign Group and Campaign levels to prevent orphan drift:
```yaml
negative_domains:
  - aurora.org
  - aurorahealthcare.org
  - advocatehealth.org
  - advocatehealth.com
  - advocateaurorahealth.org
  - ascension.org
  - commonspirit.org
  - kaiserpermanente.org
  - mayoclinic.org
  - clevelandclinic.org
  - hopkinsmedicine.org
  - va.gov
  - blm.gov
  - comcast.net
  - verizon.net
  - att.net
  - charter.net
  - spectrum.com
```

### Layer 3 - Regional Geo Fencing (`negative_location_ids`)
Regional tech corridor flights (Bay Area, SF, Silicon Valley, NYC metro, California) must attach negative location IDs for high VPN-egress bleed states:

| State | StackAdapt Location ID | Rule |
|---|---|---|
| WI | `1242878` | Always exclude on regional tech flights |
| MT | `1242856` | Always exclude on regional tech flights |
| NC | `1242857` | Always exclude on regional tech flights |
| NY | `1242864` | Exclude on Bay Area/SF/SV flights; **omit when NYC metro is the target** |
| DE | `1242838` | Always exclude on regional tech flights |
| TX | `1242873` | Always exclude on regional tech flights |

### Layer 4 - Live Segment Lock & Synter Ångström Gate (`angstrom_build_review`)
- Every live non-DOOH campaign (`--is-draft false` or `ACTIVE`) requires ≥1 verified B2B `custom_segment_id` (`ICP_GUARDRAIL_FAILED` if missing; last attached segment cannot be removed).
- Run `angstrom_build_review` (`TRACK_4_HYGIENE`) pre-flight to verify `negative_domains` and `negative_locations`, then confirm post-mutation state with `get_ad_readback` and `stackadapt_list_campaigns`.
