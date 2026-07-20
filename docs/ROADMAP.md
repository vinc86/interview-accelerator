# become.dev — ROADMAP (single source of priority)

> This file is the ONLY authority on what gets built and in what order.
> The archived backlog PDF stays as EPIC-level detail; where it and this file
> disagree, this file wins.
> Change rule: priorities change here, in a dedicated commit. Nowhere else.

## North star

Launch product: **Interview Accelerator** — interview prep for mid/senior frontend
engineers, built on simulated real work. Tiered early access. **Standalone "by
become.dev" for now**: its own app surface, no Module Engine, no cookies, no track
logic. Study modules exist only after the revenue signal; at that point the
Accelerator merges into the platform.

**Mandatory shared foundations (merge insurance — non-negotiable):** same Supabase
project (today's accounts are tomorrow's platform accounts), same design tokens,
same content schema (types/content.ts) + validator, same repo. Dedicated landing on
a subdomain or /interview: one brand only.

One metric per phase:
- **NOW** → first 10 early-access purchases
- **NEXT** → weekly retention of paying users (do they come back for new scenarios?)
- **LATER** → decided with the data from the first two

---

## NOW — Launch slice (4-6 weeks)

Launch definition of done: *a stranger can pay, reach the four filled sections
(assessment, questions, warroom, labs), play the ladder for free, and receive
receipt and access without me touching anything.*

**Sections at launch and what fills them (the "8-10 reviewed" redistributed):**
| Section | At launch | Notes |
|---------|-----------|-------|
| assessment/ | Calibration ladder (5 rungs) | Free: it is the entry and the onboarding |
| questions/ | 5-6 B+C scenarios, 2 of them free teasers | Tradeoffs + verbal drills with rubrics |
| warroom/ | 2-3 incidents in content mode | Briefing → investigation → post-mortem, no timer |
| labs/ | 1 (A2, the memory leak) — done excellently | High unit cost: one excellent beats three mediocre |
| behavioral/ | Coming soon, with a date on the roadmap | Opens in NEXT: cheap content, ideal for the cadence |
| companies/ | One-page teaser: "prep against YOUR JD, arrives with the simulator" | Never static per-company guides |

Build order (mornings split: content FIRST, code after — content review is the
critical path; Claude Code accelerates the code, not the review):

| # | What | Scope notes |
|---|------|-------------|
| 1 | **Content: 2 scenarios/week starting now** (mix from mvp-scenarios.md, distributed per the table above) | 100% human review. Starts TODAY, parallel to everything |
| 2 | Dedicated Accelerator landing (+ pre-sale re-copy, fix card 04 on become.dev) | "Lock the early-access price". One brand |
| 3 | Tokens + slice components: Button/Card/Tabs/badge/verbal-timer | From globals.css; no three-state locks, open/locked is enough |
| 4 | Auth (shared Supabase) + ?next= | No OAuth, no password reset |
| 5 | Standalone scenario page: briefing → exercise → reveal | Its own app: NO Module Engine, no tab anatomy |
| 5b | Migrate src/data/ to the shared schema: types/content.ts + loader + validate-content.ts | BEFORE content accumulates: one of the 4 merge foundations |
| 5c | Introduce `run` and `capabilitySignal` in the schema + Supabase table | Half a day now, two weeks in six months. Every run (incident, scenario) deposits signal even if nothing surfaces at launch |
| 6 | Judgment + articulation components: SCENARIO choice, fix-choice (diffs), timed verbal with rubric | NO cookies, no hints. Diagnosis family ships as content (briefing + lab repo + post-mortem) |
| 7 | Payments: MoR + single `has_accelerator` entitlement + tiers + withdrawal consent | Receipts come from the MoR. Track-level entitlements return with modules |
| 8 | Legal: Impressum, privacy, terms | Mandatory from day one in DE |
| 9 | Base events: visit → signup → ladder → purchase | Funnel only, no dashboard |
| 10 | Free calibration ladder + 2 teasers | The acquisition surface AND the onboarding (no fork) |
| 11 | "Resume" (scenario list + continue) | A link, not a dashboard |

**→ LAUNCH when the DoD above is true. Not when "only one thing is missing".**

## NEXT — Cadence is the product (month 1-2 post-launch)

