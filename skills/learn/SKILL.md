---
name: learn
description: "Capture reusable corrections and guardrails into Synter MCP workspace SOPs via load_skill, add_skill, and publish_skill after explicit user approval. Use when the user invokes /learn or asks to remember a workflow correction."
---

# Learn Skill (`/learn`)

Persist reusable behavioral guardrails, workflow corrections, and verified fixes into Synter MCP workspace SOPs so future agent runs avoid repeating mistakes.

## Workflow

1. **Analyze the Correction or Fix**
   - Review recent user corrections, overrides, failures, or successful workarounds to isolate the generalized root cause rather than a one-off symptom.
   - Strip all PII, email addresses, customer names, account IDs, tokens, and credentials. Use generic placeholders (for example `123456789` or `user@example.com`) if an example is needed.
   - Confirm the lesson is genuinely reusable. If no new durable guardrail or workflow improvement is needed, explain why and exit without proposing changes.

2. **Inspect Existing Synter Skills (`load_skill`)**
   - Call `load_skill()` with no `skill_slug` to list existing workspace SOPs (`source: "workspace"`) and public Synter playbooks (`source: "builtin"`).
   - Built-in Synter playbooks (`source: "builtin"`) are platform-owned read-only defaults; workspace SOPs (`source: "workspace"`) persist team-specific rules via `publish_skill` and override Synter defaults when relevant.
   - Prefer updating an existing workspace SOP (`load_skill(skill_slug="...")` first) before creating a new kebab-case slug.

3. **Dry-Run Agent-Shield Scan (`add_skill`) & Propose Before Saving**
   - Never mutate live workspace skills silently.
   - Draft the complete `SKILL.md` document with valid YAML frontmatter (`name: <slug>`, `description: "..."`, `visibility: private`).
   - Run `add_skill(skill_slug="<slug>", content="...")` first to verify `agent_shield.verdict == "CLEAN"` without saving.
   - Present the classification (update vs. new SOP), rationale, and exact proposed changes to the user for explicit approval.

4. **Publish & Read Back (`publish_skill` -> `load_skill`)**
   - Only after explicit user approval, call `publish_skill(skill_slug="<slug>", content="...")`.
   - Immediately call `load_skill(skill_slug="<slug>")` to verify the updated skill is saved and readable.

## Safety Guardrails

- **Proposal-first write gate:** Never call `publish_skill` without explicit user approval of the proposed content.
- **Zero secrets or PII:** Never store API keys, cookies, raw client lists, or live customer identifiers inside any skill.
- **Agent-Shield required:** Resolve any `add_skill` findings before calling `publish_skill`.
