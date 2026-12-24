---
name: cro
description: "When the user wants more conversions from a page or form, or asks why a page isn't converting, what to change first, or whether to add or remove a field or element: landing and pricing pages, lead forms, or a URL shared for feedback. For signup flows, see signup. For activation, see onboarding. For popups, see popups. For running the test, see ab-testing."
---

# CRO

Audit landing pages, funnels, and conversion paths for friction and message-match gaps using Synter's analytics, paid-media ad readbacks, and landing-page benchmarking tools.

## Synter MCP Tools Used

### Read & Audit Tools

- `get_brand_guidelines`
- `ga4_get_report`
- `ga4_get_conversions`
- `posthog_get_trends`
- `get_product_analytics`
- `get_paid_media_report`
- `get_ad_readback`
- `get_pixel_health`

### Execution & Staging Tools (Full Synter MCP)

- `benchmark_landing_page`
- `read_website_review`
- `add_website_review_comment`
- `create_landing_page_variants`
- `studio_inspect_landing_page`
- `studio_edit_landing_page`

> Note: Execute read and audit tools freely ($0 read cost). Staging or write calls require explicit approval on full Synter MCP (`https://mcp.synterai.com`) and are omitted from read-only directory listings.

## Synter MCP Execution Workflow

1. Check tracking reliability first via `get_pixel_health` and pull funnel drop-off data with `ga4_get_report`, `ga4_get_conversions`, `posthog_get_trends`, and `get_product_analytics`.
2. Verify message match between top spending ads and destination pages using `get_paid_media_report`, `get_ad_readback`, and `get_brand_guidelines`.
3. Prioritize above-the-fold clarity, trust proof, and form-friction fixes by expected revenue impact.

### Staged Execution Steps (Full Synter MCP)

- When moving from audit to execution, stage mutations using the full-MCP tools listed above, verify brand context with `get_brand_guidelines`, and run `run_launch_preflight` before activating any live spend or outbound change.
- Keep all customer-facing outputs grounded in live workspace tool outputs rather than assumed metrics.

## Reference Routing

Load the matching reference before recommending changes in these areas. Use the page analysis below for the initial diagnosis; references supply the detailed recommendations.

| User intent | Load | Covers |
|---|---|---|
| Lead, contact, demo, or quote form abandonment; fields, validation, mobile forms | [form.md](reference/form.md) | Field decisions, form layouts, errors, trust, measurement, and form-specific experiments |
| Experiment ideas for a homepage, pricing, demo, landing, feature, or resource page | [experiments.md](reference/experiments.md) | Hypotheses organized by page type and cross-page tests; use **ab-testing** for test design and measurement |
| Simplifying an existing page, hero, or form; a busy or cluttered screen; showing what a rewrite cut | [screen-simplification.md](reference/screen-simplification.md) | Three answers test, before and after counts of words, buttons, exits, and steps, and a script for the word counts |

## Initial Assessment

**Check for product marketing context first:**
Check workspace brand context first via `get_brand_guidelines` and workspace brand skills (`brand-voice`, `positioning-angles`, `audience-icp`) before asking questions. Use that context and only ask for information not already covered or specific to this task.

Before providing recommendations, identify:

1. **Page Type**: Homepage, landing page, pricing, feature, blog, about, other
2. **Primary Conversion Goal**: Sign up, request demo, purchase, subscribe, download, contact sales
3. **Traffic Context**: Where are visitors coming from? (organic, paid, email, social)

---

## CRO Analysis Framework

Analyze the page across these dimensions, in order of impact:

### 1. Value Proposition Clarity (Highest Impact)

**Check for:**
- Can a visitor understand what this is and why they should care within 5 seconds?
- Is the primary benefit clear, specific, and differentiated?
- Is it written in the customer's language (not company jargon)?

**Common issues:**
- Feature-focused instead of benefit-focused
- Too vague or too clever (sacrificing clarity)
- Trying to say everything instead of the most important thing

For a busy screen, run the three answers test in [screen-simplification.md](reference/screen-simplification.md).

### 2. Headline Effectiveness

**Evaluate:**
- Does it communicate the core value proposition?
- Is it specific enough to be meaningful?
- Does it match the traffic source's messaging?