- +2 scenarios/week on a public roadmap; every release doubles as a post
- Open behavioral/ (TECHNICAL behavioral: "defend the migration", never "tell me
  your weakness")
- Evaluation-engine grafts (small, high value): confidence calibration as a signal,
  readiness trend alongside the verdict, memory of past debriefs across sessions,
  gap → existing incident routing
- **War Room v2 — Confidence arc** (the retention feature, in this order):
  1. Flag/evidence questions in the schema: 2-3 exact answers per incident
     obtainable ONLY by using the materials (commit hash from the terminal, counts
     from the profile). Closed format, deterministic validation.
  2. Cold case mode: every solved incident unlocks a challenge version (briefing +
     flags only, no guided phases). Same content, different rendering — spaced
     retrieval disguised as a challenge.
  3. Live broken deployments: the buggy build actually deployed and running
     (incidents.become.dev/{slug}) — the user opens it with THEIR DevTools. The
     broken page is public (marketing teaser); diagnosis and post-mortem stay paid.
  4. Visible pressure arc per incident: Guided ✓ · Cold case · Timed (month-2
     runner) · Defense (EPIC-17). Replaying is climbing.
  5. Story bank on the dashboard: the tellingTheStory of completed incidents,
     "You own N debugging stories" + the invitation to map the structure onto their
     own real bugs.
  6. Light series (Memory, Async) once incidents reach 5-6: curation, not
     prerequisites.
- New take-home every 2-3 weeks
- Welcome email + full analytics (rest of EPIC-15)
- EPIC-09: quiz engine hardened (draft persistence, retake)
- **Month 2, first major update: War Room timed runner** (EPIC-16)
- Pricing: tier step at the catalog threshold announced on the roadmap

## LATER — Only after the signal (post first 10 purchases + retention)

- **EPIC-17 Loop Simulator** (premium AI runtime) — when revenue covers per-session
  API costs. Server-side prompts, separate evaluator, per-session budget, gap-coach
  → personal remediation modules
- Study modules: Foundations FREE as acquisition, then Professional/Advanced
- **Merging the Accelerator into the platform** — trigger: the return of modules,
  not before. Same auth/tokens/schema by construction → the merge is a navigation
  change, not a migration. The `has_accelerator` entitlement becomes a track
- Full EPIC-05/06 (onboarding with fork, full dashboard), EPIC-04 Catalog,
  EPIC-10 Field Notes, EPIC-12 in-browser editor
- IP-02 (senior/staff tier) after the Advanced track
- **Growth-OS hypothesis** (re-examine AFTER the first 10 purchases, with data):
  the product as a continuous growth environment rather than interview prep — living
  profile, additional modes (code review, architecture, mentor), knowledge graph,
  light subscription. Three preconditions to reopen it, all of them: (1) the
  one-time sells, (2) there is enough catalog to feed a weekly habit, (3) run data
  shows spontaneous return after the interview. Architecture is already compatible
  (engine + run + profile); reopening is a scope decision, not a refactor

## NOT DOING — decided; do not reopen without new data

- Study modules before the revenue signal (not even "in parallel with subagents":
  the bottleneck is human review, not writing)
- Big-bang release; artificial drip of content that is already finished
- AI simulator as a launch feature
- Cookies gating progression or buying AI sessions
- Raw Stripe; user-generated on-demand take-homes; voice interviewer
- Cookies/gamification in the standalone Accelerator (they return with the study
  platform)
- Separate domain or brand for the Accelerator: it is "by become.dev", the audience
  compounds
- Italian content at launch (bilingual UI acceptable; scenarios EN ONLY — review is
  the bottleneck and the market interviews in English)
- Static per-company guides in companies/: the right form is JD-driven prep, with
  the simulator
- New planning documents: priorities live HERE and nowhere else

## Weekly operating rhythm

- Mornings: first hour content (writing/reviewing scenarios), then build
- 1 technical post/week (personal content backlog), always — it feeds the product,
  the job search and the contracting lane at once
- Friday: 15 minutes — is this file still true? A commit if not

## Document map (authority)

| File | Class | Authority over |
|------|-------|----------------|
| **docs/ROADMAP.md (this)** | ACTIVE | Priorities, order, scope. Wins over everything |
| CLAUDE.md | ACTIVE | Product rules and conventions for Claude Code |
| docs/specs/mvp-scenarios.md | ACTIVE | Accelerator content spec |
| docs/specs/content-quality-bar.md | ACTIVE | Shared quality standard for authoring |
| app/globals.css · types/content.ts · validate-content.ts | ACTIVE | Tokens, schema, gate |
| prompts/ · .claude/agents/ | ACTIVE | Authoring toolchain, future runtime |
| docs/archive/platform-plan.md | ARCHIVE | The "why" of the Phase 3 platform (cookie economy, Option B, modules). Does not govern the standalone |
| docs/archive/epic-backlog-v1.5.pdf | ARCHIVE | Historical EPIC detail. Same |