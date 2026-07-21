# War Room — task-based redesign (spec)

Replaces the phase-runner UI. Authority: CLAUDE.md (War Room format). Where this
spec and CLAUDE.md disagree, CLAUDE.md wins; this file details the interaction.

## Principles

1. **One task at a time, and nothing on screen the current task does not need.**
   Completed tasks collapse to a line (title, check, answer given). The active task
   is expanded. Future tasks show only a muted title: the learner knows how much is
   left, never what is coming.
2. **Task titles never name the investigative path.** "Investigate" is a title;
   "Check the git history" is a solution hint. Clear instructions, yes; a map of
   where to look, never.
3. **Evidence answers are derived, not located.** If the answer can be copied out
   of a material, the question tests tool usage. Ask for correlation ("which deploy
   explains the metric turning") or calculation ("how many listeners per mount
   cycle"), never for a value sitting in plain sight.
4. **The reasoning arc is invariant; instruments and targets are not.** Every
   incident runs symptom → hypothesis → evidence → localization → cause → fix.
   Which materials exist, and what "locate" even means, depend on the domain.

Removed for good: phase stepper chrome, permanent side panels, score bar, hint
panel, any material belonging to another task.

## Task list (six, canonical)

| # | Task | What it holds | Answer |
|---|------|---------------|--------|
| 1 | Incident report | Briefing: report, customer quotes, what we know | Hypothesis: 1 of 4 suspects. Recorded, not verified |
| 2 | **Investigate** | ALL materials for this incident, together, unlabelled as to purpose | 2-3 derived evidence answers, any order |
| 3 | Locate | The domain's inspection surface (see profiles) | Zones: `wrong` or `missing`, maxFlags per incident |
| 4 | Diagnose | Nothing new; prior materials reachable from collapsed rows | MCQ (4 comparable options) + causal chain ordering |
| 5 | Fix | 3 diffs | Single choice, ONE attempt, no retry |
| 6 | Debrief | Personalized post-mortem | Transfer check: 1 closed question |

Task 2 is the heart: the only place where the learner is alone with the instruments,
with no hint about which material answers which question — the closest thing to a
real incident inside a guided format.

Verification: correct → check, task collapses, next expands. Wrong → "not quite",
task stays open, no penalty, no hint. Unlimited retries EXCEPT task 5: a judgment
you can retry until it turns green is not a judgment. Stars derive from first-try
accuracy on tasks 4 and 5 only.

## Task anatomy (identical every time)

1. **Objective** — one imperative line, path-neutral.
2. **Context** — 1-3 sentences, only if the objective needs framing.
3. **Materials** — those the task requires, nothing else.
4. **Answer** — closed inputs, exact verification, immediate.

## Domain profiles

The skeleton is fixed; each domain fills it differently. `locate` generalizes to
`{ mode, target }` in the schema — code lines are one mode among several.

| Domain | Materials in task 2 | Evidence question style | Locate mode |
|--------|--------------------|--------------------------|-------------|
| **Memory / lifecycle** | Heap snapshots (comparative), retention path, console, git terminal, source files | "How many listeners are added per mount cycle?" | `code` — blocks and seams |
| **Runtime performance** | Performance trace, long-task breakdown, phase split (input delay / processing / presentation), source | "Which phase dominates the slow interaction?" | `code` (handler blocks) or `timeline` (the offending task) |
| **Loading performance** | Network waterfall, resource priorities, HTML head, LCP element | "Which request delays the LCP element, and by how much?" | `network` (waterfall entry) or `code` (head markup) |
| **CSS / layout** | Rendered page state, computed styles, cascade layers, stylesheets | "Which declaration wins on the broken element, and from which rule?" | `style` (declaration in the cascade) |
| **Accessibility** | Accessibility tree, keyboard traversal log, AT output transcript, markup | "Which interactive element is missing from the tab order?" | `dom` (node in the a11y tree) or `code` |
| **Data / async** | Network timeline with timings, request/response pairs, console, source | "Which response arrives last and overwrites the correct one?" | `code` (effect blocks and seams) |
| **Caching / delivery** | Response headers, SW registration, CDN behavior, deploy timeline | "Which layer serves the stale artifact?" | `network` or `code` (SW config) |
| **Build / tooling** | Bundle analysis, dependency graph, build config, CI log | "Which import pulls the duplicated dependency?" | `code` (import statement) or `dependency` (graph edge) |
| **Git / workflow** | Git history, branch graph, CI runs, PR discussion | "Which merge reintroduced the reverted change?" | `commit` (node in the history) |

Rules for profiles:
- A domain may add materials, never remove the briefing.
- Every domain must have at least one material whose reading is non-obvious: if all
  materials are self-explanatory, the incident is a reading exercise.
- The locate mode must fit the bug: if the bug cannot be pointed at in the chosen
  mode, the mode is wrong (or the concept is too vague — Gate 1 catches this).

## Selection model (task 3)

Line-level selection breaks when the bug is an ABSENCE. In `code` mode:
- **Block**: click a statement/scope (the whole effect), highlighted as a region —
  "the problem lives in here" (wrong code).
- **Seam**: click the gap BETWEEN two lines; a thin marker appears — "something is
  missing here". No modal, no classification form: intent comes from where you click.

Schema: `investigationZone { mode, file?, kind: "wrong" | "missing", target }`,
where `target` is line bounds for `code`, a selector/node id for `dom`, a
declaration reference for `style`, a request id for `network`, a hash for `commit`.

Debrief grading has three outcomes:
- **hit** — right zone, right kind
- **near miss** — right zone, wrong kind ("your instinct was right: the bug was the
  absence of cleanup, not the subscribe call") — the mid/senior distinction
- **red herring** — wrong zone; feedback explains why it looked suspicious and the
  evidence that clears it

## Interaction rules

- Answers: trimmed, case-insensitive; hashes accept short (7) or full form; numeric
  answers accept the plain number.
- No hints. No point values displayed. Materials inside a completed task stay
  reachable in one click from the collapsed row, never pinned.
- Keyboard: every input, zone and seam operable without a mouse; selection state
  announced as text, not only colour.
- Mobile: same structure; materials stack under the objective; code and waterfalls
  scroll horizontally rather than shrinking type.

## Risks accepted (documented on purpose)

- **Causal chain ordering** can degrade into "read my solution back to me" if the
  links are not in an objective causal relation. If a draft feels forced, cut the
  chain for that incident: it is optional per incident, unlike the other tasks.
- **Authoring cost rises** (derived evidence questions, typed zones, per-domain
  materials). Launch consequence: **2 excellent incidents instead of 3**.
- If something must be cut to ship, cut the causal chain before the block/seam
  model: near-miss grading is the signal nobody else measures.