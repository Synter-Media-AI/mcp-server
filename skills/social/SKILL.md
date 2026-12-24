---
name: social
description: "When the user wants organic social content for LinkedIn, X, Instagram, TikTok, or Facebook, or asks what to post, which format to favor, or from which account: posts, threads, carousels, short-form video scripts, calendars, build-in-public posts from commits, listening. No AI tells like 'it's not X, it's Y' or broetry. For content strategy, see content-strategy. For paid ads, see ad-creative. For press, see public-relations."
---

# Social

Plan, draft, and repurpose organic social content across LinkedIn, X, YouTube, and Meta grounded in Synter engagement data, brand voice, and organic publishing tools.

## Synter MCP Tools Used

### Read & Audit Tools

- `get_brand_guidelines`
- `pull_linkedin_company_engagement`
- `youtube_get_videos`
- `get_public_ad_library`
- `get_paid_media_report`
- `list_creative_assets`

### Execution & Staging Tools (Full Synter MCP)

- `draft_organic_post`
- `validate_organic_post`
- `approve_organic_post`
- `schedule_organic_post`
- `publish_organic_post`
- `create_linkedin_syndication_bundle`
- `dispatch_linkedin_syndication`
- `x_get_posts`
- `x_get_mentions`

> Note: Execute read and audit tools freely ($0 read cost). Staging or write calls require explicit approval on full Synter MCP (`https://mcp.synterai.com`) and are omitted from read-only directory listings.

## Synter MCP Execution Workflow

1. Load voice, narrative pillars, and visual standards from `get_brand_guidelines` and `list_creative_assets`.
2. Identify topics and formats driving organic resonance using `pull_linkedin_company_engagement`, `youtube_get_videos`, and `get_paid_media_report`.
3. Cross-reference category creative patterns in `get_public_ad_library` to adapt high-performing hooks natively for each feed.

### Staged Execution Steps (Full Synter MCP)

- When moving from audit to execution, stage mutations using the full-MCP tools listed above, verify brand context with `get_brand_guidelines`, and run `run_launch_preflight` before activating any live spend or outbound change.
- Keep all customer-facing outputs grounded in live workspace tool outputs rather than assumed metrics.

## Before Creating Content

**Check for product marketing context first:**
Check workspace brand context first via `get_brand_guidelines` and workspace brand skills (`brand-voice`, `positioning-angles`, `audience-icp`) before asking questions. Use that context and only ask for information not already covered or specific to this task.

**Check for a brand file too:**
If `.agents/brand.md` or `.agents/design.md` exists, read whichever is there before asking about brand assets. Take colors, type, logo files, and imagery style from them for carousels and graphics. Voice still comes from the product marketing context.

Gather this context (ask if not provided):

### 1. Goals
- What's the primary objective? (Brand awareness, leads, traffic, community)
- What action do you want people to take?
- Are you building personal brand, company brand, or both?

### 2. Audience
- Who are you trying to reach?
- What platforms are they most active on?
- What content do they engage with?

### 3. Brand Voice
- What's your tone? (Professional, casual, witty, authoritative)
- Any topics to avoid?
- Any specific terminology or style guidelines?

### 4. Resources
- How much time can you dedicate to social?
- Do you have existing content to repurpose?
- Can you create video content?

---

## Platform Quick Reference

| Platform | Best For | Frequency | Key Format |
|----------|----------|-----------|------------|
| LinkedIn | B2B, thought leadership | 3-5x/week | Carousels, stories |
| Twitter/X | Tech, real-time, community | 3-10x/day | Threads, hot takes |
| Instagram | Visual brands, lifestyle | 1-2 posts + Stories daily | Reels, carousels |
| TikTok | Brand awareness, younger audiences | 1x/day, up to 3x once posts clear a view floor | Short-form video |
| Facebook | Communities, local businesses | 1-2x/day | Groups, native video |

**For detailed platform strategies** (LinkedIn, X, Instagram, TikTok, Facebook, Telegram): See [reference/platforms.md](reference/platforms.md)

**For hashtag limits and character counts**: See [reference/platform-limits.md](reference/platform-limits.md)

**For X (Twitter) ranking mechanics** - the For You feed signals from xAI's open-sourced algorithm, and the 10 posting rules they imply: See [reference/x-algorithm.md](reference/x-algorithm.md). Use it whenever the task involves posting on X.

