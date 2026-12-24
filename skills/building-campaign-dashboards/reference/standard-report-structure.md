# Standard dashboard geometry

Use a 1240px content width, 8px grid, and 24px gaps. The order is goal-first:
context, KPIs, pacing, trend, allocation, funnel, detail, insight, action.

| Band | Geometry | Content |
| --- | --- | --- |
| KPI | 4 × 292×220 at x 0, 316, 632, 948 | primary outcome, spend, efficiency, guardrail |
| Pacing | 400×220 + 816×220 | status insight + plan/actual/projection |
| Trend | 816×330 + 400×330 | primary trend + composition/lag |
| Journey | 608×390 + 608×390 | funnel + source reconciliation |
| Detail | 1240×410 | campaign, creative, landing-page, or experiment table |
| Insight | 3 × 397×220 | diagnosis, evidence, next action |
| Action | 1240×360 | approval queue |

Call `dashboard_list_widgets` before insertion and after insertion. Then call
`dashboard_arrange` once with full geometry for every widget.
