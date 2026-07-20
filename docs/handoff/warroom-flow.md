# War Room Flow — Technical Handoff

> Prepared for external review. Describes the current implementation of the War Room incident diagnosis feature in the Interview Accelerator.

## Overview

The War Room is a production incident simulation where users diagnose real-world bugs through a structured multi-phase flow. It's the Block A ("Diagnosis") component of the Interview Accelerator product.

**Key files:**
- `src/app/warroom/page.tsx` — Lobby/listing page
- `src/app/warroom/[id]/page.tsx` — Incident page (server component, loads data)
- `src/app/warroom/[id]/incident-runner.tsx` — Main client component (state machine)
- `src/app/warroom/[id]/actions.ts` — Server actions (solution fetching, benchmark stats)
- `src/lib/incident-progress.ts` — Completion tracking with flagged lines
- `content/warroom/*.json` — Incident content files
- `src/types/content.ts` — TypeScript schema (lines 146-327)

---

## User Journey

### 1. Lobby (`/warroom`)

**Data loaded:**
- `listIncidents()` — All available incidents (filtered by entitlement)
- `getCompletedIncidents()` — User's completion history

**UI elements:**
- Stats card (completed count, avg time, diagnose accuracy %, fix accuracy %)
- Warning banner explaining the feature
- Incident cards with level badge, tags, completion status
- Purchase lock for non-entitled users

### 2. Incident Runner (`/warroom/[id]`)

The runner is a state machine with 6 phases:

```
briefing → hypothesis → hunt → diagnose → fix → solution
```

**State managed:**
```typescript
type Phase = "briefing" | "hypothesis" | "hunt" | "diagnose" | "fix" | "solution";

// Core state
const [phase, setPhase] = useState<Phase>("briefing");

// Silent Hunter phase (line flagging, no immediate feedback)
const [flaggedLines, setFlaggedLines] = useState<FlaggedLine[]>([]);

// Diagnosis phase
const [selectedCause, setSelectedCause] = useState<string | null>(null);
const [causeSubmitted, setCauseSubmitted] = useState(false);

// Fix phase
const [selectedFix, setSelectedFix] = useState<string | null>(null);
const [fixSubmitted, setFixSubmitted] = useState(false);

// Hypothesis
const [selectedHypothesis, setSelectedHypothesis] = useState<string | null>(null);

// Transfer check
const [transferAnswer, setTransferAnswer] = useState<number | null>(null);
const [transferSubmitted, setTransferSubmitted] = useState(false);

// Benchmarking
const [startTime, setStartTime] = useState<number | null>(null);
const [diagnoseFailedFirstTry, setDiagnoseFailedFirstTry] = useState(false);
const [fixFailedFirstTry, setFixFailedFirstTry] = useState(false);
const [completionDuration, setCompletionDuration] = useState<number | null>(null);

// Solution data (loaded only after fix phase)
const [solutionData, setSolutionData] = useState<{...} | null>(null);
const [benchmarkStats, setBenchmarkStats] = useState<BenchmarkStats | null>(null);
```

---

## Phase Details

### Phase 1: Briefing

**Purpose:** Set the scene — user reads the incident report before investigating.

**Content structure:**
```typescript
interface IncidentBriefing {
  severity: "low" | "medium" | "high" | "critical";
  reportedBy: string;
  environment: string;
  timeOfFirstReport: string;
  summary: string;
  customerReports: string[];
  whatWeKnow: string[];
  mission: string[];
}
```

**UI:**
- Severity badge with color coding
- Customer reports in a card
- "What We Know" bullet list
- Mission objectives with numbered steps
- "Start Investigation" button

**Exit:** Click "Start Investigation" → Phase 2

---

### Phase 2: Hypothesis

**Purpose:** Force the user to commit to a theory BEFORE seeing the code. Mirrors real incident response where you form a hypothesis first.

**Content structure:**
```typescript
interface HypothesisPhase {
  question: string;
  options: HypothesisOption[];
}

interface HypothesisOption {
  id: string;
  text: string;
  hypothesisDebrief: string; // Shown in post-mortem
}
```

**UI:**
- Question prompt
- Radio-style option buttons
- "Confirm and Investigate" button (disabled until selection)

**Exit:** Select option → Click continue → **TIMER STARTS** → Phase 3

---

### Phase 3: Hunt (Silent Hunter)

