---
name: streaming-tv-video-ads
description: "Direct and anti-slop QA for CTV and multi-channel video ads."
---

# Streaming TV & Multi-Channel Video Commercial Director

End-to-end production system for agency-grade **Streaming TV (CTV)** and **multi-channel video commercials** across **all StackAdapt formats** (`CTV`, `In-Stream`, `Out-Stream`, `DOOH`, `Companion Display`), **Vibe.co**, **YouTube** (`In-Stream`, `Bumper`, `Shorts`), **TikTok**, **Instagram Reels**, **Meta**, and **LinkedIn**.

> **Scope & Adjacent Skill Boundaries:**
> - **Use `streaming-tv-video-ads` (this skill)** for all Streaming TV / CTV commercials, StackAdapt video/CTV/DOOH creatives, Vibe.co spots, multi-shot narrative/comedy commercials, and multi-ratio commercial delivery packs. Supersedes `connected-tv-spots` and `ctv-creative-anti-slop-gate`.
> - **Use `documentary-video-ads`** strictly for 9:16 vertical single-founder lip-synced documentary interviews.
> - **Use `canvas-motion-hyperframes`** for pure software explainer/UI motion graphics without live-action cinema plates (or as the packaging layer inside Track A / Track B below).
> - **Use `stackadapt-ads-mcp`** for StackAdapt campaign structure, B2B negative domain shields, pixels, and ad attachment (remember: Structure BEFORE Creative on StackAdapt launches unless `creative_only: true`).
> - **Use `synthetic-media-disclosure`** before publishing any synthetic performer, likeness, or cloned voice (mandatory C2PA provenance and NY synthetic-performer law compliance).

---

## Step 0: Mandatory Brand Identity Pull & Strict Isolation (HARD GATE)

Never generate a single frame, storyboard, or voiceover before locking verified brand identity.

1. **Pull from Synter Workspace Settings First:**
   - Call `get_brand_guidelines` and `list_creative_assets` for the active workspace to retrieve the verified logo URL, color palette, typography, brand voice, and canonical destination URL.
2. **MCP Website Fallback When Missing (STOP & ASK):**
   - If `get_brand_guidelines` returns empty/incomplete brand tokens (missing logo, colors, or website URL), **STOP immediately** and ask the end user via MCP:
     > *"I don't see a saved brand kit in your workspace settings yet. What is your website URL? I'll run a quick brand pull to lock your logo, colors, and typography before building your video."*
   - Once the user provides the URL, run website brand extraction (`analyze_website` / `extract_brand_skills` / `fetch_website_report`), verify the extracted palette, fonts, and logo asset, and confirm them before proceeding to Step 1.
3. **Strict House-Brand Isolation:**
   - **Customer Workspaces:** Use ONLY the customer's verified logo, colors, fonts, and destination URL. Never inject Synter `#9CFF5A` lime, Synter logos, or Synter `$20` copy into customer spots.
   - **Synter Internal Workspaces Only:** Load references/synter-house-rules.md when producing Synter's own campaigns (enforces official atomic S-knot logo files, `$20` Unified Media Platform messaging, ban on direct agency bashing, and `https://synterai.com/signup` QR destinations).

---

## Step 1: Select Target Formats & Production Track

Select every delivery profile required by the campaign before writing shot cards (full technical tables in references/platform-specs-matrix.md):

