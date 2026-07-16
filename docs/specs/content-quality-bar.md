# Content Quality Bar — shared standard for ALL authoring agents
# (questions, labs, war room). Agents MUST read this before drafting.
# Location: docs/specs/content-quality-bar.md

The bar is explicit: top-of-market. The founder is the first paying customer and
uses this platform to prepare for his own interviews. Content that would not teach
HIM something, or that he would not pay for, does not ship.

## 1. Prose: comprehensible, flowing, clear

- One idea per paragraph. Short sentences. Define every term at first use.
- Mechanism before rule: explain WHY it happens, then the takeaway. Never the
  reverse ("best practice says..." is banned phrasing).
- Every explanation must survive the read-aloud test: if a tired senior dev reading
  it at 7am would stumble, rewrite it.
- Tone per CLAUDE.md: direct, second person, no exclamation marks, no em dashes.
- English only at launch.

## 2. Code: minimal, real, never hallucinated

- **Complexity budget:** every line serves either realism or the teaching point.
  If a line serves neither, delete it. The bug is the only puzzle in the file;
  everything around it must be boring, correct, and readable.
- No cleverness: no golfed one-liners, no exotic APIs where a common one works,
  no invented library methods. If an API is uncommon, it IS the lesson or it goes.
- All code must compile and behave exactly as the content claims. The validator
  type-checks code blocks and executes PREDICT snippets; write as if it will run
  on everything, because it will be extended to.
- Realistic naming and structure ("grown, not staged"), but minimal surface:
  realism through plausibility, not through volume.

## 3. Source verification — hierarchy and protocol

Every factual mechanism claim (how the event loop schedules, what GC retains, what
INP measures, what ARIA requires) must be verifiable against a Tier 1-2 source.

**Tier 1 — specifications (the final arbiter, for verification not prose):**
WHATWG HTML/DOM/Fetch · ECMA-262 (TC39) · CSSWG drafts · WCAG 2.2 · RFC 9110 (HTTP)

**Tier 2 — official vendor/framework documentation (the working sources):**
- react.dev — React semantics: effects, cleanup, re-renders, hooks, RSC
- web.dev + developer.chrome.com — performance, Core Web Vitals, INP/LoAF, DevTools
- v8.dev — engine internals: JIT, hidden classes, inline caches, GC
- MDN — web platform APIs, JS language reference
- W3C WAI ARIA Authoring Practices Guide — accessibility patterns
- TypeScript Handbook · Node.js docs · caniuse / Web Platform Status (support claims)

**Tier 3 — everything else** (including excellent personal blogs): secondary color
only, never the verification source.

**Protocol:**
- Two sources disagree → the higher tier wins. Intuition disagrees with the source
  → the source wins; flag it for human review instead of writing around it.
- Fast-moving topics (React 19, INP, RSC): check the source's date; anything
  pre-dating the current major behavior is stale for verification purposes.
- If a claim cannot be verified against Tier 1-2, it does not ship as fact: either
  cut it or mark it explicitly as opinion/experience in the prose.
- Do NOT link-dump: verification is the author's job, not the reader's homework.
  Cite at most 1-2 "go deeper" links per piece, chosen for teaching quality.

## 4. The founder-first gate (applies to every piece, every format)

Nothing is "done" at agent level. The pipeline for every piece is:
draft → self-check → validator → human review → **the founder plays it cold,
end-to-end, as a customer**. If it didn't teach him something or wouldn't be worth
his money, it goes back with notes. This gate exists because the founder IS the
target user (senior frontend, preparing for interviews) — if it fails on him, it
fails on the market.

## 5. Anti-LLM filter (recap, applies to all formats)

Before authoring: would a generic LLM, given the visible materials, answer this
instantly and trivially? If yes, the piece tests nothing that matters in 2026.
Add process, ambiguity, or depth — or pick a different piece.