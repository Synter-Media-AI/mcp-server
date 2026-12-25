---
name: free-media-planner
description: "Build a free cross-channel media plan and monthly budget forecast across Google, Meta, LinkedIn, Reddit, Microsoft, and TikTok with CPC/CTR/CVR/CPA/ROAS projections and a 30/60/90-day rollout plan with zero API key via Synter MCP (mirrors synterai.com/build-media-plan and synterai.com/tools/budget-planner)."
---

# Free Cross-Channel Media Planner & Budget Forecaster (Zero-Account)

Call `build_media_plan({ monthly_budget_usd, url, business_model, goal, acv_usd })` with **zero `SYNTER_API_KEY` and zero ad accounts**, or use the interactive web planner at `https://synterai.com/build-media-plan` and `https://synterai.com/tools/budget-planner`.

## Workflow
1. Supply your target monthly budget and URL (or business model preset: `b2b_saas`, `plg_devtool`, `ecommerce`, `consumer_app`, `local_service`).
2. Review channel allocation %, daily budgets, projected clicks/conversions/CPA, 30/60/90-day rollout phases, and campaign naming taxonomy.
3. Pair with `build_utm_plan` and `calculate_marketing_metrics` before launching live campaigns.
