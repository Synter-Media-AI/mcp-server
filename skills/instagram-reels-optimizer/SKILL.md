---
name: instagram-reels-optimizer
description: "Optimize 9:16 vertical video ads for Instagram Reels and Stories using 3-second visual hooks, UI safe zones, captions, and Trial Reels testing. Use when the user asks to improve Instagram Reels retention, check vertical safe-zone overlays, test organic Trial Reels, or generate 9:16 AI UGC creatives; do not use for static feed ad builds, placement exclusions, or watermarked reposts."
---

# Instagram Reels & Stories Optimization

Improve short-form 9:16 vertical video retention, algorithmic distribution, Trial Reels creative testing, and paid amplification across Instagram Reels and Stories.

## Inputs & Prerequisites

1. **Creative brief or existing video metrics:** Target product/offer, ICP pain point, 3-second hook rate, 50% watch hold rate, and whether assets are net-new AI UGC or existing edits.
2. **Workspace context:** Resolved `USER_ID` and brand voice guidelines before invoking AI UGC generation.
3. **Clean source media:** Confirm assets carry zero third-party watermarks (e.g., TikTok logos) and export cleanly in native 9:16 MP4.

## Execution Workflow

1. **Audit Against Mandatory 9:16 Vertical Standards:**
   - **0-3 Second Visual Hook:** Place a high-contrast problem statement or curiosity hook in the middle third during frames `0-3s` to stop scroll drop-off.
   - **UI Safe-Zone Clearance:** Reserve the **top 15%** (profile header / Story progress bars) and **bottom 20%** (caption, audio marquee, CTA button); keep all faces, key product visuals, and text inside the **central 60% safe zone**.
   - **Burned-In Captions:** Over 70% of Reels sessions start muted - burn animated, high-contrast subtitles into the video stream.
   - **Original Content Compliance:** Strip external app watermarks and low-bitrate re-encodes that trigger Instagram distribution penalties.
2. **Run the Organic Trial Reels Validation Loop:**
   1. Publish 3-5 un-promoted 9:16 hook variations organically as **Trial Reels**.
   2. Evaluate retention diagnostics after initial reach: **3-second hook rate `> 30%`** and **50% watch hold rate `> 15%`**.
   3. Graduate only proven organic winners into paid Meta Reels ad sets or Partnership Ads.
3. **Generate Native 9:16 AI UGC Variants (Optional, Approval-Gated):** When the user requests AI-generated vertical UGC creative, confirm the persona, avatar, and script, then call `generate_ugc_ad`:
   ```json
   {
     "script_name": "generate_ugc_ad",
     "platform": "META",
     "args": [
       "--persona", "ecommerce",
       "--avatar", "asha",
       "--aspect-ratio", "9:16",
       "--user-id", "USER_ID"
     ]
   }
   ```

## Safety & Approval Gates

- **Confirm before paid generation or ad promotion:** Present the hook concepts, safe-zone layout, and UGC script for user approval before running paid video generation or attaching creatives to live Meta ad sets.
- **Synthetic media transparency:** Follow Meta and regional synthetic-performer disclosure requirements whenever shipping AI-avatar UGC in paid campaigns.

## Error Recovery & Diagnostic Fallbacks

- **Hook rate `< 30%`:** Keep the body edit intact and swap only the first 3 seconds (opening visual + headline overlay) rather than reshooting the entire video.
- **Hook rate `> 30%` but 50% hold `< 15%`:** Tighten mid-video pacing (cut dead air every 2-3s) and surface the product payoff earlier.
- **Generation failure:** If `generate_ugc_ad` fails on an invalid `--avatar` or `--persona`, inspect supported choices via `inspect_script` and present valid options instead of retrying blindly.

## Output Deliverable

Return a structured **Reels Optimization Brief** containing: (1) safe-zone & watermark audit verdict, (2) 3-5 hook scripts (`0-3s` overlay + spoken line + visual cue), (3) Trial Reels pass/fail thresholds (`>30%` hook, `>15%` hold), and (4) generated asset reference or export spec.