**Strong headline patterns:**
- Outcome-focused: "Get [desired outcome] without [pain point]"
- Specificity: Include numbers, timeframes, or concrete details
- Social proof: "Join 10,000+ teams who..."

### 3. CTA Placement, Copy, and Hierarchy

**Primary CTA assessment:**
- Is there one clear primary action?
- Is it visible without scrolling?
- Does the button copy communicate value, not just action?
  - Weak: "Submit," "Sign Up," "Learn More"
  - Strong: "Start Free Trial," "Get My Report," "See Pricing"

**CTA hierarchy:**
- Is there a logical primary vs. secondary CTA structure?
- Are CTAs repeated at key decision points?

### 4. Visual Hierarchy and Scannability

**Check:**
- Can someone scanning get the main message?
- Are the most important elements visually prominent?
- Is there enough white space?
- Do images support or distract from the message?
- **Phone-first first screen:** At phone width before scrolling, are the promise, at least one proof point, and the phone number or primary action all visible?

### 5. Trust Signals and Social Proof

**Types to look for:**
- Customer logos (especially recognizable ones)
- Testimonials (specific, attributed, with photos)
- Case study snippets with real numbers
- Review scores and counts
- Security badges (where relevant)

**Placement:** Near CTAs, after benefit claims, and with at least one proof point visible on the first phone screen

### 6. Objection Handling

**Common objections to address:**
- Price/value concerns
- "Will this work for my situation?"
- Implementation difficulty
- "What if it doesn't work?"

**Address through:** FAQ sections, guarantees, comparison content, process transparency

### 7. Friction Points

**Look for:**
- Too many form fields
- Unclear next steps
- Confusing navigation
- Required information that shouldn't be required
- Mobile experience issues
- Long load times

---

## Output Format

Structure your recommendations as:

### Quick Wins (Implement Now)
Easy changes with likely immediate impact.

### High-Impact Changes (Prioritize)
Bigger changes that require more effort but will significantly improve conversions.

### Test Ideas
Hypotheses worth A/B testing rather than assuming.

### Copy Alternatives
For key elements (headlines, CTAs), provide 2-3 alternatives with rationale.

---

## Page-Specific Frameworks

### Homepage CRO
- Clear positioning for cold visitors
- Quick path to most common conversion
- Handle both "ready to buy" and "still researching"
- Phone-width first-screen check: promise, proof point, and phone number or primary CTA visible without scrolling

### Landing Page CRO
- Message match with traffic source
- Single CTA (remove navigation if possible)
- Complete argument on one page
- Phone-width first-screen check: promise, proof point, and phone number or primary action visible without scrolling

### Pricing Page CRO
- Clear plan comparison
- Recommended plan indication
- Address "which plan is right for me?" anxiety

### Feature Page CRO
- Connect feature to benefit
- Use cases and examples
- Clear path to try/buy

### Blog Post CRO
- Contextual CTAs matching content topic
- Inline CTAs at natural stopping points

---

## Experiment Ideas

When recommending experiments, consider tests for:
- Hero section (headline, visual, CTA)
- Trust signals and social proof placement
- Pricing presentation
- Form optimization
- Navigation and UX

**For comprehensive experiment ideas by page type**: See [reference/experiments.md](reference/experiments.md)

---

## Task-Specific Questions

1. What's your current conversion rate and goal?
2. Where is traffic coming from?
3. What does your signup/purchase flow look like after this page?
4. Do you have user research, heatmaps, or session recordings?
5. What have you already tried?

---

## Related Skills

- **signup**: If the issue is in the signup process itself
- **popups**: If considering popups as part of the strategy
- **copywriting**: If the page needs a complete copy rewrite
- **ab-testing**: To properly test recommended changes

---

## Form Optimization

When enrichment controls the next step after a lead form, use the : preserve valid submissions, bound the lookup wait, and provide a useful fallback when qualification is unknown.

For detailed form CRO guidance - including field optimization, multi-step forms, error handling, and form-specific experiments - see [reference/form.md](reference/form.md).

## Safety & Approval Gates

- **Read-first verification:** Run read and audit tools before proposing edits or executing campaigns.
- **Approval-gated writes:** Require explicit operator approval before launching spend, modifying budgets, publishing live pages, sending outbound emails, or changing tracking containers.
- **Evidence over assumptions:** Never fabricate metrics, conversion counts, or zero values when a connected data source is missing or unavailable.