| Profile ID | Channel & Format | Aspect & Resolution | Durations | Loudness | Mandatory Rules |
|---|---|---|---|---|---|
| `stackadapt_ctv` | StackAdapt CTV / OTT | `16:9` (`1920x1080`) | `:15`, `:30` (`:60` opt) | **`-24 LUFS`** (`-2 dBTP`) | Sound-on, 10% TV title-safe, VAST 2.0 ready, scannable QR, H.264 High@L4.1 `>= 8 Mbps` |
| `vibe_ctv` | Vibe.co Streaming TV | `16:9` (`1920x1080`) | `:15`, `:30` | **`-24 LUFS`** (`-2 dBTP`) | 29.97 CFR, sound-on, persistent corner QR bug + tight 4-5s kinetic endcard |
| `stackadapt_instream` | StackAdapt In-Stream | `16:9` (`1920x1080`) | `:06`, `:15`, `:30` | **`-14 LUFS`** (`-1 dBTP`) | `2.5-3.5 Mbps` (`<= 100 MB`), 5-second skip-safe hook |
| `stackadapt_outstream` | StackAdapt Out-Stream | `16:9`, `1:1`, `4:5` | `:15`, `:30` | **`-14 LUFS`** (`-1 dBTP`) | **Muted auto-play**: burned-in captions mandatory, visual story works silent |
| `stackadapt_dooh` | StackAdapt DOOH | `16:9` or `9:16` | `:15` | **Silent (`-an`)** | 100% visual-only, bold 20-foot typography (`>= 48px` at 1080p), zero reliance on audio |
| `youtube_instream` | YouTube / Demand Gen | `16:9` (`1920x1080`) | `:06`, `:15`, `:30` | **`-14 LUFS`** (`-1 dBTP`) | Brand + visual hook within first 5 seconds |
| `youtube_shorts` | YouTube Shorts | `9:16` (`1080x1920`) | `:15`, `:30` | **`-14 LUFS`** (`-1 dBTP`) | Native vertical framing, captions, UI safe zones |
| `tiktok` / `reels` | TikTok & IG Reels | `9:16` (`1080x1920`) | `:15`, `:30` | **`-14 LUFS`** (`-1 dBTP`) | Top 14% / bottom 20% / right 15% clear of text/QR; burned-in captions |
| `meta_feed` / `linkedin` | Meta & LinkedIn Feed | `4:5` (`1080x1350`) / `1:1` | `:15`, `:30` | **`-14 LUFS`** (`-1 dBTP`) | Muted-start captions, native framing (never blind center-crop) |

### Choose the Production Track
- **Track A - Anchored Multi-Shot Cinema + HyperFrames Packaging (DEFAULT for CTV, Vibe, StackAdapt, YouTube, TikTok):**
  Live-action narrative or comedy driven by Nano Banana 3 keyframe anchors -> distinct 4-8s I2V cinema shots -> real Playwright/HyperFrames UI beat -> HyperFrames kinetic corner QR bug + tight 4-5s animated endcard.
- **Track B - Pure HyperFrames Editorial Motion (OPTIONAL for actor-free product launches, data spots, or DOOH):**
  100% deterministic `1920x1080` HTML/CSS/SVG + GSAP in HyperFrames with real captured product UI, editorial photography stills, and single-take VO.

---

## Step 2: Directing Grammar & Non-Negotiable Anti-Slop Laws

Read references/cinema-dramaturgy-and-deslop.md before authoring any shot prompt. Five laws eliminate the wonky limbs, reversed laptops, and flat AI-slop feel:

1. **Scene Formula & Three-Jobs Rule (Walter Murch Grammar):**
   Every shot MUST do at least one job: *change emotion*, *advance physical action*, or *raise pressure*. If the viewer's state is identical at the start and end of a shot, cut it. For 15s spots use 3-4 crisp beats; for 30s spots use 5-6 distinct beats. **Never loop a single clip to pad runtime.**
2. **Details Law & Zero Booster-Word Mush:**
   Every shot prompt MUST specify **three concrete physical details**: (1) one *environmental pressure* (flickering fluorescent tube, steam off mug, warm lamp spill), (2) one *physical body micro-action* (jaw locks, eyebrows shoot up, shoulders drop), and (3) one *sound or visual motif*.
   - **BANNED WORDS (hard-failed by linter):** `cinematic`, `ultra-realistic`, `photorealistic`, `4K`, `8K`, `masterpiece`, `stunning`, `epic`, `award-winning`, `high production value`, `beautiful lighting`, `dynamic camera`, `authentic joyful acting`.
   - Replace boosters with real capture pipeline facts: `35mm color negative, 50mm lens, natural light falloff, subtle skin pores, slight film grain`.