**Purpose:** User investigates code files and git history. Flags suspicious lines (max 2). **No immediate feedback** — forces deliberate analysis.

**Content structure:**
```typescript
interface FindTheBugPhase {
  zones: BuggyZone[];
  // scoring removed — Senior Benchmarking replaces arcade scores
}

interface BuggyZone {
  id: string;
  file: string;              // e.g., "src/components/Dashboard.tsx"
  startLine: number;
  endLine: number;
  problemType: "wrong-code" | "missing-code";
  hint?: string;
}
```

**Flow:**
1. User browses code files (tabbed interface)
2. User can run git commands in terminal (`git log`, `git show <hash>`, `git blame`)
3. User clicks on code lines to toggle flags (max 2 concurrent)
4. **No feedback on click** — just visual flag toggle (red background, flag icon)
5. Sidebar shows "Collected Clues" widget
6. User clicks "Submit Diagnosis (X/2 flags)" to proceed

**UI Components:**
- `SilentHunterPhase` — Code explorer with file tabs and terminal
- `SilentCodeViewer` — Code viewer with Prism syntax highlighting, clickable lines
- Sidebar: flag counter, list of flagged lines, submit button
- `Terminal` — Simulated git terminal with predefined commands

**Exit:** Click "Submit Diagnosis" → Phase 4

---

### Phase 4: Diagnose (Root Cause)

**Purpose:** User selects the most accurate explanation of WHY the bug exists.

**Content structure:**
```typescript
interface RootCausePhase {
  question: string;
  options: RootCauseOption[];
  correctIndex: number;
}

interface RootCauseOption {
  id: string;
  text: string;
}
```

**UI:**
- Question prompt
- Multiple choice options
- "Confirm Diagnosis" button
- After submit: correct answer highlighted green, wrong selection red

**First-try tracking:** If wrong answer selected, `diagnoseFailedFirstTry = true`

**Exit:** Submit → Review feedback → "Prossimo: Scegli il Fix" → Phase 5

---

### Phase 5: Fix

**Purpose:** User selects the correct fix from plausible options (all shown as diffs).

**Content structure:**
```typescript
interface FixChoicePhase {
  question: string;
  options: FixChoiceOption[];
}

interface FixChoiceOption {
  id: string;
  label: string;
  diff: string;              // Code diff to display
  correct: boolean;
}
```

**UI:**
- Question prompt
- Diff cards for each option
- "Applica fix" button
- After submit: correct/incorrect feedback

**First-try tracking:** If wrong answer selected, `fixFailedFirstTry = true`

**Exit:** Submit → Triggers `enterSolutionPhase()` → Phase 6

---

### Phase 6: Solution (Debrief with Senior Benchmarking)

**Purpose:** Comprehensive debrief with personalized feedback based on user's choices.

**Data fetched via server action:**
```typescript
// actions.ts
export async function getSolutionData(slug: string) {
  // Loads solution + postMortem from content file
  // Only called AFTER fix phase to prevent spoilers
}

export async function getIncidentBenchmarkStats(incidentId: string): Promise<BenchmarkStats> {
  // Aggregates community data for comparison
}
```

**Content structure:**
```typescript
interface BenchmarkStats {
  avgDurationSeconds: number;
  diagnoseSuccessRate: number;  // 0-100
  fixSuccessRate: number;       // 0-100
  totalRuns: number;
}

interface IncidentPostMortem {
  incidentSummary: string;
  timeline: PostMortemTimelineEvent[];
  rootCause: string;
  impact: string[];
  resolution: string;
  prevention: string[];
  pattern: string;
  whatYouCouldHaveNoticed: string[];
  whyPlausibleFixesFail: PlausibleFixFailure[];
  transferCheck: TransferCheck;
  interviewQuestions: string[];
  tellingTheStory: string;
}
```

**UI sections:**
1. **Senior Benchmark** — 3-card dashboard comparing user to community:
   - Time: user duration vs avg, "X faster/slower"
   - Root Cause: "First Try" or "Mancata", community success rate
   - Fix: "First Try" or "Mancato", community success rate
2. **Your Run Analysis** — Compares flagged lines vs buggy zones:
   - Each flag marked "✓ Target Hit" (green) or "✗ Red Herring" (red)
   - Dynamic feedback paragraph based on accuracy
