@AGENTS.md

# CLAUDE.md — become.dev

Self-paced learning platform for frontend engineers. Solo developer (Vinz). The
launch product (v1.5 pivot) is the **Interview Accelerator**: senior frontend
interview prep, paid early access. Read this file fully before writing any code.

**CURRENT PHASE: Phase 1 — Accelerator STANDALONE slice** (docs/ROADMAP.md).
The Accelerator is its own app surface: NO Module Engine, NO cookies/gamification,
NO track logic, single entitlement boolean `has_accelerator`. Shared mandatory
foundations: same Supabase project, same design tokens, same content schema +
validator, same repo. Study modules, Catalog, full onboarding/dashboard, the War
Room timed runner and the live simulator are all DEFERRED. Do not build deferred
scope ambiently, even when it would be "easy while we're here".

## Documents — two classes, different authority

**ACTIVE — govern the standalone Accelerator build (never contradict):**
- `docs/ROADMAP.md` — THE authority: current phase, build order, scope, NOT-DOING.
- `app/globals.css` — design tokens, the only source of colors/radii/type.
- `types/content.ts` + `scripts/validate-content.ts` — shared content schema + gate.
- `docs/specs/mvp-15-scenari.md` — Accelerator content spec.
- `prompts/` — authoring toolchain (versioned; server-side only at runtime).

**ARCHIVE — the Phase 3 platform design (learning modules, cookie economy, Option B
freemium, module engine). Historical rationale. Consult ONLY when explicitly asked
to work on deferred scope. Where these conflict with ROADMAP.md or this file, they
ALWAYS lose — do not implement anything from them ambiently:**
- `docs/archive/epic-backlog-v1.5.pdf`
- `docs/archive/platform-plan.md` — product decisions (§4.5 cookie economy, §5 monetization,
  §7.4 War Room, §12 launch sequencing).
- `app/globals.css` — design tokens. The ONLY source of colors, radii, type scale.
- `types/content.ts` — content schema (EPIC-11). The universal contract: authoring
  pipeline, gap-coach output, and runtime all conform to it.
- `scripts/validate-content.ts` — deterministic content gate. Generated content must
  pass it before review or rendering.

## Non-negotiable product rules

### Monetization (v1.5 — decided, do not redesign)
- **Launch product: Interview Accelerator early access.** Tiered pricing: the price
  rises as the scenario catalog grows; each buyer keeps the tier they entered at.
  Free surface at launch: the calibration ladder + 2 teaser scenarios. Everything
  else in the Accelerator is entitlement-gated.
- Launch entitlement is a single boolean (`has_accelerator`), checked **server-side**
  in the content loader. Client state is presentation only. Never gate by hiding UI
  alone. Track-level entitlements return with the study modules (Phase 3).
- **Phase 3 (post-signal) module freemium — rules retained for when modules return:**
  Foundations completely free; Professional + Advanced paid; `freePreview: true` on
  lesson 1 of every paid module (fully playable, upgrade prompt at the END of the
  lesson, never mid-content).
- Payments via Merchant of Record (Paddle/Lemon Squeezy). Never integrate raw Stripe.

### Cookie economy [PHASE 3 — DORMANT. The standalone Accelerator has NO cookies,
### no hints economy, no gamification. Do not implement any of this now.]
- Cookies are a REWARD/STATUS currency. They NEVER gate progression.
- Lesson N+1 unlocks on completion of lesson N. No cookie cost, ever.
- Earning: +10 correct exercise, +5 first-attempt, +25 lesson, +15 quiz, +100 module
  final. Spending: hints (−5), early Field Notes unlock (−50), War Room entry (−25).
- Runtime-generated / personal content (remediation modules, simulator sessions):
  `cookies: false`. Generated content must never mint currency.

### The three locks [standalone Accelerator uses only open / purchase-locked;
### the full three-lock system returns with the study modules]
1. **Completion lock** — neutral gray, "completa P01". Progression gating.
2. **Purchase lock** — brand tint (`--lock-purchase`), upgrade CTA. It is an
   invitation, not an error. Never red.
3. **Assess gate** — the Assess tab unlocks on first exercise attempt.

## Design system (tokens in app/globals.css — never hardcode values)

- **Orange budget: max ONE solid primary action per view.** `#ff4400` full tone is
  reserved for NON-TEXT accents (progress bars, active tab indicator, focus ring,
  current-lesson sidebar marker) via `--primary-accent`.
- Interactive fills use `--primary` (`#cc3700` light / `#ff4400` dark) with
  `--on-primary` text. NEVER white text on `#ff4400` in light mode (3.4:1, fails AA).