**For Chinese platforms** (Xiaohongshu, Douyin, Weibo, Bilibili, WeChat) - how search works, what the engagement numbers mean, the platforms' own creator and ad marketplaces, ad-disclosure rules, and data limits: See [reference/chinese-platforms.md](reference/chinese-platforms.md). Use it whenever the audience, competitors, or creators are in China.

---

## Content Pillars Framework

Build your content around 3-5 pillars that align with your expertise and audience interests.

### Example for a SaaS Founder

| Pillar | % of Content | Topics |
|--------|--------------|--------|
| Industry insights | 30% | Trends, data, predictions |
| Behind-the-scenes | 25% | Building the company, lessons learned |
| Educational | 25% | How-tos, frameworks, tips |
| Personal | 15% | Stories, values, hot takes |
| Promotional | 5% | Product updates, offers |

### Pillar Development Questions

For each pillar, ask:
1. What unique perspective do you have?
2. What questions does your audience ask?
3. What content has performed well before?
4. What can you create consistently?
5. What aligns with business goals?

---

## Hook Formulas

The first line determines whether anyone reads the rest.

### Curiosity Hooks
- "I was wrong about [common belief]."
- "[Outcome] usually comes down to [specific, surprising cause]."
- "[Impressive result] in [surprisingly short time]."

### Story Hooks
- "Last week, [unexpected thing] happened."
- "I almost [big mistake/failure]."
- "3 years ago, I [past state]. Today, [current state]."

### Value Hooks
- "How to [desirable outcome] (without [common pain]):"
- "[Number] [things] that [outcome]:"
- "Stop [common mistake]. Do this instead:"

### Contrarian Hooks
- "Unpopular opinion: [bold statement]"
- "[Common advice] cost us [specific result]."
- "I stopped [common practice] and [positive result]."

**For post templates and more hooks**: See [reference/post-templates.md](reference/post-templates.md)

### No AI Tells

Readers scroll past posts that read as generated, and on LinkedIn they say so in the comments. A hook formula is a starting shape. Fill it with a specific fact, number, or story.

Never write these:
- **Contrast reveals**: "It's not X, it's Y." "Not because X. Because Y." State Y directly, with the reason.
- **Negation lists**: "No X, no Y, no Z." Say what does happen. One plain absence ("No card required") is fine.
- **Trailing pile-ons**: a full claim, then a comma and more restating clauses. End the sentence at the claim.
- **Self-answered questions and colon reveals**: "The result? 3x faster." "The best part: it learns." FAQ questions and a question in the reader's own voice are fine.
- **Stock phrases**: "Say goodbye to," "X, reimagined," "Unlock the power of," "Take it to the next level," "Here's the thing."
- **Em dashes** in posts. Use a period or a line break.

Social-specific tells:
- **Broetry**: one short sentence per line, every line, for the whole post. Write paragraphs and break lines where a person would pause.
- **Engagement bait**: "Agree?" "Thoughts?" "Let that sink in." "Read that again." End on the point, or a real question you want answered.
- **Manufactured vulnerability**: "I'll be honest, I was terrified..." with no real story behind it.
- **Emoji as bullets**: 🚀 ✅ 💡 leading every line.

Keep fragments and lists of three to one per post. For the full blacklist, use the **copywriting** skill's AI-tells reference.

**For build-in-public posts from the commit log** (after a release, a merged PR or a deploy): See [reference/ship-post.md](reference/ship-post.md). It reads the git log and diff, asks the developer what changed for users, and drafts one X post and one subreddit post with hard rules: no number that isn't in the commits or the developer's answer, no claims about user behaviour nobody reported, drafts only.

**For carousels** (Instagram carousels, LinkedIn document posts): See [reference/carousel-frameworks.md](reference/carousel-frameworks.md) - five slide-by-slide narrative architectures (Value-Stack, Problem-Proof, Hack List, Rant Callout, Demo Walkthrough) with framework selection guidance, per-slide copy slots, platform notes, and a production checklist. Pick the framework before writing slides.

---

## Content Repurposing System

Turn one piece of content into many. The best social content isn't created from scratch - it's extracted from longer-form pillar content and adapted to each platform.

### Blog Post → Social Content

