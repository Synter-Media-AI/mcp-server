# B2B Funnel Architecture, Cross-Platform Ratios & Retargeting Layers

Reference patterns for structuring B2B audience funnels, cross-channel targeting weights, and multi-ad-group retargeting layers alongside Google Ads custom audiences.

---

## Cross-Platform Creative vs. Targeting Weighting

| Ad Platform | Creative Weight | Targeting Weight | Recommended Approach |
| :--- | :--- | :--- | :--- |
| **Meta Ads** | **80%** | **20%** | Broad / high-signal seed + buyer-qualifying creative copy |
| **Google Search** | **40%** | **60%** | Exact/Phrase keywords + custom search intent segments |
| **LinkedIn Ads** | **40%** | **60%** | Matched Company Lists + executive/technical seniority & function exclusions |
| **Reddit Ads** | **60%** | **40%** | High-intent technical communities + CRM seed lookalikes |
| **X Ads** | **70%** | **30%** | Handle follower lookalikes + keyword conversation triggers |

---

## The 4-Component Retargeting Layer

When remarketing pools meet their applicable Google Ads serving minimums (`>= 100` active users in the last 30 days on Display, Search RLSA, and YouTube; `>= 100` active users for Customer Match lists uploaded or refreshed after February 1, 2024 vs. `>= 1,000` matched users for older unrefreshed Customer Match lists; and `>= 1,000` active users for Demand Gen), structure retargeting around four distinct buyer-objection angles:

1. **Objection-Handling Ad**: Addresses implementation friction directly for recent non-converting visitors (e.g., `"Connect existing ad accounts in minutes with read-only audit mode"`).
2. **Verified Proof Carousel**: Highlights audited customer outcomes and concrete efficiency metrics from verified case studies.
3. **Secondary Offer / Entry Tier**: Re-engages non-converters with a lower-friction entry point, technical documentation, or interactive sandbox.
4. **Diagnostic / Audit Offer**: Invites high-intent pricing or docs visitors to run a concrete account or architecture check.

---

## B2B Funnel-Staged Audience Architecture

- **Top-of-Funnel (TOF Awareness & Interest)**:
  - Custom segments built from competitor domains, review platforms (`g2.com`, `capterra.com`, `trustradius.com`), and category problem queries.
  - Attach Customer Match active-customer exclusion lists to every prospecting campaign so acquisition spend never leaks to existing users.
- **Middle-of-Funnel (MOF Consideration)**:
  - Single-theme ad groups segmented by core capability, problem claim, or isolated competitor comparison.
- **Bottom-of-Funnel (BOF Decision)**:
  - High-intent commercial search terms layered with 30-day non-converting site visitors and onboarding/checkout abandoners (`observation` mode on Search for bid insights before narrowing to `targeting`).

---

## 3-Tier ABM & Executive Buying-Committee Segmentation

Align all B2B audience segments strictly to technical builders and budget owners (**Growth Engineers, CFOs, CTOs, and CEOs/Founders**):

- **Tier 1 (1:1 Named Strategic Accounts)**:
  - Matched Company Lists synced from CRM target accounts (for CRM list exports, pair with `attio-crm-mcp` or `unified-audience-sync`).
  - Role-specific creative tracks:
    - **CEO / CFO**: Capital efficiency, CAC payback, consolidated software/agency spend.
    - **CTO / Growth Engineer**: API control, programmatic workflows, data pipeline governance, MCP integration.
- **Tier 2 (1:Few Intent & Tech-Stack Clusters)**:
  - Grouped by category intent queries (`"alternatives"`, `"vs"`, `"pricing"`, `"api"`), technographic signals, and vertical use cases.
- **Tier 3 (1:Many Programmatic ICP)**:
  - Firmographic company-size filters (`50-5,000` employees where supported, or top household-income / B2B in-market proxies on Google Ads) paired with negative exclusions for students, job seekers, and non-buyer functions.
- **Measurement Alignment**:
  - Evaluate TOF video/social priming on qualified account reach and assisted pipeline, while holding BOF Search and retargeting to verified conversion CPA / ROAS.