3. **1-Action-Per-Shot Physics Rule (Zero Wonky Movement):**
   Limit every 4-6s AI video clip to **ONE primary physical action** and **ONE primary camera move** (e.g., locked static frame or slow 50mm push-in). Keep hands calm, resting, or holding one simple rigid object. Never ask a video model to type furiously, juggle props, turn 180 degrees, and emote in the same clip. Create energy through **hard cuts between angles** (`Wide -> Medium -> Close-Up Reaction`), not chaotic movement inside one shot.
4. **Separate-Plate UI & Laptop Ban Rule (Zero Reversed Laptops or Lid UI):**
   - **NEVER** prompt an AI image or video model to generate an open laptop facing the camera, software dashboards, readable UI text, or brand logos inside live-action scenes.
   - Live-action cinema shots carry **human emotion, premise, and reaction only** (keep desks clean or devices closed/off-frame).
   - Product UI belongs on a **dedicated full-screen HyperFrames plate** captured from the real product/website (`npx hyperframes capture <url> --json` or Playwright) - crisp, real, zero hallucinations.
   - Brand logos are **ALWAYS composited programmatically** from the verified workspace brand asset inside HyperFrames (never drawn by diffusion models).
5. **Pre-Generation Lint Gate (MANDATORY):**
   Save your shot list as `shots.json` and run the deterministic prompt linter before spending any image or video generation credits:
   ```bash
   python3 .agents/skills/streaming-tv-video-ads/tools/prompt_deslop_lint.py \
     --shots shots.json \
     --brand-scope customer   # or "synter" ONLY on Synter internal workspaces
   ```
   Fix every reported error until exit code is `0`.

---

## Step 3: Two-Stage Production Workflow (Stage-1 Keyframe Gate -> Stage-2 Render)

### Stage 1: Anchor Keyframes & Pre-Viz Approval (~$0.10 Before Video Spend)
1. **Lock Character & Set Anchors (`Nano Banana 3` / `gemini-3.1-flash-image-preview`):**
   Generate 1 clean `16:9` start keyframe per shot (passing the character anchor still via `inlineData` across every shot featuring that actor so face, hair, wardrobe, and lighting stay 100% locked).
2. **Stage-1 Visual Review:**
   - Visually inspect EVERY keyframe still with `read_file` before animating. Reject any still with deformed hands, weird eyes, reversed props, unintended text, or off-brand styling.
   - On Synter Canvas workflows, publish the timed shot cards + keyframe previews via `create_creative_storyboard` (`creative-storyboard-canvas`) and obtain Stage-1 sign-off before firing paid video generation (skip pause only when an autonomous pre-approved brief explicitly authorizes full execution).

### Stage 2: Model Routing, Hybrid Audio & HyperFrames Packaging
1. **Active Video Generation Models (NEVER Use Dead Preview Endpoints):**
   - **Never call dead endpoints** (`veo-3.1-generate-preview`, `veo-3.1-fast-generate-preview`, `veo-2:generateVideo`).
   - **On-camera speaking / dialogue shots:** Route to native-audio models (**Meta Muse Video 2** via Venice AI `VENICE_API_KEY_STG`, or **Google `gemini-omni-1.1-flash`** via `https://generativelanguage.googleapis.com/v1beta/interactions`) OR audio-driven lip-sync (**ByteDance `OmniHuman v2`**). **Never paste separate TTS voiceover onto moving lips.**
   - **Observational / silent-mouth comedy / reaction I2V shots:** Route to **ByteDance `Seedance 2.5`** (image-to-video anchored to the approved Nano Banana 3 keyframe; explicitly state `"mouth closed, silent natural reaction, no subtitles, no background music"`).
   - Keep each shot to `4-8s` of unique footage. Never repeat or loop a clip.
