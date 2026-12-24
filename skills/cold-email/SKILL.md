---
name: cold-email
description: "When the user wants to write or run B2B cold outbound, or asks whether an opener, reason to reach out, or email works or why nobody replies: cold emails, follow-ups, sending domains, deliverability, LinkedIn, cadences. Send from secondary domains, verify lists first, turn off open tracking, stop every channel when a prospect replies. No AI tells like 'it's not X, it's Y'. For the list, see prospecting. For lifecycle email, see emails. For call scripts, see sales-enablement."
---

# Cold Email

Draft, audit, and sequence direct B2B outbound emails grounded in Synter brand context, live CRM deals, signal discovery, and Prospector inbox/sequence tools.

## Synter MCP Tools Used

### Read & Audit Tools

- `get_brand_guidelines`
- `get_crm_companies`
- `get_crm_deals`
- `synter_signal_trait_search`
- `list_audiences`

### Execution & Staging Tools (Full Synter MCP)

- `prospector_get_campaigns`
- `prospector_get_inbox_health`
- `prospector_get_step_performance`
- `prospector_create_campaign`
- `prospector_update_campaign_sequence`
- `prospector_verify_leads`
- `prospector_send_outreach_email`
- `enrich_contacts`

> Note: Execute read and audit tools freely ($0 read cost). Staging or write calls require explicit approval on full Synter MCP (`https://mcp.synterai.com`) and are omitted from read-only directory listings.

## Synter MCP Execution Workflow

1. Load sender positioning, value props, and banned phrases from `get_brand_guidelines`.
2. Ground messaging angles in won/active deal patterns from `get_crm_companies`, `get_crm_deals`, and `list_audiences`.
3. Identify relevant trigger traits via `synter_signal_trait_search` to anchor crisp, signal-backed openers.

### Staged Execution Steps (Full Synter MCP)

- When moving from audit to execution, stage mutations using the full-MCP tools listed above, verify brand context with `get_brand_guidelines`, and run `run_launch_preflight` before activating any live spend or outbound change.
- Keep all customer-facing outputs grounded in live workspace tool outputs rather than assumed metrics.

## Before Writing

**Check for product marketing context first:**
Check workspace brand context first via `get_brand_guidelines` and workspace brand skills (`brand-voice`, `positioning-angles`, `audience-icp`) before asking questions. Use that context and only ask for information not already covered or specific to this task.

Understand the situation (ask if not provided):

1. **Who are you writing to?** - Role, company, why them specifically
2. **What do you want?** - The outcome (meeting, reply, intro, demo)
3. **What's the value?** - The specific problem you solve for people like them
4. **What's your proof?** - A result, case study, or credibility signal
5. **Any research signals?** - Funding, hiring, LinkedIn posts, company news, tech stack changes

Work with whatever the user gives you. If they have a strong signal and a clear value prop, that's enough to write. Don't block on missing inputs - use what you have and note what would make it stronger.

---

## Writing Principles

### Write like a peer, not a vendor

The email should read like it came from someone who understands their world and isn't trying to sell them something. Use contractions. Read it aloud. If it sounds like marketing copy, rewrite it.

### Every sentence must earn its place

Cold email is ruthlessly short. If a sentence doesn't move the reader toward replying, cut it. The best cold emails feel like they could have been shorter, not longer.

**Email 1 target: 35 to 50 words, hard cap 75.** In Smartlead's 2026 benchmark, first emails under 50 words had the highest reply rate.

### Write for the AI summary first

Apple Mail summaries, Gmail's mobile summary cards, Outlook Copilot, and inbox assistants such as Fyxer now summarize, sort, or auto-archive pitches before a human reads them. The subject line plus the first 20 words are often all that gets seen, so they must read like a short note from a colleague: a real observation or a plain question about their work. If those 20 words summarize as "vendor pitching a product," a human may never see the rest.

### Personalization must connect to the problem

If you remove the personalized opening and the email still makes sense, the personalization isn't working. The observation should naturally lead into why you're reaching out.

**The three-word verbatim rule.** Line 1 quotes at least 3 words verbatim from a real public signal (a job post, podcast, post, something on their site, their tech stack) and you keep the source URL in your notes. If removing Line 1 leaves the email working, the personalization is decorative; rewrite it.

**No signal, no compliment.** When research finds nothing real, don't invent flattery ("love what you're building"). Open with a direct, problem-first question instead, such as "How are you handling invoice matching now that volume doubled?"

See [personalization.md](reference/personalization.md) for the 4-level system, research signals, and examples of the verbatim rule.

