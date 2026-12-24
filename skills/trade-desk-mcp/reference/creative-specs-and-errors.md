# The Trade Desk Creative Specifications, Kokai Rules & Error Recovery

## 1. IAB Creative Baseline & Synthetic Disclosure

- **Video / CTV (IAB baseline):** MP4 H.264, `16:9`, `:15` or `:30`, VAST 2.0 (no VPAID), 1080p + mezzanine ladder, 48 kHz >=192 kbps sound-on audio.
- **Standalone Audio:** MP3 / M4A / WAV / OGG (~160 kbps CBR), `:15` / `:30` / `:60`, VAST 2.0 wrap + optional companion banner.
- **AI / Cloned Voice:** Run `synthetic-media-disclosure` and embed C2PA content credentials (NY synthetic-performer law applies).

---

## 2. Error Recovery Matrix

| Error | Cause | Recovery Action |
|---|---|---|
| `INVALID_TOKEN` | Expired or revoked `TTD-Auth` token | Direct user to regenerate token in TTD Partner Portal and update Synter Credentials |
| `ADVERTISER_NOT_FOUND` | Mismatched `--advertiser-id` or sandbox vs prod env | Run `trade_desk_list_advertisers` and verify `TTD_ENVIRONMENT` |
| `BUDGET_BELOW_MINIMUM` | Budget < $0.01/day or unit confusion | Verify `--budget` value meets TTD minimum |
| `CAMPAIGN_NOT_ACTIVE` | Invalid state transition | Inspect current campaign state via `trade_desk_list_campaigns` before mutating |
| `RATE_LIMITED` (`429`) | Partner 100 req/s burst limit exceeded | Back off exponentially before retrying; re-list campaigns before retrying any create |
