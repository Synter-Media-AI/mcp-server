---
name: creative-fatigue-detector
description: "Detect ad creative fatigue early using CTR velocity, frequency caps, 3s video hook drops, and CPM inflation to trigger modular refreshes. Use when the user asks to diagnose creative fatigue, set ad refresh cadences, check frequency creep, or swap burned-out hooks; do not use for statistical A/B test winner analysis (use creative-testing) or competitor ad audits (use creative-intelligence)."
---

# Creative Fatigue Detection & Anti-Entropy Refresh Engine

Detect and remediate creative decay **before** CPA spikes by monitoring multi-signal velocity thresholds, platform lifespan cadences, and modular hook-body replacement across connected ad networks.

```mermaid
flowchart TD
    subgraph Sentry["1. Fatigue & Velocity Sentry"]
        Metrics["Pull Complete-Day Ad Telemetry<br/>(Impressions, Frequency, CTR, 3s Hook Rate, CPM, CPA)"]
        Eval{"2+ Signals in 72h Window?"}
        Metrics --> Eval
        Eval -- "Freq > 2.5 (Prospecting)<br/>or Freq > 3.0 (Retargeting)" --> Alert["Fatigue Confirmed"]
        Eval -- "CTR drop >= 20% vs 7d baseline<br/>+ CPM rise >= 15%" --> Alert
        Eval -- "3s Hook Rate < 20% (after > 25%)" --> Alert
    end
    subgraph Remediation["2. Modular Remediation"]
        Alert --> Router{"Isolate Decay Mode"}
        Router -- "Hook Burnout" --> SwapHook["Swap 3s Opener (Keep Winning Body)"]
        Router -- "Visual Fatigue" --> RotateFormat["Rotate Format (9:16 Video <-> Carousel <-> Static)"]
        Router -- "Angle Exhaustion" --> NovelAngles["Introduce New Pain Point / Mechanism Angle"]
    end
    subgraph Deployment["3. Sandbox Validation"]
        SwapHook & RotateFormat & NovelAngles --> Sandbox["Stage in 3:2:2 Dynamic Creative Sandbox"]
        Sandbox --> Promote["Graduate Verified Winners After Approval"]
    end
```

## Prerequisites & Inputs

1. **Performance telemetry**: Minimum 7-14 complete days of ad-level impressions, spend, CTR, frequency, CPM, CPA, and (for video) 3-second thumbstop/hook rate. Exclude partial `"today"` rows.
2. **Audience tier classification**: Distinguish **Prospecting** (cold/lookalike) from **Retargeting** (warm site/engaged) before applying frequency thresholds.
3. **Minimum sample gate**: Require `>= 1,000` impressions per ad before diagnosing fatigue; below that threshold, classify as `insufficient_volume` rather than fatigued.

---

## Execution Workflow

### Step 1: Evaluate 72-Hour Multi-Signal Triggers
A single metric fluctuation is normal auction noise. Confirm creative fatigue only when **two or more** signals fire concurrently within a 72-hour complete-day window:

| Signal Metric | Threshold Gate | Staged Remediation |
| :--- | :--- | :--- |
| **CTR Velocity** | Drops `>= 20%` vs prior 7-day baseline | Stage fresh creative variants in Synter Cloud Canvas |
| **Prospecting Frequency** | `Frequency > 2.5` (7-day window) | Stage 3+ fresh variants or broaden audience |
| **Retargeting Frequency** | `Frequency > 3.0` (7-day window) | Stage immediate format/hook rotation |
| **3s Video Hook Rate** | Drops `< 20%` (after previously `> 25%`) | Modular hook swap: keep winning body, test 5 new 3s openers |
| **CPM Inflation** | Rises `>= 15%` with unchanged targeting | Diversify format (9:16 video <-> static card <-> carousel) |
| **CPA Creep** | Climbs `>= 15%` above target CPA for 3 consecutive complete days | Deploy novel messaging angle, not minor copy edits |

### Step 2: Check Platform Lifespan & Refresh Cadence

| Ad Platform | Format | Typical Lifespan | Proactive Refresh Cadence |
| :--- | :--- | :--- | :--- |
| **TikTok Ads** | In-feed short-form video / Spark Ads | 1-2 wks (Spark: 2-3 wks) | Weekly (Spark: bi-weekly) |
| **Meta Ads (IG/FB)** | Reels/Stories (9:16) / Feed static / Carousels | 2-3 wks / 1-2 wks / 3-4 wks | Weekly hooks / 2x weekly statics / bi-weekly carousels |
| **X Ads** | Timeline video & image cards | 1-2 weeks | Weekly creative refresh |
| **LinkedIn Ads** | Single-image & document carousels | 3-5 weeks | Bi-weekly creative refresh |
| **Google PMax / YouTube** | Asset group visuals & video | 3-6 weeks | Monthly asset-group hygiene |

### Step 3: Build Anti-Entropy Modular Replacements
Prevent generative convergence (repetitive copy/layouts) by isolating the variable that decayed:
1. **Hook-Body-CTA Modularization**: Replace only the opening 3 seconds first when mid-video retention and CVR remain healthy.
2. **4-Angle Rotation**: Cycle systematically across **Pain/Frustration**, **Direct Mechanism/Demo**, **Social Proof/Case Metric**, and **Counter-Intuitive Insight**.
3. **3:2:2 Sandbox Matrix**: Stage **3 Visuals x 2 Primary Texts x 2 Headlines** in an isolated test ad set alongside a 4-tier buffer (3-5 concepts in Ideation, Production, Testing Queue, and 5-10 Scaling Winners).

---

## Safety, Approval Gates & Error Recovery

- **Never auto-pause top-converting ads unannounced**: Stage replacement creatives in draft/sandbox first and obtain explicit user approval before pausing live ads or shifting campaign budgets.
- **Separate auction/tracking shocks from fatigue**:
  - If CPM rises across *all* campaigns simultaneously (e.g. Q4 seasonal auction spike) while frequency `< 1.8`, report **auction pressure**, not creative fatigue.
  - If CTR holds steady while CPA spikes suddenly to infinity (`0` conversions), run `conversion-tracking` first to rule out broken tags before touching creative.
  - If ad-level frequency or video-hook metrics are unavailable from a platform API, report those columns as `unavailable` (never `0`) and evaluate using CTR + CPM + CPA trends.

## Outputs & Example

Return a **Fatigue Diagnostic Table** (`ad_name`, `platform`, `tier`, `7d_freq`, `ctr_delta`, `cpm_delta`, `hook_rate`, `status`, `recommended_swap`) plus a concrete **3:2:2 Refresh Brief**.

**Example - Meta Prospecting Reels Ad Decay:**
- **Input**: Ad `Reels_PainPoint_v2` (Prospecting) over complete days Mon-Sun: 7d Frequency `2.9`, CTR fell `1.85% -> 1.38%` (`-25.4%`), 3s Hook Rate fell `29% -> 17%`, while post-click CVR held steady at `4.1%`.
- **Diagnosis**: Confirmed **Hook Burnout** (3 concurrent signals; body/landing page CVR still healthy).
- **Deliverable**: Keep the existing product-demo body and landing URL; stage 5 new 3-second openers across 2 messaging angles in a paused sandbox ad set and request user approval to launch the test before tapering `Reels_PainPoint_v2`.