2. **Hybrid Audio Assembly:**
   - For observational B-roll + endcard narration: synthesize the ENTIRE voiceover script in **ONE single API call** (`models/gemini-3.8-flash-tts` with mandatory RIFF `data`-chunk extraction to strip trailing `C2PA` static bytes, or `ElevenLabs`). Never splice separate per-sentence TTS files with mismatched room tone.
   - Mix speech cleanly over a subtle low-passed music bed (`lowpass=f=2400`, sidechain-ducked beneath voice) and crisp diegetic SFX. Keep spoken copy concise (~32-38 words for `:15`, ~65-75 words for `:30`) so pacing breathes.
3. **HyperFrames Kinetic Broadcast Packaging (NO Pillow Static Cards, NO 12s Freeze):**
   - Author the full assembly in **HyperFrames** (`1920x1080`, `30fps` or `29.97fps`, HTML/CSS/SVG + GSAP). Never draw endcards with Python `PIL.ImageDraw`.
   - **QR Code Dwell Without Boring Freeze:** Place a compact, high-contrast **corner QR bug** inside the 10% TV title-safe area during the final `6-8s` of live footage, followed by a tight **`4.0-5.0s` kinetic branded endcard** (subtle motion, verified brand logo, crisp `>= 28px` 10-foot typography, full scannable SVG QR code + short canonical URL). Total scannable QR dwell is `10-13s` with ZERO dead 12-second freeze!
   - **Native Multi-Ratio Cuts:** For `9:16` (TikTok, Reels, Shorts, DOOH vertical) and `1:1`/`4:5` (StackAdapt Out-Stream, Meta, LinkedIn), render native HyperFrames compositions with subject-centered framing, UI safe-zone clearance, and burned-in captions (never blind center-crops that slice faces or QR codes).

---

## Step 4: Broadcast Mastering & Multi-Format Export

Run `tools/master_multi_format.py` to produce platform-exact masters with two-pass linear `loudnorm` (`-24 LUFS` for CTV, `-14 LUFS` for Web/Social, silent `-an` for DOOH):

```bash
python3 .agents/skills/streaming-tv-video-ads/tools/master_multi_format.py \
  --source deliverables/master_16x9_raw.mp4 \
  --profiles stackadapt_ctv,vibe_ctv,stackadapt_instream,stackadapt_outstream_16x9,stackadapt_dooh_16x9,youtube_instream,tiktok \
  --vertical-source deliverables/master_9x16_raw.mp4 \
  --captions deliverables/captions.srt \
  --output-dir deliverables/exports/
```

This writes every requested MP4 plus `deliverables/exports/delivery_manifest.json` with verified `ffprobe` telemetry for each deliverable.

---

## Step 5: Executable Anti-Slop QA Gate (MANDATORY Before Delivery/Upload)

Run `tools/ctv_qa_gate.py` on **every** exported master before presenting it or uploading to StackAdapt, Vibe.co, YouTube, or TikTok:

```bash
python3 .agents/skills/streaming-tv-video-ads/tools/ctv_qa_gate.py \
  --input deliverables/exports/spot_stackadapt_ctv.mp4 \
  --profile stackadapt_ctv \
  --target-duration 30 \
  --expect-qr-prefix "https://clientdomain.com/" \
  --contact-sheet deliverables/exports/qa_contact_sheet.png \
  --vision-check
```

