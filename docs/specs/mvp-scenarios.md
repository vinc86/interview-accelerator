# MVP scenarios — Interview Accelerator content spec

Internal authoring families (named, never lettered) — NEVER user-facing. Sections
are how the product is sold and navigated; families are how coverage is designed.

| Family | Format | Ships in section | Runtime |
|-------|--------|------------------|---------|
| `diagnosis` | INCIDENT (guided run) / LAB (clone-and-debug) | warroom/ · labs/ | War Room runner; labs = repo + artifacts |
| `judgment` | TRADEOFF: SCENARIO + fix-choice among plausible diffs | questions/ | judgment/articulation components |
| `articulation` | VERBAL: timed spoken answer, then coverage checklist + model answer | questions/ | judgment/articulation components |

**VERBAL format (decided, do not regress):** the learner speaks the answer aloud
against a visible timer. No typing, no recording, no transcription. On submit, a
coverage checklist appears next to the model answer, self-graded ("did you name X?
did you connect it to Y?"). The comparison IS the exercise. AI grading of spoken
answers belongs to the simulator (EPIC-17), never to the launch product.

**INCIDENT flow (canonical, see CLAUDE.md):** briefing → hypothesis (choice, no
points) → silent hunt (line flags, maxFlags per incident) → root cause (MCQ) →
fix-choice (3 diffs) → solution → personalized post-mortem → transfer check.
Blame data is authored, not highlighted by the UI. No timer at launch.

**Single quality rule:** every scenario must pass "would a generic LLM answer this
badly or generically?" If not, it does not belong in the product. Full rules in
docs/specs/content-quality-bar.md.

---

## Launch distribution (8-10 pieces, not 15)

| Section | Pieces at launch | From this spec |
|---------|------------------|----------------|
| assessment/ | Calibration ladder (5 rungs) | separate, free |
| questions/ | 5-6 (2 free teasers) | the six named below |
| warroom/ | 2-3 incidents | checkout race, search typing (INP revert when the real investigation closes) |
| labs/ | 1, done excellently | the growing heap |

The rest of this spec is the backlog for the +2/week cadence after launch.

---

## Family: diagnosis

**The revert that didn't fix it** — `incident` · senior · `performance` `network`
INP degrades after a backend migration; reverting the prime suspect does not move
the metric. Materials: deploy timeline, config diff, phase breakdown (input delay /
processing / presentation). Tests: hypothesis falsification, INP as a main-thread
metric, reading measurement windows. Source: the real open investigation — ships
when it closes.

**The heap that grows 4 MB a minute** — `lab` · senior · `memory` `react`
SPA widget with growing memory: detached DOM nodes retained by a listener on a
long-lived object. Clone-and-debug: the learner runs the repo and takes heap
snapshots in their own DevTools. Tests: profiler reading, GC and retention,
closures holding DOM. The launch lab.

**Typing feels broken on the search page** — `incident` · mid · `react` `performance`
One route only: controlled input with expensive onChange, cascading re-renders per
keystroke. Materials: performance trace with long tasks, component tree. Tests:
long-task attribution, derived state, when to yield/debounce/defer vs restructure.

**Users see last week's version** — `incident` · senior · `caching` `browser-apis`
After deploy, some users get stale bundles and the page breaks on chunk mismatch.
Service worker with the wrong caching strategy. Materials: network timeline, SW
config, error log. Tests: layered caching (SW/CDN/browser), invalidation, rollout.

**Race at checkout** — `incident` · mid · `data-fetching` `network`
Two concurrent removeItem calls, lost update, crossing PUTs. Tests:
read-modify-write, server-side atomicity vs client serialization, network timeline
reading. Design already complete (fix-choice + post-mortem drafted).

---

## Family: judgment (TRADEOFF)

**Rendering strategy for a listing page** — `judgment` · senior · `ssr-hydration` `architecture`
Marketplace with critical SEO, dynamic content, small team: SSR, CSR, islands or
streaming? Every option is defensible; the constraints decide. Tests: recognizing
that the question is about constraints, not technology.

**Lazy-load vs prefetch** — `judgment` · senior · `performance` `build-tooling`
The bundle is heavy; splitting checkout lightens it but moves a chunk load inside
an interaction (INP hit). Where to cut, what to prefetch, what stays inline. Tests:
startup cost vs interaction cost, which most people get wrong in one direction.

**Where state lives** — `judgment` · senior · `state-management` `data-fetching`
Proposed refactor: "put everything in the global store". Server cache, URL, local
state, store: assign each piece and defend the assignment. Tests: state
architecture, the cost of over-centralization, cache invalidation as the real
problem.

**The team wants micro-frontends** — `judgment` · staff · `architecture` `workflows`
Three teams on one frontend monolith, deploys blocking each other. MFE, modular
monolith, or process? Tests: recognizing an organizational problem shopping for a
technical solution; real MFE costs (duplication, design-system drift).

**Design wants the custom select** — `judgment` · senior · `accessibility` `design-systems`
The design system asks for a branded dropdown: native select, custom ARIA combobox,
or library? With real WCAG 2.2 costs and an AT test plan. Tests: senior-level a11y
judgment, when to push back on design. Almost no competitor carries this.

---

## Family: articulation (VERBAL, timed, spoken)

**From click to paint** — `articulation` · senior · `rendering` `performance`
"Walk me through what happens between the user's click and the updated pixel."
Input delay, task scheduling, processing, rAF, compositor. The anatomy question
behind INP: whoever owns it owns half of performance interviews.

**Why your JavaScript is fast (until it isn't)** — `articulation` · senior · `javascript`
V8 for a mid-level colleague: speculation, hidden classes, inline caches,
deoptimization. Checklist rewards precise mechanisms, one real deopt example,
honesty about limits.

**The rendering pipeline, and why transform beats top** — `articulation` · mid · `css` `rendering`
Style → layout → paint → composite; what invalidates what; layer promotion and its
costs. Checklist rewards connecting theory to a concrete CSS decision.

**Tell me about a memory leak you found** — `articulation` · senior · `memory`
Technical story (retention path, GC) inside an interview narrative (context,
investigation, fix, lesson). Tests: STAR without sounding like STAR.

**Defend a migration** — `articulation` · staff · `architecture` `workflows`
"You proposed the migration: convince me it wasn't unnecessary risk." A spoken RFC:
risk, rollback, measurement, sequencing.

---

## Production notes

- **Writing order:** the three rendering/JS articulation drills and the first two
  judgment scenarios first (they double as immediate personal prep), then the
  checkout race and the search-typing incident, then the rest. The INP revert ships
  when the real investigation closes.
- **Pipeline:** the `interview-scenario` content type lives in types/content.ts;
  agents draft, the validator gates, and human review is 100% — never sampled.
  These pieces are the product.
- **Dual use:** every finished scenario is also a personal prep session and a post
  ("How would you answer this?").
- **Pricing context:** launch tier is EUR 49 one-time (Founding Members), rising as
  the catalog grows; buyers keep their entry tier.