| Platform | Format |
|----------|--------|
| LinkedIn | Key insight + link in comments |
| LinkedIn | Carousel of main points |
| Twitter/X | Thread of key takeaways |
| Instagram | Carousel with visuals |
| Instagram | Reel summarizing the post |

### Podcast / Video → Social Content

Extract "content atoms" - self-contained moments from any long-form content that work on their own:

| Atom Type | What to Look For | Best Platform |
|-----------|-----------------|---------------|
| Quotable moment | A bold claim, hot take, or memorable line (15-60 sec) | Twitter/X, LinkedIn, TikTok |
| Story arc | A complete mini-story with setup, conflict, resolution (60-90 sec) | Instagram Reels, TikTok, YouTube Shorts |
| Tactical tip | A specific how-to or framework explained clearly (30-60 sec) | LinkedIn, YouTube Shorts |
| Controversial take | A contrarian opinion that sparks debate | Twitter/X, LinkedIn |
| Data/stat callout | A surprising number or research finding | LinkedIn carousel, Twitter/X |
| Behind-the-scenes | Authentic, unpolished moments | Instagram Stories, TikTok |

**Podcast repurposing workflow:**
1. **Get transcript** - use Whisper, Descript, or your podcast host's transcription
2. **Mark timestamps** - flag the 5-10 best moments while listening or scanning transcript
3. **Extract clips** - pull video/audio clips for each moment (Descript, Opus Clip, or manual)
4. **Write standalone captions** - each clip needs context; don't assume the viewer heard the rest
5. **Add subtitles** - most social video is watched without sound
6. **Schedule across 1-2 weeks** - spread a single episode across multiple posts

**Per episode, aim for:**
- 3-5 short video clips or audiograms (15-60 sec) for Reels/TikTok/Shorts
- 1-2 LinkedIn text posts from key insights
- 1 Twitter/X thread of takeaways
- 1 carousel summarizing the main framework or list
- 1 newsletter section or blog post from the best segment

### Webinar / Live Event → Social Content

| Extract | Format |
|---------|--------|
| Key slides with commentary | LinkedIn carousel |
| Q&A highlights | Twitter/X thread |
| Speaker quotes | Quote graphics for Instagram/LinkedIn |
| Audience reactions/poll results | Engagement posts |
| Full recording → short clips | Reels, TikTok, Shorts |

### Newsletter → Social Content

| Extract | Format |
|---------|--------|
| Main insight | LinkedIn post |
| Curated links with commentary | Twitter/X thread |
| Data or stat | Quote graphic |
| Hot take or opinion | Twitter/X post, LinkedIn |

### Repurposing Workflow

