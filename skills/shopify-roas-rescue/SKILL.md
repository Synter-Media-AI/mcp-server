---
name: shopify-roas-rescue
description: "Audits Shopify product sales, abandoned checkouts, Web Pixel health, and cross-channel ad spend via Synter MCP to recover wasted budget and fix CAPI tracking gaps. Use when diagnosing Shopify ROAS drops or scaling top-margin SKUs; do not pause campaigns or change budgets without explicit approval."
---

# Shopify-to-ROAS Rescue Loop

Bridge Shopify order truth with ad platform spend so campaigns optimize on real net revenue instead of broken pixel signals.

## Inputs & Prerequisites
1. Connected Shopify store (`shopify_get_shop`, `shopify_get_sales_summary`) and connected ad accounts (Google, Meta, TikTok, Pinterest, Reddit).
2. Target lookback window (default last 30 days).

## Workflow (Read-Only First)

1. **Pull Shopify Store Truth**
   - Call `shopify_get_sales_summary`, `shopify_get_product_sales`, `shopify_get_inventory_status`, and `shopify_get_abandoned_checkouts`.
   - Identify out-of-stock SKUs still receiving paid traffic and high-margin winners with healthy inventory.

2. **Audit Web Pixel & CAPI Parity**
   - Call `diagnose_tracking` and `get_pixel_health` to compare Shopify order count against ad-platform reported purchases.
   - Flag missing server-side CAPI events or unverified Web Pixel subscriptions (`shopify_create_web_pixel` only on approval).

3. **Prune Zero-ROAS Spend & Rebalance (`dry_run: true`)**
   - Call `get_performance` and `audit_campaign_waste` across channels.
   - Stage `dry_run: true` pauses for out-of-stock/zero-ROAS ad sets and budget reallocation toward top-converting SKUs.

## Safety Gate
- Never alter live budgets, pause active campaigns, or create Web Pixels without explicit user confirmation.
