# CLAUDE.md — become.dev · Interview Accelerator

Solo developer (Vinz). The launch product is the **Interview Accelerator**: senior
frontend interview prep built on simulated real-work scenarios. Read this file fully
before writing any code.

**CURRENT PHASE: Phase 1 — Accelerator STANDALONE slice** (docs/ROADMAP.md).
Own app surface: NO Module Engine, NO cookies, NO track logic, single entitlement
boolean `has_accelerator`. Shared mandatory foundations: same Supabase project, same
design tokens, same content schema + validator, same repo. Study modules, Catalog,
full onboarding/dashboard, the timed War Room runner and the live simulator are all
DEFERRED. Do not build deferred scope ambiently, even when "easy while we're here".

## Positioning and product identity (governs ALL user-facing copy and IA)

**The promise: practice the job, not the quiz.** Simulated real-work scenarios for
frontend engineers preparing for mid/senior interviews. Concrete beats abstract in
every headline: a real incident hook ("A dashboard leaks 2 GB before the tab dies.
Find out why.") always beats a skills framework.

**Flagship surfaces — lead every narrative (landing hero, nav order, pricing
bullets): 1. War Room** (production incidents: briefing → investigation →
post-mortem) and **2. Deep-Dive Labs** (hands-on debugging in realistic codebases,
your own tools). These ARE the product identity.

**Supporting flow — present as steps, never as headline:**
- **Calibration Ladder** (free): the entry step inside the product. "Find your
  starting point" — it is the onboarding, not the pitch.
- **Scenario Bank / Questions**: drills organized by technology and seniority.
  Framed as preparation between simulations.
- Behavioral: coming soon (technical behavioral). Companies: teaser only
  (JD-driven prep, arrives with the simulator).

**Content families are named, never lettered.** The three authoring families are
`diagnosis`, `judgment`, `articulation` — descriptive slugs used in the schema and
in internal docs. Letter labels (A/B/C) are banned everywhere, including internal
docs: they read as jargon and have already leaked into marketing once. Families are
a coverage and quality tool for authoring; they NEVER appear as user-facing
navigation or as a "framework" section. If a page needs to explain value, it shows
a concrete scenario, not a taxonomy.

## Architecture thesis — evaluation engine, runs, profile, modes

The durable asset is not the content library: it is the **evaluation engine** — the
thing that observes HOW the user reasons and returns honest, anchored signal
(why-chains, pushback, distractor refutation, ladder that measures instead of asking).
Everything else is a skin over it.

**One primitive: the `run`.** A realistic situation → tracked decisions (hypothesis,
evidence gathered, choice made, defense under pushback) → structured signal emitted.
A War Room incident is a run. A tradeoff scenario is a short run. A mock interview is
a sequence of conversational runs. Future modes (code review, architecture) are new
CONTENT over the same primitive, never new engines. If a proposed feature requires a
second engine, it is out of scope until proven otherwise.

**Runs deposit into a profile.** Each run updates capability signals (diagnosis,
judgment, articulation, calibration, depth per area) — signals, never a score. The
compounding value lives here: by run ten the system knows patterns the user does not
("hypotheses are sound, but you fold at the first pushback"). At launch the profile
may surface almost nothing; it must still be written to from day one, because
retrofitting signal history later costs weeks.

**Interview is the wedge, not the ceiling.** Users enter because they have an
interview in two weeks (the only moment this is an impulse purchase); the growth
promise ("you always know where you stand and what's missing") is EARNED after they
see the engine work, never declared on the landing page. Revenue follows the same
order: one-time entry now, optional light subscription for a living profile later —
and only when the catalog can feed a weekly habit.

## Documents — two classes, different authority

**ACTIVE — govern the standalone build (never contradict):**
- `docs/ROADMAP.md` — THE authority: current phase, build order, scope, NOT-DOING.
- `app/globals.css` — design tokens, the only source of colors/radii/type.
- `types/content.ts` + `scripts/validate-content.ts` — shared content schema + gate.
- `docs/specs/mvp-scenarios.md` — Accelerator content spec.
- `docs/specs/content-quality-bar.md` — shared quality standard for all authoring.
- `prompts/` — authoring toolchain (versioned; server-side only at runtime).

**ARCHIVE — Phase 3 platform design (modules, cookie economy, Option B freemium,
module engine). Historical rationale. Consult ONLY when explicitly asked to work on
deferred scope. Where these conflict with ROADMAP.md or this file, they ALWAYS
lose — never implement from them ambiently:**
- `docs/archive/epic-backlog-v1.5.pdf`
- `docs/archive/platform-plan.md`

## Non-negotiable product rules

### Monetization (decided, do not redesign)
- One product: **Accelerator early access**, one-time, tiered — the price rises as
  the catalog grows, each buyer keeps their entry tier.
- Free surface: Calibration Ladder + 2 teaser scenarios. Everything else gated by
  `has_accelerator`, checked **server-side in the content loader**. Client state is
  presentation only; never gate by hiding UI alone. Paid content (solutions,
  post-mortems, full materials) must never reach the client bundle before
  entitlement + the relevant reveal step.
- Payments via Merchant of Record (Paddle/Lemon Squeezy). Never raw Stripe.
- EU consumer law applies: withdrawal-right consent at checkout, Impressum, privacy,
  terms from day one.

### Gamification boundary (decided)
- **Stars, per incident, derived ONLY from first-try accuracy**: ★★★ diagnosis AND
  fix first try · ★★ one of the two · ★ completed. No points, no leaderboards, no
  global star counters, stars never gate anything.
- **Outcomes are gamified, exploratory acts never are**: hypothesis, flags, terminal
  use earn nothing and are analyzed only in the debrief.
- Senior benchmarking: first-try accuracy + silent `durationSeconds`. NO visible
  time comparison in the untimed War Room ("no timer" is surface identity); time
  benchmarks belong to the future timed runner. Author benchmarks live in the
  content schema, replaced by community data when N is meaningful.
- Cookie economy is Phase 3 (modules) — nothing of it in the standalone.

### War Room format (canonical flow — content mode, no timer)
briefing → **hypothesis** (choice, no points) → **hunt** (silent line flags, max
flags defined per-incident in schema; suspicion tint is amber-brand, never red/green
before reveal) → diagnose (MCQ) → fix-choice (3 plausible diffs) → solution →
**personalized post-mortem** ("Your run": hypothesis + flags + choices; refutation
of YOUR fix expanded first; pattern + whatYouCouldHaveNoticed always expanded) →
**transfer check** (one closed question, different context, same pattern).
- Clues live in materials, never underlined by the system: git blame renders
  NEUTRAL (hash grouping, non-semantic colors); recency correlation is the
  learner's job and is discussed in the debrief, not highlighted in the UI.
- Tags describe the domain, never the mechanism (validator blocklist + spirit).
- NO hint UI exists in this surface. Tool affordances (terminal usage line) are
  not hints.
- Post-mortem renders for every outcome. Debrief feedback teaches mechanism, never
  grades style ("Sharp eye" praise-speak is banned; a red-herring flag gets the
  reason it looked suspicious and the evidence that clears it).
- No culprit markers (`isCulprit`, buggy lines, correct indices) may reach the
  client before the step that reveals them.
- **The phases are a NAMED protocol, identical in every incident** (working name
  "The Incident Protocol": read the symptom → commit to a hypothesis → gather
  evidence → name the cause → choose the fix → prove it). The UI names the
  protocol and the current step; content never reorders or skips phases. The
  protocol is the product's confidence mechanism: after N incidents the user
  never faces the "where do I start" void.
- **Interviewer voice in phase prompts.** Phase copy is phrased the way an
  interviewer would ask it in a shared-debugging round ("So what do you think is
  actually happening here?" not "Select the root cause"). Closed format stays;
  only the voice changes. Convention lives in the incident-writer agent.
- **Error normalization.** Post-mortem copy explicitly frames a wrong initial
  hypothesis corrected by evidence as a SENIOR signal ("this is what interviewers
  want to see"). Never shame the wrong path; show the recovery.
- Pressure arc (NEXT): guided → cold case → timed → defense. The War Room shows
  the arc per incident; replaying is climbing, not repeating.
- **Growth language in every debrief**: reference the user's own history where it
  exists ("third run on memory: first time first-try"). Progress is stated from
  measured data, never as encouragement.

### Evaluation signals (apply to debriefs, post-mortems, and the interviewer prompt)
- **Confidence calibration is a first-class signal**, alongside depth / ambiguity /
  communication / judgment. Knowing little and saying so scores well; asserting
  confidently while wrong scores badly; hedging while correct also scores badly.
  Well-calibrated engineers are the senior signal.
- **Verdict AND trajectory.** The honest hire/no-hire stays (a flattering debrief is
  a defective product), but it is presented next to readiness trend across sessions
  (today vs previous vs best). Never replace the verdict with the trend.
- **Memory across sessions.** The interviewer reads prior debriefs in
  `docs/debriefs/` before a session and revisits old gaps by name ("eight weeks ago
  you stalled on Fiber — explain it again"). Cheap to implement, high perceived
  value: it is the engine remembering the person.
- **Gap → run routing.** When a debrief gap maps to an existing incident or scenario,
  the remediation links straight into that run instead of prescribing reading.

## Design system (tokens in app/globals.css — never hardcode values)

- **Orange budget: max ONE solid primary action per view.** `#ff4400` full tone
  reserved for NON-TEXT accents via `--primary-accent`. Interactive fills use
  `--primary` with `--on-primary` text; never white text on `#ff4400` in light mode.
- Semantic colors never mix with brand: correct = green, diffs = red/green, War
  Room identity = red-tinted badge. Suspicion/selection pre-reveal uses the
  `--flag-suspect-*` tokens (amber-brand), never green/red before the reveal.
  Debrief outcomes: hit = success, near miss = amber (partial insight, not an
  error), red herring = neutral (not a fault).
- Warm stone neutrals; dark mode default. Dark is deliberately NOT near-black:
  background and body text are softened (about 13:1, not 19:1) to stay readable in
  long sessions. War Room readability: reading columns ~620px, compact CTAs (never
  full-width bars), progressive disclosure in briefings.
- Typography: Poppins headings (500 only), DM Sans body, JetBrains Mono code.
- WCAG 2.2 hard requirement: visible focus, keyboard paths for everything including
  line flagging, `prefers-reduced-motion`, state conveyed by text as well as color.

## Content architecture (the universal interface)

- ALL content lives under `content/` as validated JSON conforming to
  `types/content.ts`; components never hardcode content and never read files
  directly — everything goes through `lib/content.ts`, which enforces entitlement
  server-side and strips unrevealed fields per phase.
- `scripts/validate-content.ts` is the deterministic gate: schema, code compilation,
  PREDICT execution, incident structural checks (didactic post-mortem sections,
  fixChoice discipline, tag blocklist, transferCheck, hypothesis alignment). It runs
  before any human review and before any content ships.
- Forward references: canonical format `[→ {module-id} · {lesson-id} · {topic}]`;
  targets may not exist yet (future catalog) — format must still parse.
### Content taxonomy — controlled vocabulary (validator-enforced)

Every piece of content declares `family`, `level` and `tech[]`. All three come from
closed enums in `types/content.ts`; free-form values are a validation error, so
filters never fragment (`react` vs `React` vs `reactjs`).

- `family`: `diagnosis` (incidents, labs) · `judgment` (tradeoff scenarios) ·
  `articulation` (spoken drills)
- `level`: `mid` · `senior` · `staff` (staff reserved; unused at launch)
- `tech[]` (1-4 per piece, most specific first):
  `html` · `css` · `javascript` · `typescript` · `react` · `nextjs` ·
  `state-management` · `data-fetching` · `performance` · `memory` · `rendering` ·
  `accessibility` · `browser-apis` · `network` · `caching` · `ssr-hydration` ·
  `forms` · `animation` · `security` · `testing` · `build-tooling` · `git` ·
  `ci-cd` · `workflows` · `architecture` · `design-systems` · `observability` ·
  `error-handling` · `i18n`
- Adding a value to any enum is a PRODUCT decision: propose it, do not invent it.
- Tags still describe the DOMAIN, never the mechanism of the fix (the mechanism
  blocklist stays: `useEffect`, `cleanup`, `closure`, `unsubscribe`, `memo`, ...).
  `react` + `memory` is right; `useEffect` + `cleanup` gives the answer away.

### Browse and filter (War Room, and every catalog surface)
- Facets: `level`, `tech`, `status` (available / coming soon), `free`, and
  `completion` (not started / solved / cold case available) once runs exist.
- Filter state lives in URL query params (shareable, back-button correct,
  server-rendered). Every facet shows counts; zero-result states suggest the
  nearest non-empty filter instead of an empty page.
- Default sort: newest first, but pieces marked `entryPoint: true` (one per family)
  surface first for users with no completed runs.
- Filtering never reveals gated content: locked pieces appear as cards with their
  metadata and a purchase lock, never with materials.

- The three-prompt authoring toolchain (interviewer, take-home generator, gap coach)
  and the `warroom-incident-writer` agent draft; the validator gates; **Vinz reviews
  100% and plays everything cold as the first customer** (content-quality-bar §4).

## Engineering conventions

- Next.js App Router, Tailwind v4, TypeScript strict (no `any`), Supabase (auth +
  Postgres). `?next=` redirects against internal-path allowlist only.
- NEVER localStorage/sessionStorage for user state: progress, completions,
  discovered concepts, entitlements live in Supabase. (Sole exception: pre-auth
  ladder draft in sessionStorage until signup.)
- UI copy: English only at launch (decided; do not "restore" Italian). Tone:
  direct, second person, no exclamation marks, no em dashes in content prose.
  Buttons and locks phrase as invitations, never punishments.
- Post-purchase returns the user where they were (next param through MoR webhook).
- Analytics per EPIC-15 taxonomy: visit → signup → ladder → purchase funnel events.
- Golden transcripts in `prompts/golden/` anonymized BEFORE commit.

## Before building anything

1. ROADMAP.md decides what gets built and in what order; NOT-DOING is binding.
2. If a rule here conflicts with what you infer from the code, THIS FILE WINS —
   flag the conflict instead of silently choosing. Never edit the rules sections
   of this file to match code; codebase-facts updates are welcome, rule changes
   are product decisions.
3. About to invent a pattern this file doesn't cover (new lock state, new
   gamification mechanic, new content format, new user-facing section)? STOP and
   ask. Product decisions are not implementation details.