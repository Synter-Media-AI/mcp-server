---
name: free-keyword-planner
description: "Build a free intent-clustered PPC & SEO search keyword plan (Brand, High-Intent Commercial, Competitor/Alternative, Problem/Use Case clusters, match types, and negative keyword shield) from any URL or brief with zero API key via Synter MCP (mirrors synterai.com/tools/keyword-research)."
---

# Free Search Keyword Planner (Zero-Account)

Call `plan_search_keywords({ url, product_name, category, audience, competitors })` with **zero `SYNTER_API_KEY` and zero Google Ads account**, or try the interactive web tool at `https://synterai.com/tools/keyword-research`.

## Workflow
1. Run `plan_search_keywords` on your domain or product brief.
2. Review the 4 ad-group clusters (`EXACT` for Brand, `PHRASE` for Commercial & Competitor) and starter `negative_keyword_shield`.
3. Pair with `generate_ad_copy_kit` for 15-headline / 4-description Google Search RSAs (`<= 30` / `<= 90` chars).
