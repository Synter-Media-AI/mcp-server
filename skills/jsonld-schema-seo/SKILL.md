---
name: jsonld-schema-seo
description: "Inspect any public webpage and emit valid Schema.org JSON-LD (<script type='application/ld+json'>) for Organization, SoftwareApplication, and FAQPage with zero API key and zero ad accounts via Synter MCP."
---

# Generate Valid Schema.org JSON-LD Markup (Zero-Account)

Use Synter MCP's zero-account `generate_jsonld_schema` tool to generate copy-pasteable structured data directly from a live URL with zero API key and zero ad accounts.

## Workflow

1. Call `generate_jsonld_schema({ url, starting_price_usd, faqs })` to extract existing metadata, social links (`sameAs`), logo/OG image, and emit clean `Organization`, `SoftwareApplication`, and `FAQPage` JSON-LD blocks.
2. Compare `existing_jsonld_types` vs `generated_types` to avoid duplicate schemas.
3. Paste the returned `<script type="application/ld+json">` snippet into `<head>` and verify with `check_pr_growth_readiness({ url })`.

## Safety
- Strictly read-only; no Synter account or ad platform credentials needed.