### Lead with their world, not yours

The reader should see their own situation reflected back. "You/your" should dominate over "I/we." Don't open with who you are or what your company does.

### One ask, low friction

One CTA per email. Make it easy to say yes with a one-line reply. Which ask to use is a choice to test, not a matter of taste; see "Which ask goes where" below.

---

## Sender Setup: Gmail Third-Party Send As

**Checked December 6, 2026:** [Google is ending third-party "Send as" in January 2027](https://support.google.com/mail/answer/17101213). Inventory senders that use a personal Gmail account to send as a non-Google address. Google-hosted Gmail-to-Gmail identities and Workspace Send as remain supported; a custom-domain address hosted outside Google is a different case.

Move affected sending to the provider's native interface or a mail client/outbound tool connected directly to that provider's supported SMTP/API, using its approved OAuth or SMTP credentials. A Google-hosted Workspace mailbox/alias is another option if the domain is intentionally migrated. Configuring external SMTP inside personal Gmail's retiring Send as feature is not a durable fix.

Before resuming outreach, test From, Reply-To, replies, and SPF/DKIM/DMARC alignment through the new path. Preserve suppression lists, unsubscribe handling, reply stops, and the approved sending limits; reconnecting a mailbox is not permission to increase volume. Inspect bounce codes and provider logs after migration rather than treating every 550 as the same cause.

---

## Voice & Tone

**The target voice:** A smart colleague who noticed something relevant and is sharing it. Conversational but not sloppy. Confident but not pushy.

**Calibrate to the audience:**

- C-suite: ultra-brief, peer-level, understated
- Mid-level: more specific value, slightly more detail
- Technical: precise, no fluff, respect their intelligence

**What it should NOT sound like:**

- A template with fields swapped in
- A pitch deck compressed into paragraph form
- A LinkedIn DM from someone you've never met
- An AI-generated email (avoid the telltale patterns: "I hope this email finds you well," "I came across your profile," "leverage," "synergy," "best-in-class")

---

## Structure

There's no single right structure. Choose a framework that fits the situation, or write freeform if the email flows naturally without one.

**Common shapes that work:**

- **Observation → Problem → Proof → Ask** - You noticed X, which usually means Y challenge. We helped Z with that. Interested?
- **Question → Value → Ask** - Struggling with X? We do Y. Company Z saw [result]. Worth a look?
- **Trigger → Insight → Ask** - Congrats on X. That usually creates Y challenge. We've helped similar companies with that. Curious?
- **Story → Bridge → Ask** - [Similar company] had [problem]. They [solved it this way]. Relevant to you?

For the full catalog of frameworks with examples, see [frameworks.md](reference/frameworks.md).

### Which ask goes where

| Ask | Looks like | Use it when |
|-----|------------|-------------|
| **Interest CTA** | "Worth a look?" | The default. Low friction, but interest replies often go nowhere |
| **Soft done-for-you offer** | "Want me to send over a sample for your site?" | You can deliver a small piece of the work without a call |
| **Call ask** | One true proof point, then "Open to 15 minutes Tuesday at 10 or Thursday at 2?" | You have proof from a similar customer. If no step asks for a call, don't expect calls |
| **Numbered menu** | "Reply 1, 2, or 3" | Short emails and breakups. A one-character reply is the lowest effort there is |

**Test, don't choose.** Put a proof-plus-call variant and a numbered-menu variant in every first wave next to the default. In three projects with about 3,700 sends and no calls booked, no live step-1 email had asked for a call. The slots and how to run them are in [experiment-design.md](reference/experiment-design.md).

**Numbered menu template:**

> [One line on the problem or the offer.] Easiest to just reply with a number:
>
> 1. Yes, send me two times for a quick call
> 2. Send the sample, I'll look
> 3. Not for us right now

**No-brainer asks for Email 1.** The easiest yes is a small, concrete piece of work done for them, sized so they can accept it in one line:

- "Want me to run 100 rows of your list and send back which ones are safe to email?"
- "Happy to record a 3-minute teardown of your pricing page. Want it?"
- "If you share roughly how many tickets are in the backlog, I can send an estimate of the clear-out time."
- "I put together a benchmark sheet for teams your size. Want a copy?"

Only offer work you can actually deliver within a day or two. See [outbound-plays.md](reference/outbound-plays.md) for the value-first plays behind these.

**A free self-serve offer may not be enough on its own.** Free credits drew 0 takers from 1,102 contacted, including both people who replied positively; a free audit drew 0 replies from 32. Small samples, not proof, but test a done-for-you sample and a call ask next to any free offer.

---

## Subject Lines

Short, plain, internal-looking. The subject line's only job is to get the email opened, and with AI summaries it is also half of what gets summarized.

- About 3 to 7 words, lowercase, no punctuation tricks. Cryptic 1 to 2 word subjects did worst in Sales.co's 2026 data
- Should look like it came from a colleague ("reply rates," "hiring ops for q2," "invoice backlog at acme")
- **Test name personalization, don't ban it.** In each campaign, A/B a casual lowercase subject with `{{companyName}}` or `{{firstName}}` plus the topic against a pure internal-topic subject
- Hard bans: fake "Re:" or "Fwd:", "Quick question", emojis, exclamation marks, Title Case pitch copy, product pitches, urgency

See [subject-lines.md](reference/subject-lines.md) for the full data.

---

## Follow-Up Sequences

Each follow-up should add something new: a different angle, fresh proof, a useful resource. "Just checking in" gives the reader no reason to respond.

- **2 to 3 total emails by default.** In Sales.co's 2026 data, Steps 1 and 2 drew about 94% of human replies; Steps 4 and 5 added about 2% combined while adding deliverability risk
- Step 1 (day 1): signal, problem, one proof point, micro ask. Step 2 (around day 4, same thread): a new angle or proof in 25 to 45 words. Optional Step 3 (around day 9 to 10): a different angle or a one-sentence breakup
- Each email should stand alone (they may not have read the previous ones)
- The breakup email is your last touch. Honor it. A 1/2/3 numbered breakup makes replying almost effortless
- Step 2 carries a real share of replies, so don't judge a campaign before it has gone out

See [follow-up-sequences.md](reference/follow-up-sequences.md) for cadence, angle rotation, and breakup email templates.

---

## Writing for a List

Most outbound is loaded into a sending tool as one sequence per segment, with merge fields. Write each segment's sequence for that segment. One sequence copied across segments with a noun changed is the "template with fields swapped in" this skill exists to prevent, at a larger scale.

**Decide three things for each segment before writing:**

- **The problem they would name.** A CFO feels the audit exposure; a payroll manager feels the Friday corrections. Open on theirs, in their words
- **The proof closest to them.** Same industry, size, or role first. With only a few proof points, give each segment a different one to lead with
- **The ask, sized to the reader.** An executive gets a one-line question. An operator can be offered something more concrete, such as a short walkthrough, in a later step. The first touch stays low-friction for everyone

**The swap test:** read one segment's email under another segment's name. If it still fits, you wrote one email. Rewrite until each would be wrong for the other.

**What can stay the same:** the product facts, the sender, the offer, the opt-out line and address. What can't: the opening problem, the angle, and how the ask is put.

Follow-ups hold to the same standard inside each sequence: every step brings something the last one didn't, and no proof point appears twice. If you have fewer proof points than steps, see [follow-up-sequences.md](reference/follow-up-sequences.md#when-you-have-more-steps-than-proof).

If the facts give you no distinct problem or proof for a segment, say so in your notes. Don't manufacture a difference.

---

## Before You Send

Copy only matters if it reaches the inbox. Before the first send:
- Send from **secondary domains**, never your primary one, with SPF, DKIM, and DMARC set up and mailboxes warmed for 3-4 weeks.
- **Verify every list** right before upload and keep bounces under 2%.
- **Turn off open and click tracking.** Measure replies.
- **Lint for spam words.** Search every step for literal triggers: "free," "guaranteed," "100%," "risk-free," "act now," "limited time," "click here." Swap in plain words ("on the house," "happy to run 100 rows for you") and write numbers casually ("100k," not "100,000").
- **Spintax every email.** Vary the greeting, phrasing, CTA wording, and sign-off on every step, and the subject line on high-volume sends.
- **Send yourself a test** of every step and variant. Confirm each spintax bracket closes and every `{{firstName}}` and `{{companyName}}` renders or falls back cleanly (no "Hi ," and no raw braces).
- Include a plain-text **opt-out line and your postal address** in every email. Take the address from the brand's own published privacy policy or terms, never a personal or home address.
- **Keep sister brands apart.** When brands share a workspace or a founder, one brand's copy never mentions the other (subjects, variables, signatures included), and each brand signs as its own owner, not as whoever runs the outreach.
- **Check the EU and UK rules first.** Germany and Italy require the recipient's prior consent for a cold email, B2B included; the UK allows B2B email under legitimate interest but not to sole traders or partnerships without consent. The country-by-country rules and the exclusion checklist are in the prospecting skill's compliance reference.

Domain and mailbox math, the Google, Yahoo, and Microsoft rules, the spam-word swap table, spintax hygiene, monitoring, and stop-loss thresholds are in [deliverability.md](reference/deliverability.md). Running campaigns day to day (inbox admission, daily caps, capacity against lead counts, leads that never send, refills, and the daily plumbing check) is in [sending-ops.md](reference/sending-ops.md).

---

## Beyond Email

Most outbound that works in 2026 runs on more than one channel:
- **LinkedIn**: profile, limits, the engage-then-connect sequence, message copy, and the automation decision. See [linkedin-outreach.md](reference/linkedin-outreach.md).
- **Cadence**: how email, LinkedIn, calls, video, and ads fit together by tier, and the rule that a reply on any channel stops all of them. See [multichannel-cadence.md](reference/multichannel-cadence.md). Call scripts are in the sales-enablement skill.
- **Plays**: value-first teardowns for services, product-led outbound for self-serve SaaS, problem-led outbound with a free sample, and founder-led outreach. See [outbound-plays.md](reference/outbound-plays.md).

## When They Reply

Classify every reply (positive, information request, objection, not now, referral, out of office, unsubscribe), answer positive replies within minutes, and book with two proposed times plus a link. Take the times only from the sender's actual calendar or stated availability, and the link only from their real booking page. Without either, never invent times or URLs: use placeholders such as `[two available times]` and `[booking link]`, or ask the sender before sending. A **positive** is a reply that is interested, asks about price or details, accepts an offer, or asks for a call; nothing else counts. What an agent can handle alone and what needs a human is in [reply-handling.md](reference/reply-handling.md).

---

## Run It as Experiments

Structure outbound so results can be compared:
- **One campaign per source or signal.** Split a list that mixes signals.
- **Four standard step-1 slots** that mean the same thing in every campaign: V1 problem plus default offer (control), V2 signal opener plus a soft done-for-you offer, V3 one true proof point plus a short call ask, V4 two lines plus a numbered menu. Results then pool across campaigns and brands.
- **Think in permutations: Source x ICP x Message Angle x Offer x CTA.** The campaign fixes Source and ICP; the four slots vary angle, offer, and CTA in a set pattern. Log every combination you run in the ledger, and rotate untested combinations into the next sprint rather than rewriting copy at random.
- **Turn off the sending tool's auto-optimize** on step 1; the sample is far too small.
- **One shared ledger**, one row per campaign per variant, with metrics defined up front.
- **Booked calls are the goal, positives the leading indicator.** Never raw reply rate: most replies are "no," and an opt-out line that asks for a reply invites them.

Naming, the ledger columns, metric definitions, and a new-project checklist are in [experiment-design.md](reference/experiment-design.md).

## Reading Results

- **Work out expected positives first.** At 0.4 positives per 100 contacted, an 80-lead campaign expects 0.3. One campaign can't compare variants; it can only screen a source.
- **Don't read before step 2 has sent**, and report counts next to every rate.
- **Default rules:** keep a source at 2+ positives or 1 call per ~80 leads, extend at 1, kill at 0 after step 2; promote a slot at 3+ positives and 2 more than every other slot, pooled.
- **Write "inconclusive"** and move on rather than change copy on fewer than about 3 positives.
- **Check placement and cost, not just winners.** Total reply rate including out-of-office under 0.5% warns of spam placement; about 2% or more suggests the primary inbox. Track prospects contacted per positive reply (PCPL) and aim for under 500 on cold segments. Google Workspace recipients replied about 4 times as often as Microsoft 365 ones in Sales.co's 2026 data, so split lists by provider where you can. Positives and booked calls still decide winners. See [benchmarks.md](reference/benchmarks.md#diagnostics-placement-cost-and-provider).

Sample-size math, the decision table with its caveats, readout cadence, and a weekly readout template are in [readout-and-sample-size.md](reference/readout-and-sample-size.md).

---

## Quality Check

Before presenting, gut-check:

- Does it sound like a human wrote it? (Read it aloud, and check for the AI tells below)
- Would YOU reply to this if you received it?
- Does every sentence serve the reader, not the sender?
- Is the personalization connected to the problem?
- Is there one clear, low-friction ask?
- Is Email 1 35 to 50 words (never over 75), and do the subject plus first 20 words read like a note from a colleague?
- Does Line 1 quote at least 3 words verbatim from a real signal, with the source URL kept? If there's no signal, does it open with a problem-first question instead of a compliment?
- Does it pass the spam-word lint, with numbers written casually?
- Is spintax on every step, and did a test send confirm every bracket closes and every variable renders or falls back?
- Is the sequence 2 to 3 steps, and is the subject variant (name vs topic) logged as a test?
- Is the campaign's Source x ICP x Angle x Offer x CTA combination logged in the ledger?

---

## What to Avoid

- Opening with "I hope this email finds you well" or "My name is X and I work at Y"
- Jargon: "synergy," "leverage," "circle back," "best-in-class," "leading provider"
- Feature dumps. One proof point beats ten features
- AI tells, which prospects spot in the first line and delete:
  - Contrast reveals ("It's not about X, it's about Y") and "no X, no Y, no Z" lists
  - A claim followed by a comma and more restating clauses
  - Self-answered questions ("The result? 40% more meetings.") and colon reveals. A real question you want them to answer is fine
  - Stock phrases: "Here's the thing," "I'll be honest," "Quick question" as an opener, "Say goodbye to," "Unlock," "Take it to the next level"
  - Em dashes
  - For the full blacklist, use the **copywriting** skill's AI-tells reference
- HTML, images, or multiple links
- Fake "Re:" or "Fwd:" subject lines
- Invented compliments when you have no real signal ("love what you're building")
- Identical templates with only {{FirstName}} swapped
- Asking for a 30-minute call in the first touch. A short call ask with two proposed times and a real proof point is a variant to test, not something to avoid
- "Just checking in" follow-ups

---

## Data & Benchmarks

The references contain performance data if you need to make informed choices:

- [benchmarks.md](reference/benchmarks.md) - Reply rates, placement and cost diagnostics (total reply rate, PCPL, Google vs Microsoft), conversion funnels, expert methods, common mistakes
- [deliverability.md](reference/deliverability.md) - Sending domains, mailboxes, mailbox-provider rules, warmup, spam-word lint, spintax hygiene, monitoring, stop-loss rules
- [sending-ops.md](reference/sending-ops.md) - Inbox admission, daily caps, capacity math, stuck leads, refills, brand separation, daily plumbing check
- [experiment-design.md](reference/experiment-design.md) - One campaign per source, standard variant slots, permutations, naming, ledger, metric definitions, new-project checklist
- [readout-and-sample-size.md](reference/readout-and-sample-size.md) - Expected positives, detectable lift, keep/extend/kill rules, readout cadence, weekly readout
- [linkedin-outreach.md](reference/linkedin-outreach.md) - LinkedIn profile, limits, sequence, copy, automation risk
- [multichannel-cadence.md](reference/multichannel-cadence.md) - Cadences by tier, cross-channel rules, calls, video, direct mail, ads
- [outbound-plays.md](reference/outbound-plays.md) - Value-first teardown, product-led, problem-led, and founder-led plays
- [reply-handling.md](reference/reply-handling.md) - Reply types, positive-reply definition, speed, booking, early objections, agent permissions
- [personalization.md](reference/personalization.md) - 4-level personalization system, three-word verbatim rule, research signals
- [subject-lines.md](reference/subject-lines.md) - Subject line data, name vs topic A/B test, hard bans
- [follow-up-sequences.md](reference/follow-up-sequences.md) - 2 to 3 step cadence, angles, breakup emails
- [frameworks.md](reference/frameworks.md) - All copywriting frameworks with examples

Use this data to inform your writing - not as a checklist to satisfy.

---

## Related Skills

- **prospecting**: For building and qualifying the prospect list, signals, enrichment, verification, and account research - the natural upstream step before cold-email
- **copywriting**: For landing pages and web copy
- **emails**: For lifecycle/nurture email sequences (not cold outreach)
- **social**: For LinkedIn and social posts
- **product-marketing**: For establishing foundational positioning
- **revops**: For lead scoring, routing, pipeline management, and the outbound stage model
- **sales-enablement**: For cold call scripts, voicemails, and deal-stage objections
- **marketing-loops**: For running outbound on a schedule (signal sweeps, reply triage, domain health, sequence reviews)

## Safety & Approval Gates

- **Read-first verification:** Run read and audit tools before proposing edits or executing campaigns.
- **Approval-gated writes:** Require explicit operator approval before launching spend, modifying budgets, publishing live pages, sending outbound emails, or changing tracking containers.
- **Evidence over assumptions:** Never fabricate metrics, conversion counts, or zero values when a connected data source is missing or unavailable.