1. **Create pillar content** (blog, video, podcast, webinar, newsletter)
2. **Extract content atoms** (5-10 per piece - quotes, stories, tips, data)
3. **Adapt to each platform** (format, length, and tone)
4. **Write standalone captions** (each post must work without context)
5. **Schedule across the week** (spread distribution, don't dump all at once)
6. **Update and reshare** (evergreen content can repeat every 3-6 months)

---

## Content Calendar Structure

### Weekly Planning Template

| Day | LinkedIn | Twitter/X | Instagram |
|-----|----------|-----------|-----------|
| Mon | Industry insight | Thread | Carousel |
| Tue | Behind-scenes | Engagement | Story |
| Wed | Educational | Tips tweet | Reel |
| Thu | Story post | Thread | Educational |
| Fri | Hot take | Engagement | Story |

### Batching Strategy (2-3 hours weekly)

1. Review content pillar topics
2. Write 5 LinkedIn posts
3. Write 3 Twitter threads + daily tweets
4. Create Instagram carousel + Reel ideas
5. Schedule everything
6. Leave room for real-time engagement

---

## Engagement Strategy

### Daily Engagement Routine (30 min)

1. Respond to all comments on your posts (5 min)
2. Comment on 5-10 posts from target accounts (15 min)
3. Share/repost with added insight (5 min)
4. Send 2-3 DMs to new connections (5 min). For LinkedIn as an outbound channel (limits, sequences, connection and message copy), see the cold-email skill's LinkedIn outreach reference

**For surfacing *which* posts to comment on** (top-10 daily lists, brand/competitor monitoring, intent-signal triage), see [reference/listening.md](reference/listening.md). Includes a scoring rubric and curl recipes for Reddit, Hacker News, and Bluesky.

### Quality Comments

- Add new insight, not just "Great post!"
- Share a related experience
- Ask a thoughtful follow-up question
- Respectfully disagree with nuance

### Building Relationships

- Identify 20-50 accounts in your space
- Consistently engage with their content
- Share their content with credit
- Eventually collaborate (podcasts, co-created content)

---

## Analytics & Optimization

### Metrics That Matter

**Awareness:** Impressions, Reach, Follower growth rate

**Engagement:** Engagement rate, Relevant replies, Shares/reposts, Saves per 1,000 impressions

**Conversion:** Link clicks, Profile visits, DMs received, Leads attributed

### Weekly Review

- Top 3 performing posts (why did they work?)
- Bottom 3 posts (what can you learn?)
- Follower growth trend
- Engagement rate trend
- Reply quality and saves per 1,000 impressions, using the checks below
- Best posting times (from data)

### Check Engagement Quality

Keep the platform's raw metrics and show your review separately. Reply volume can be inflated by spam, automation, self-replies, or coordinated low-relevance exchanges; it is not automatically evidence of buyer interest.

- **Reviewed replies** = raw replies − documented exclusions. Inspect relevance and repeated patterns; record exclusion counts and reasons. Exclude clear spam, your own replies, and evidenced coordinated filler from this quality view. Do not label an account a bot from a generic compliment, account age, or disagreement alone. Mark uncertain replies separately and state the sample size if you inspected only a sample; do not present an estimate as a full count.
- **Reviewed replies per 1,000 impressions** = reviewed replies ÷ impressions × 1,000. If 80 replies include 40 documented exclusions on 10,000 impressions, the reviewed rate is 4 per 1,000; the raw count remains 80. This is your analysis, not the platform's official engagement rate or a verified human count.
- **Saves per 1,000 impressions** = saves ÷ impressions × 1,000. For 25 saves on 10,000 impressions, that is 2.5. Use saves only where the platform exposes them to you; missing access is **unavailable**, not zero. With zero impressions, the rate is undefined.
- Compare the same platform, format, paid/organic status, post age, and measurement window. Impressions include repeat views; these are not rates per unique person. For a group of posts, divide summed counts by summed impressions rather than averaging post rates. Treat saves as a signal of useful content, then check qualified visits or leads before changing the content plan; no universal save-rate target proves sales impact.

### Optimization Actions

**If engagement is low:**
- Test new hooks
- Post at different times
- Try different formats
- Increase engagement with others

**If reach is declining:**
- Avoid external links in post body
- Increase posting frequency
- Engage more in comments
- Test video/visual content

---

## Content Ideas by Situation

### When You're Starting Out
- Document your journey
- Share what you're learning
- Curate and comment on industry content
- Engage heavily with established accounts

### When You're Stuck
- Repurpose old high-performing content
- Ask your audience what they want
- Comment on industry news
- Share a failure or lesson learned

---

## Scheduling Best Practices

### When to Schedule vs. Post Live

**Schedule:** Core content posts, Threads, Carousels, Evergreen content

**Post live:** Real-time commentary, Responses to news/trends, Engagement with others

### Queue Management

- Maintain 1-2 weeks of scheduled content
- Review queue weekly for relevance
- Leave gaps for spontaneous posts
- Adjust timing based on performance data

### Publishing From Your Agent

Everything above produces drafts and a calendar - actually getting posts onto
accounts still needs a scheduling tool. If the user has one with an MCP server
or API, you can execute the plan directly instead of handing them copy-paste
work:

1. **Check what's connected.** Ask the user what they schedule with. Many
   expose drafting and scheduling through an MCP server or an API, so you can
   maintainer; say so if you name it. Check the  for guides.
2. **Create posts as drafts first** - the user approves before anything is
   scheduled. Never auto-publish without an explicit go-ahead.
3. **Schedule per the calendar you built** (spacing and platform rules from
   this skill still apply), then report back the queue with review links.
4. **Close the loop.** If the tool exposes post-level stats, pull them next
   session and feed real engagement data back into the "adjust timing based on
   performance" step instead of guessing.

---

## Reverse Engineering Viral Content

Instead of guessing, analyze what's working for top creators in your niche:

1. **Find creators** - 10-20 accounts with high engagement
2. **Collect data** - 500+ posts for analysis
3. **Analyze patterns** - Hooks, formats, CTAs that work
4. **Codify playbook** - Document repeatable patterns
5. **Layer your voice** - Apply patterns with authenticity
6. **Convert** - Bridge attention to business results

**For the complete framework**: See [reference/reverse-engineering.md](reference/reverse-engineering.md)

---

## Short-Form Video (TikTok, Reels, Shorts)

Short-form video is the highest-reach format on every major platform. These frameworks apply whether you're creating for TikTok, Instagram Reels, or YouTube Shorts.

### Platform Specs

| Platform | Optimal Length | Aspect Ratio | Key Difference |
|----------|---------------|--------------|----------------|
| TikTok | 15-60 sec | 9:16 | Trending sounds, raw/authentic feel |
| Reels | 15-30 sec | 9:16 | Polished content, rewards saves/shares |
| Shorts | 30-60 sec | 9:16 | YouTube SEO applies, searchable titles |

### The 3-Second Rule

You have 3 seconds to stop the scroll. Every video needs three simultaneous hooks:

```
[VISUAL HOOK] + [VERBAL HOOK] + [TEXT OVERLAY]
```

All three should hit in the first second.

### Video Structures

**Problem-Solution (15-30 sec):**
```
[0-3s]  Hook: State the problem
[3-10s] Agitate: Why it matters
[10-25s] Solution: Your method/product/tip
[25-30s] CTA: What to do next
```

**List Format (30-60 sec):**
```
[0-3s]  Hook: "X things that [outcome]"
[3-50s] Items: One every 5-8 seconds
[50-60s] CTA
```

**Tutorial (30-60 sec):**
```
[0-3s]  Hook: Show the end result first
[3-8s]  Overview: "Here's how..."
[8-50s] Steps: Quick, clear instructions
[50-60s] Result + CTA
```

### Caption & Subtitle Best Practices

Captions increase watch time by 25-40%. Most social video is watched without sound.

- **MAX 2 lines** on screen at once
- **3-5 words per line**
- Bold, sans-serif font with black outline
- **Highlight key words** in a different color
- Match timing to speech exactly

Tools: CapCut (free), Descript, Captions.ai, Premiere Pro

### Content Ideas by Type

| Business Type | Video Ideas |
|---------------|-------------|
| SaaS | Feature demos (show outcome first), before/after, "Watch me do X in Y seconds" |
| E-commerce | Unboxing, comparisons, how it's made, customer reviews |
| Services | Process reveals, client transformations, myth-busting |
| Personal brand | Lessons learned, controversial takes, day-in-the-life |

### Common Mistakes

1. **Slow hooks** - don't build up to the point
2. **No text overlay** - many watch without sound
3. **Poor audio** - bad audio kills retention instantly
4. **Too long** - if it can be shorter, make it shorter
5. **No CTA** - tell viewers what to do
6. **Ignoring comments** - engagement in first hour matters

**For video hook formulas, scripting templates, warming up a new account, staged posting cadence, and finding a winning format**: See [reference/short-form-video.md](reference/short-form-video.md)

---

## Task-Specific Questions

1. What platform(s) are you focusing on?
2. What's your current posting frequency?
3. Do you have existing content to repurpose?
4. What content has performed well in the past?
5. How much time can you dedicate weekly?
6. Are you building personal brand, company brand, or both?

---

## Related Skills

- **copywriting**: For longer-form content that feeds social
- **launch**: For coordinating social with launches
- **reverse-engineer-marketing**: For reading a company's content patterns, house style, and formulas across every channel
- **emails**: For nurturing social audience via email
- **marketing-psychology**: For understanding what drives engagement

**If the [designskills](https://github.com/zstvns/design-skills) library is installed**, hand off the visual work:

- **collateral-design**: For designing carousel slides and social graphics from the finished copy

## Safety & Approval Gates

- **Read-first verification:** Run read and audit tools before proposing edits or executing campaigns.
- **Approval-gated writes:** Require explicit operator approval before launching spend, modifying budgets, publishing live pages, sending outbound emails, or changing tracking containers.
- **Evidence over assumptions:** Never fabricate metrics, conversion counts, or zero values when a connected data source is missing or unavailable.