- Orange also marks: the cookie pill/amounts (`--primary-text`), purchase locks.
  Nothing else. Semantic colors (success/warning/danger/info) never mix with brand:
  correct answers are green, diffs are red/green, War Room identity is red-tinted.
- Neutrals are warm stone, not cold gray. Dark mode is the product default
  (`<html class="dark">`).
- Typography: Poppins headings (weight 500 only), DM Sans body, JetBrains Mono code.
- WCAG 2.2 is a hard requirement: visible focus (`--ring`), timer states conveyed by
  text as well as color, `prefers-reduced-motion` respected, keyboard paths for
  everything including source-line selection in War Room/labs.

## Content architecture (EPIC-11 — the universal interface)

- Content lives in `content/modules/{module-id}/lessons/{lesson-id}/` as
  `prose.mdx` + `exercises.json` + `quiz.json`, module `meta.json`, catalog in
  `content/tracks.json` (generated, never hand-edited).
- Components NEVER hardcode content or read these files directly: everything goes
  through the loader (`lib/content.ts`), which enforces entitlements server-side.
- Forward references use the canonical format `[→ {module-id} · {lesson-id} · {topic}]`
  (e.g. `[→ A01 · l03 · event loop]`). No other format parses.
- Exercise types: ORDER, PREDICT, IDENTIFY, CLASSIFY, FIX (+ interim repo-based
  IMPLEMENT; in-browser execution arrives with EPIC-12).
- Quiz: MCQ + SCENARIO (SCENARIO requires a `setup` context block; grouped submit;
  no per-question feedback before submit; draft answers survive refresh).
- Personal/remediation modules (`"track": "remediation", "personal": true`) share the
  schema but never appear in Catalog or tracks.json, and award no cookies.

## Interview Accelerator (LAUNCH PRODUCT — EPIC-13 P0; simulator EPIC-17 post-revenue)

- Launch scope: 8-10 human-reviewed scenarios + 1 take-home + free ladder + 2 teasers,
  then +2 scenarios/week on the public roadmap. Every scenario is 100% human-reviewed;
  the pipeline drafts, it never publishes.
- **Block A ships as content at launch** (briefing + lab repo + post-mortem): zero
  dependency on the timed runner. Build B/C components first (SCENARIO, fix-choice,
  timed verbal block).

- Taxonomy is the product thesis, not a style choice — three blocks:
  **A · Diagnosis** (War Room-style incidents: briefing → investigation → post-mortem),
  **B · Judgment** (SCENARIO + fix-choice among plausible diffs),
  **C · Articulation** (timed verbal answers with rubric + model answer).
- Sessions open with the **calibration ladder** (4-5 escalating practical items;
  stops after two stumbles; deep-dive starts at the breaking point).
- Scenario data comes from the EPIC-11 content layer (content type
  `interview-scenario`), never from arrays in components.
- War Room rules (EPIC-16): timer starts only on explicit entry; entry fee −25,
  refunded + rewarded on solve, forfeited on abandon/timeout; correct diagnosis pays
  its share even with a wrong fix; NO hint UI exists in this surface; post-mortem
  renders for solved, failed and timed-out runs alike.
- AI prompts (interviewer, gap coach, take-home generator) live in `prompts/`,
  versioned, server-side only. Never ship a system prompt to the client.

## Engineering conventions

- Next.js 15 App Router, Tailwind v4, TypeScript strict (no `any`), Supabase
  (auth + Postgres). Auth honours `?next=` redirects against an internal-path
  allowlist only.
- NEVER use localStorage/sessionStorage for progress or user state: progress,
  cookies, entitlements and session state live in Supabase. (Exception: the pre-auth
  onboarding assessment holds its draft in sessionStorage until signup.)
- [PHASE 3] Onboarding with experience fork is a study-modules feature. In the
  standalone Accelerator, the free calibration ladder IS the onboarding: no fork,
  no path selection.
- Post-purchase always returns the user to where they were (`next` param through the
  MoR webhook flow).
- Analytics events per the EPIC-15 taxonomy; fire fork-choice and assessment events.
- Golden transcripts in `prompts/golden/` must be anonymized BEFORE commit: no company
  names from JDs, no personal data from CVs. When touching those files, verify.
- Copy tone: direct, second person, no exclamation marks, no em dashes in content
  prose. Buttons and locks phrase as invitations, never punishments.

## Before building anything

1. Check the EPIC in `docs/epic-backlog.pdf` — scope, acceptance criteria, and
   OUT-OF-SCOPE lists are binding. Do not build deferred items ambiently.
2. If a rule here conflicts with something you infer from the code, this file wins;
   flag the conflict instead of silently choosing.
3. If you're about to invent a pattern this file doesn't cover (a new lock state, a
   new currency sink, a new content format), STOP and ask — those are product
   decisions, not implementation details.