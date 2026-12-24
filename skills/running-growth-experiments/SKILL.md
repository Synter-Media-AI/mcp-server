---
name: running-growth-experiments
description: "Designs and evaluates controlled growth experiments with falsifiable hypotheses, holdouts, MDE sample sizing, lag maturity, and guardrails. Use when the user asks to design an A/B test, measure brand search or channel incrementality, compare match types or bidding strategies, or judge test winners; do not use for routine single-variable edits without a control group."
---

# Running Growth Experiments

Design, monitor, and evaluate causal growth experiments across bidding, brand search, creative, landing pages, audiences, and channels. Never label routine unsplit campaign edits as "experiments": every experiment requires a falsifiable hypothesis, comparable randomized/holdout units, one isolated treatment variable, a primary metric, downstream guardrails, a pre-registered stopping rule, and a formal decision record.

## Inputs & Pre-Launch Test Contract

Query baseline volume and conversion lag via `synter.query` first, then lock all six Test Contract fields before launching:

1. **Business Question & Falsifiable Hypothesis**: *"Changing [single variable] for [unit] will move [primary KPI] by at least [MDE] within [window] without degrading [guardrail]."*
2. **Randomization / Holdout Unit**: User/cookie split, matched geo pair, query/campaign draft-experiment split, or time block.
3. **Control vs Treatment Isolation**: Exact baseline control, treatment specification, and confirmation of **one material difference** (preserving offer, audience, budget parity, and tracking across arms).
4. **Primary KPI & Deepest Guardrails**: Revenue/qualified-pipeline primary metric (where volume permits) plus downstream CAC, refund/churn, or lead-quality guardrails.
5. **Statistical Sizing & Timing**: Baseline conversion rate, Minimum Detectable Effect (MDE), power/confidence target (e.g., `80%` power, `95%` confidence), minimum sample per arm, runtime, attribution lag buffer, and novelty window.
6. **Governance**: Contamination risks, audience/geo exclusions, owner, fixed decision date, and pre-agreed actions (`ship`, `iterate`, `stop`, `redesign`).

## Workflow

1. **Select the Appropriate Causal Design**
   - **Creative / Landing Page A/B**: Randomize traffic evenly; hold audience, bid strategy, offer, and pixel events identical.
   - **Brand Search Incrementality**: Run matched geo, audience, or time holdouts accounting for organic search capture and competitor conquesting - never rely on naive pre/post spend comparisons alone.
   - **Bidding / Match-Type Split**: Use native platform campaign experiments (`50/50` cookie/auction split); lock query negatives, budgets, and conversion-goal definitions during the flight.
   - **Channel Lift**: Use platform conversion-lift studies or matched geo holdouts.
   - **Video / Hook Validation**: Validate hook retention and click intent cheaply first, then promote winners strictly on qualified downstream conversions.

2. **Construct Experiments & Runbook Views**
   Load `building-campaign-dashboards` and publish (`synter.artifacts`) an **Experiments View** and **Runbook View** containing: (1) test register & live status, (2) cumulative sample & control/variant trends, (3) effect-size estimate with confidence/credible interval, (4) downstream guardrails & lag-maturity progress, (5) creative x landing-page matrix where applicable, (6) decision record, and (7) owner, next checkpoint, and approval state.

3. **Gate Launch & Winner Promotion on Explicit Approval**
   Because `approval: required` applies, obtain human sign-off on the Test Contract before traffic splits go live and again before scaling winners, pausing arms, or shifting budgets.

4. **Evaluate Results at Maturity (No Peek-and-Stop)**
   Wait until **both** minimum sample size AND post-flight attribution lag complete before calling an outcome:
   - Check allocation balance / Sample Ratio Mismatch (SRM), tracking parity across arms, lag maturity, and guardrail health first.
   - Report point estimate + uncertainty interval (never bare `p < 0.05` claims).
   - Run subgroup cuts only **after** the primary readout and label them `Exploratory`.
   - Declare `Inconclusive` cleanly when underpowered - small samples do not prove zero effect.
   - **Final Step - Synter Ångström Verification**: Call `angstrom_verify_output` with same-run `synter.query` / experiment readback results after completing maturity, statistical/SRM, tracking-parity, and guardrail checks, and include concrete verification proof in the response (live experiment/campaign status, entity IDs, and provider readback values).

## Error Recovery & Contamination Handling

- **Sample Ratio Mismatch (e.g., `50/50` split delivers `58/42`) or Tracking Break**: Invalidate causal winner claims immediately (`INVALIDATED: SRM_OR_TRACKING_SKEW`), diagnose redirect latency or pixel loss, and restart cleanly.
- **Insufficient Baseline Volume for MDE (<4-6 Weeks)**: Widen MDE to big-swing treatments (new offer/architecture rather than button color) or step up one verified funnel stage with documented proxy-to-revenue correlation - never run severely underpowered micro-tests.

## Output Example (Pre-Launch Test Contract)

```markdown
### Experiment Contract - `EXP-2026-10-LP-Interstitial`
- **Hypothesis**: Routing LinkedIn ABM traffic through a dark-mode interactive ROI calculator page (Treatment) vs static PDF gate (Control) will lift verified `demo_booked` CVR by >=35% relative (`2.2% -> 3.0%`) without increasing cost per SQL.
- **Design & Split**: 50/50 URL randomized split; identical LinkedIn campaign, bid, and CAPI `Lead` + `Schedule` tracking.
- **Sizing & Lag**: ~6,200 clicks/arm required (`80%` power, `95%` two-sided at `2.2%` baseline vs `3.0%` treatment); at ~200 clicks/arm/day from `2026-10-11`, requires a 31-day flight (`2026-11-11`) + 7-day booking attribution lag -> Decision readout on `2026-11-18`.
- **Approval Gate**: Ready for launch sign-off.
```
