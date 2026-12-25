---
name: brand-kit-extractor
description: "Extract real brand colors, font families, hero positioning, favicon/OG assets, and generate platform-character-limit-verified Google/Meta/LinkedIn/Reddit/X ad copy directly from any public URL with zero API key and zero ad accounts via Synter MCP."
---

# Brand Kit Extraction & Multi-Channel Ad Copy Kit (Zero-Account)

Use Synter MCP's zero-account `extract_brand_kit` and `generate_ad_copy_kit` tools to pull real brand tokens and write character-limit-verified ad copy from any website in seconds with zero API key and zero ad accounts.

## Workflow

1. Call `extract_brand_kit({ url })` to pull the site's live brand name, tagline, hero `<h1>`, top hex color palette, font families, favicon/OG image, and social profiles.
2. Call `generate_ad_copy_kit({ url, audience, cta })` to produce character-limit-verified Google Search RSAs (15 headlines <= 30 chars, 4 descriptions <= 90 chars meeting Google Ad Strength floors), plus Meta, LinkedIn, Reddit, and X copy.
3. Optional step 2: connect `https://mcp.synterai.com` when ready to render static/video creatives or stage paused campaigns across 30+ ad platforms.

## Safety
- Strictly read-only; zero ad spend or account connection required.
