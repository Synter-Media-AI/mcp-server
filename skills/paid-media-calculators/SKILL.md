---
name: paid-media-calculators
description: "Run free deterministic ROAS & break-even ROAS, target CPC bid, and two-proportion z-test A/B significance calculations with zero API key via Synter MCP (mirrors synterai.com/tools/roas-calculator, /tools/cpc-calculator, /tools/ab-test-calculator)."
---

# Free Paid Media Calculators: ROAS, CPC Bid & A/B Significance (Zero-Account)

Call `calculate_marketing_metrics({ mode, ... })` with zero API key via `@synterai/mcp-server` or keyless hosted `https://docs.synterai.com/api/mcp`.

## Supported Modes
- `roas`: ROAS, break-even ROAS from gross margin %, and contribution profit (`https://synterai.com/tools/roas-calculator`)
- `cpc_bid`: Max break-even CPC, target CPC bid, and implied target CPA from AOV/LTV & CVR (`https://synterai.com/tools/cpc-calculator`)
- `ab_test`: Two-proportion z-test `z_score`, `p_value`, confidence %, relative lift %, and `is_significant_95` (`https://synterai.com/tools/ab-test-calculator`)