### Hard-Fail Checks Enforced by `ctv_qa_gate.py`
1. **Container & Codec:** Exact `WxH`, constant frame rate (`29.97` or `30.0`), H.264 `yuv420p`, exact duration (`±0.35s`), bitrate & file size within profile cap.
2. **Audio Presence, Loudness & Static Audit:** Confirms active stereo `48kHz` AAC track (non-silent `mean_volume > -48 dB`, except `stackadapt_dooh`), integrated loudness within target (`-24.0 ± 1.5 LUFS` CTV / `-14.0 ± 1.5 LUFS` Web), true peak within ceiling, and zero PCM click/C2PA static bursts.
3. **Loop & Dead-Freeze Detection:** Computes 1-FPS frame perceptual diffs; hard-fails if any `>= 3s` clip segment repeats earlier footage (catches clip looping) OR if the endcard stays frozen static `> 6.5s` (30s) / `> 4.5s` (15s) OR if any mid-spot black flash frames exist.
4. **Programmatic QR Verification:** Decodes QR via `zbarimg`/`pyzbar`/`cv2`, verifies exact destination prefix, and hard-fails on deprecated `/get-started` URLs.
5. **Visual & Multimodal Inspection:** Generates a timestamped 1-FPS `qa_contact_sheet.png` (and runs Gemini Vision `--vision-check` when enabled) to flag reversed laptops, UI on laptop lids, deformed hands, hallucinated logos, or setting-vs-dialogue mismatch. **Always inspect `qa_contact_sheet.png` via `read_file`** before approving.

### Failure Recovery & Auto-Retry Loop
- **If a single shot fails QA (wonky hands, prop error, lip-sync drift):** Discard and regenerate ONLY that shot (max 2 retries per shot) with tightened physical constraints - never re-render passing shots or loop a neighbor clip.
- **If audio loudness fails:** Re-run `master_multi_format.py` with two-pass linear `loudnorm` (`-c:v copy` where possible).
- **If QR fails decode:** Increase QR size by 15%, ensure `>= 4:1` quiet zone on a solid high-contrast plate inside 10% title-safe margins, and re-render HyperFrames packaging.
- **Publish Gate:** Never upload or activate spend on StackAdapt, Vibe.co, YouTube, Meta, or TikTok until the QA gate passes with exit code `0`, `synthetic-media-disclosure` compliance is logged, and the user approves the previewed spot and contact sheet.

---

## Output Contract

Always return:
1. **Brand Verification Proof:** Source (`workspace_settings` vs `mcp_website_pull`), verified logo URL, palette, and destination URL.
2. **Deliverables Table:** Profile ID, file path, resolution, fps, duration, bitrate, measured LUFS / True Peak, caption state, and QR decode URL.
3. **QA Receipt:** Exit status of `prompt_deslop_lint.py` and `ctv_qa_gate.py`, path to `qa_contact_sheet.png`, and explicit note on programmatic audio checks (`loudnorm`/`volumedetect`/PCM discontinuity) vs human ear check.

## Reference Files & Executable Scripts

- references/cinema-dramaturgy-and-deslop.md - Film grammar (Murch Rule of Six, Details Law, 1-Action Physics, Separate-Plate UI Rule, de-slop prompt skeletons for Nano Banana 3, Muse Video 2, Seedance 2.5, Gemini Omni 1.1 Flash).
- references/platform-specs-matrix.md - Complete 2026 technical spec tables for all StackAdapt video/CTV/DOOH/companion formats, Vibe.co, YouTube, TikTok, Reels, Meta, and LinkedIn.
- references/synter-house-rules.md - Isolated rules for Synter-owned workspaces ONLY (official logo paths, `$20` Unified Media positioning, agency-bashing ban, UTM QR format).
- tools/prompt_deslop_lint.py - Deterministic pre-generation linter for shot cards and prompts.
- tools/master_multi_format.py - Two-pass linear loudness mastering (`-24 LUFS` CTV / `-14 LUFS` web / silent DOOH) and multi-platform export packager.
- tools/ctv_qa_gate.py - Executable post-render broadcast, audio, loop/freeze, QR, and Vision-LLM anti-slop validator.

## Thumbnail & Poster Flash Gate (`thumbnail-flash-test`)

Pair every YouTube In-Stream, StackAdapt In-Stream/Out-Stream, LinkedIn, Meta, and TikTok spot with a custom poster/thumbnail passing `thumbnail-flash-test`: `0-4` bold words, `>= 4.5:1` luminance contrast legible at `168x94px`, clear YouTube bottom-right `180x64` and LinkedIn top-left `300x60` safe zones, and programmatically composited official logo (never AI-drawn).