3. **Your Session Summary** — Hypothesis, diagnosis result, fix result
4. **Solution** — Root cause explanation, before/after code comparison
5. **The Pattern** — Conceptual lesson
6. **What You Could Have Noticed** — Clues in the materials
7. **Transfer Check** — Apply the pattern to new code (MCQ)
8. **Interview Questions** — How to discuss this in interviews
9. **Telling the Story** — Example narrative for interviews
10. **Why Plausible Fixes Fail** — Each wrong option explained
11. **Post-Mortem Details** — Collapsible incident timeline
12. **Tech Concepts Link** — Navigate to discovered concepts

---

## Benchmarking System (Senior Benchmarking)

Replaces arcade-style scores/stars. Tracks:

```typescript
interface IncidentCompletion {
  incidentId: string;
  completedAt: string;
  durationSeconds: number;       // Hunt start → Fix submission
  firstTryDiagnose: boolean;     // Correct root cause on attempt #1
  firstTryFix: boolean;          // Correct fix on attempt #1
  flaggedLines: FlaggedLine[];   // Lines flagged during hunt
}

interface FlaggedLine {
  file: string;
  lineNumber: number;
}
```

**Best-run logic:** Updates only if new run is objectively better:
1. Higher accuracy wins (both correct > one correct > none correct)
2. Same accuracy: faster time wins

---

## Persistence

**Completion tracking (`lib/incident-progress.ts`):**
Stored in Supabase `profiles.completed_incidents` (JSONB array).

**Benchmark stats (`actions.ts`):**
Aggregates all users' completions for community comparison.

---

## Content Files

Location: `content/warroom/`

**Current incidents:**
1. `the-leaking-dashboard.json` — Memory leak from missing cleanup (MID level)
2. `the-flickering-search.json` — Race condition in debounced search (SENIOR level)

**Validation:** `scripts/validate-content.ts` enforces schema compliance.

---

## UI Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `IncidentRunner` | `incident-runner.tsx` | Main state machine |
| `SilentHunterPhase` | `incident-runner.tsx` | Phase 3 code investigation |
| `SilentCodeViewer` | `incident-runner.tsx` | Code viewer with line flagging |
| `SeniorBenchmark` | `incident-runner.tsx` | User vs community stats |
| `YourRunAnalysis` | `incident-runner.tsx` | Flag accuracy review |
| `ElapsedTimer` | `incident-runner.tsx` | Live timer during hunt |
| `Terminal` | `@/components` | Simulated git terminal |
| `Card` | `@/components` | Content cards |
| `Button` | `@/components` | Action buttons |
| `Markdown` | `@/components` | MDX rendering |
| `CodeBlock` | `@/components` | Syntax-highlighted code |

---

## Access Control

- `free: true` incidents are always accessible
- Other incidents require `has_accelerator` entitlement
- Entitlement checked in `listIncidents()` and page-level redirect
- Solution data only fetched server-side after completing fix phase

---

## Design Tokens Used

From `app/globals.css`:
- `--danger`, `--danger-soft` — War Room accent color, flagged lines
- `--success`, `--warning` — Feedback states
- `--terminal-bg` — Code viewer background
- `--primary-accent` — Progress indicators
- `--surface`, `--surface-muted` — Card backgrounds

---

## Known Limitations / Future Work

1. **No timed runner** — Timed runner is deferred (Phase 3)
2. **No hints** — Cookie-based hints deferred
3. **Single entitlement** — No granular per-incident purchase
4. **No spaced repetition** — TransferCheck data saved but no probe system yet

---

## Testing Checklist

- [ ] Can navigate lobby → incident → all phases → completion
- [ ] Timer starts on hypothesis confirm, stops on fix submit
- [ ] Silent flagging works (max 2 flags, visual feedback only)
- [ ] Flags persist across file tabs
- [ ] "Submit Diagnosis" disabled with 0 flags
- [ ] Root cause first-try tracking works
- [ ] Fix first-try tracking works
- [ ] Senior Benchmark shows correct user stats vs community
- [ ] Your Run Analysis correctly identifies hits vs misses
- [ ] Post-mortem shows personalized hypothesis debrief
- [ ] Transfer check validates answer
- [ ] Completion persists to Supabase/dev memory
- [ ] Completion shows on lobby card with stats
- [ ] Syntax highlighting works in code viewer
- [ ] Git terminal commands return expected output
- [ ] Briefing drawer accessible during hunt/diagnose/fix phases
