# Google Ads Creative Specifications & Generation Guide

## Image Specifications

| Format | Dimensions | Aspect Ratio | Max Size | File Types |
|--------|------------|--------------|----------|------------|
| Display - Landscape | 1200x628 | 1.91:1 | 5MB | PNG, JPG, GIF |
| Display - Square | 1200x1200 | 1:1 | 5MB | PNG, JPG, GIF |
| Display - Rectangle | 300x250 | 6:5 | 5MB | PNG, JPG, GIF |
| PMax - Landscape | 1200x628 (min 600x314) | 1.91:1 | 5MB | PNG, JPG |
| PMax - Square | 1200x1200 (min 300x300) | 1:1 | 5MB | PNG, JPG |
| PMax - Logo | 1200x1200 (min 128x128) | 1:1 | 5MB | PNG, JPG |

- Standard Display sizes also include `728x90`, `160x600`, `336x280`, `970x250`, `320x50` (HTML5 banners <= 150 KB).
- Keep Display text overlay <= 20%.
- PMax asset groups require at least 1 landscape image, 1 square image (`--sizes google-landscape,google-square`), and 1 logo.

## Video Specifications (YouTube / Demand Gen)

| Format | Resolution / Aspect | Duration | Max Size | Hosting & Audio |
|--------|---------------------|----------|----------|-----------------|
| Demand Gen - In-stream (skippable) | Min 480p (16:9) | Up to 3-6 min (15-30s sweet spot) | 256GB | Public/Unlisted YouTube (`--video-id` after `v=`); post-tap audio |
| Demand Gen - Non-skippable / Bumper | Min 480p (16:9) | <= 15s / 6s bumper | 256GB | MP4 H.264 on YouTube |
| Demand Gen - YouTube Shorts | 1080x1920 (9:16) | Up to 60s | 256GB | Sound-on by default |

## Copy Character Limits & Content Policies

| Element | Limit | Notes |
|---------|-------|-------|
| RSA - Headline | 30 chars | Up to 15 headlines per ad; **no exclamation marks (`!`) allowed** |
| RSA - Description | 90 chars | Up to 4 descriptions per ad |
| PMax - Headline | 30 chars | Min 3, max 15 (fill all 15H / 5D recommended) |
| PMax - Long Headline | 90 chars | Min 1, max 5 |
| PMax - Description | 90 chars | Min 2, max 5 |
| PMax - Business Name | 25 chars | Exactly 1 required |
| Demand Gen - Headline / Description | 40 chars / 90 chars | - |

- **Mandatory API v21+ flag**: `contains_eu_political_advertising` must be explicitly set on all campaigns.

## Creative Generation Instructions

### Display & PMax Images - Clean Visuals Only (No Baked-In Text)
Google composites headlines, descriptions, and CTAs onto Display/PMax images at serve time. Always generate clean visuals without text, logos, or CTA buttons:

```json
{
  "script_name": "generate_image",
  "platform": "GOOGLE",
  "args": [
    "--prompt", "Modern SaaS analytics dashboard on a laptop in a clean office environment, soft ambient lighting, clean negative space in the bottom-third for headline overlay",
    "--size", "google-landscape",
    "--name", "Display Ad Hero",
    "--negative-prompt", "no text, no headlines, no logos, no CTA buttons, no watermarks, no UI overlays"
  ]
}
```

### Demand Gen Video - Burned-In Hook & Captions
Demand Gen video placements do not overlay headline banners automatically. Include:
- **0-3s**: Bold problem/attention hook text.
- **Throughout**: Subtitles/captions for muted playback.
- **Final 3s**: Explicit CTA + brand lockup via `generate_video_ad.py` or `generate_synter_video_ad.py` (`--concept`).

### Synthetic-Voice & AI Media Disclosure
The advertiser's own or documented-consent voice is permitted with synthetic-content disclosure; cloning third-party or public-figure voices without consent violates Google's Misrepresentation/impersonation policy and risks suspension. Load `synthetic-media-disclosure` before shipping any AI-generated or cloned-voice creative.
