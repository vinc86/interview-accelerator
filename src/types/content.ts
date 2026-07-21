/**
 * Content Schema — EPIC-11
 * Universal contract: authoring pipeline, gap-coach output, and runtime all conform to it.
 * DO NOT modify without updating validate-content.ts
 */

export type ContentType =
  | "interview-scenario"
  | "calibration-item"
  | "calibration-ladder"
  | "lesson"
  | "quiz"
  | "warroom-incident";

export type ContentFamily = "diagnosis" | "judgment" | "articulation";

export type ContentLevel = "mid" | "senior" | "staff";

export type TechTag =
  | "html"
  | "css"
  | "javascript"
  | "typescript"
  | "react"
  | "nextjs"
  | "state-management"
  | "data-fetching"
  | "performance"
  | "memory"
  | "rendering"
  | "accessibility"
  | "browser-apis"
  | "network"
  | "caching"
  | "ssr-hydration"
  | "forms"
  | "animation"
  | "security"
  | "testing"
  | "build-tooling"
  | "git"
  | "ci-cd"
  | "workflows"
  | "architecture"
  | "design-systems"
  | "observability"
  | "error-handling"
  | "i18n";

export type ExerciseType =
  | "ORDER"
  | "PREDICT"
  | "IDENTIFY"
  | "CLASSIFY"
  | "FIX"
  | "SCENARIO"
  | "VERBAL";

export type Difficulty = "junior" | "mid" | "senior" | "staff";

export interface ContentMeta {
  id: string;
  type: ContentType;
  title: string;
  description: string;
  difficulty: Difficulty;
  tags: string[];
  estimatedMinutes: number;
  free?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewScenario extends ContentMeta {
  type: "interview-scenario";
  family: ContentFamily;
  briefing: string;
  exercises: Exercise[];
  rubric?: Rubric;
  modelAnswer?: string;
  postMortem?: PostMortem;
}

export interface CalibrationItem extends ContentMeta {
  type: "calibration-item";
  rung: number;
  exercise: Exercise;
  breakingPoint?: boolean;
}

export interface CalibrationLadderRung {
  rung: number;
  title: string;
  difficulty: string;
  prompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
  }[];
}

export interface CalibrationLadder {
  id: string;
  type: "calibration-ladder";
  title: string;
  description: string;
  free: boolean;
  createdAt: string;
  updatedAt: string;
  rungs: CalibrationLadderRung[];
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  options?: ExerciseOption[];
  correctAnswer?: string | string[];
  codeSnippet?: CodeSnippet;
  timeLimit?: number;
}

export interface ExerciseOption {
  id: string;
  label: string;
  description?: string;
  isCorrect?: boolean;
  diff?: CodeDiff;
}

export interface CodeSnippet {
  language: string;
  code: string;
  filename?: string;
  highlightLines?: number[];
}

export interface CodeDiff {
  before: string;
  after: string;
  language: string;
  filename?: string;
}

export interface Rubric {
  criteria: RubricCriterion[];
  passingScore: number;
}

export interface RubricCriterion {
  id: string;
  label: string;
  description: string;
  weight: number;
  levels: {
    score: number;
    description: string;
  }[];
}

// PostMortem for InterviewScenario diagnosis family (optional, lighter structure)
export interface PostMortem {
  summary: string;
  rootCause: string;
  timeline?: TimelineEvent[];
  lessonsLearned: string[];
  preventionSteps: string[];
}
// IncidentPostMortem (below) is the REQUIRED, richer structure for WarRoomIncident

export interface TimelineEvent {
  timestamp: string;
  event: string;
  severity?: "info" | "warning" | "critical";
}

// ============================================================================
// War Room Incident — diagnosis scenarios
// ============================================================================

export interface WarRoomIncident {
  id: string;
  slug: string;
  type: "warroom-incident";
  title: string;
  summary: string;
  level: ContentLevel;
  durationMin: number;
  tech: TechTag[];
  free: boolean;
  createdAt: string;
  updatedAt: string;

  patternId: string; // Stable slug for the pattern card (e.g. "subscription-without-teardown")

  briefing: IncidentBriefing;
  hypothesis: HypothesisPhase;
  files: IncidentFile[];
  gitHistory: GitHistory;
  findTheBug: FindTheBugPhase;
  investigationZones: InvestigationZone[]; // Generalized localization (replaces findTheBug.zones)
  maxFlags: number; // Rule: zones.length + 1
  zonesRationale?: string; // Required if no zone has kind: "missing"
  evidenceQuestions: EvidenceQuestion[]; // 2-3 required, derived answers
  causalChain?: CausalChain; // OPTIONAL — omit if chain feels forced
  rootCause: RootCausePhase;
  fixChoice: FixChoicePhase;
  solution: IncidentSolution;
  postMortem: IncidentPostMortem;
}

// Future (NEXT phase): each completed incident mints a deck card derived from
// postMortem.pattern + transferCheck. Spaced probes at day 2 / day 5 from the
// dashboard. Schema is already sufficient; no new fields needed now.

export interface HypothesisPhase {
  question: string;
  options: HypothesisOption[];
}

export interface HypothesisOption {
  id: string;
  text: string;
  hypothesisDebrief: string; // For correct: confirmation; for wrong: what in the materials refuted it
}

export interface IncidentBriefing {
  severity: "low" | "medium" | "high" | "critical";
  reportedBy: string;
  environment: string;
  timeOfFirstReport: string;
  summary: string;
  customerReports: string[];
  whatWeKnow: string[];
  mission: string[];
}

export interface IncidentFile {
  name: string;
  path: string;
  language: string;
  content: string;
}

export interface GitHistory {
  commits: GitCommit[];
  blame: string;
  blameData?: BlameData; // Structured blame for interactive display
}

export interface BlameData {
  [filePath: string]: BlameLineInfo[];
}

export interface BlameLineInfo {
  hash: string;
  author: string;
  date: string;
}

export interface GitCommit {
  hash: string;
  author: string;
  date: string;
  message: string;
  diff?: string;
}

export type ProblemType = "wrong-code" | "missing-code";

export interface FindTheBugPhase {
  zones: BuggyZone[];
  scoring: {
    pointsPerZone: number;
    pointsForType: number;
    bonusAllFound: number;
  };
}

export interface BuggyZone {
  id: string;
  file: string;
  startLine: number;
  endLine: number;
  problemType: ProblemType;
  hint?: string; // Shown after finding the zone, before classifying
}

// ============================================================================
// Investigation Zones — Generalized localization (replaces line-only BuggyZone)
// ============================================================================

export type LocateMode =
  | "code"
  | "dom"
  | "style"
  | "network"
  | "timeline"
  | "commit"
  | "dependency";

export type ZoneKind = "wrong" | "missing";

// Discriminated union for zone targets based on mode
export type ZoneTarget =
  | { mode: "code"; startLine: number; endLine: number }
  | { mode: "dom"; selector: string }
  | { mode: "style"; selector: string; declaration: string }
  | { mode: "network"; requestId: string }
  | { mode: "timeline"; entryId: string }
  | { mode: "commit"; hash: string }
  | { mode: "dependency"; from: string; to: string };

export interface InvestigationZone {
  id: string;
  mode: LocateMode;
  kind: ZoneKind;
  file?: string; // Required for mode: "code", optional otherwise
  target: ZoneTarget;
}

// ============================================================================
// Evidence Questions — Derived answers, not copyable from materials
// ============================================================================

export interface EvidenceQuestion {
  id: string;
  question: string;
  answer: string; // Exact answer, trimmed case-insensitive comparison
  acceptedForms?: string[]; // Legitimate variants (short/long hash, number with/without units)
  explanation: string;
}

// ============================================================================
// Causal Chain — OPTIONAL per incident (forced chains degrade into parroting)
// ============================================================================

export interface CausalChain {
  links: string[]; // 3-4 links in causal order
  distractors: string[]; // 2+ non-pertinent candidates
}

export interface RootCausePhase {
  question: string;
  options: RootCauseOption[];
  correctIndex: number;
  points: number;
}

export interface RootCauseOption {
  id: string;
  text: string;
}

export interface FixChoicePhase {
  question: string;
  options: FixChoiceOption[];
  points: number;
}

export interface FixChoiceOption {
  id: string;
  label: string;
  diff: string;
  correct: boolean;
}

export interface IncidentSolution {
  rootCause: string;
  explanation: string;
  before: string;
  after: string;
}

export interface IncidentPostMortem {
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

export interface TransferCheck {
  code: string;
  language: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PostMortemTimelineEvent {
  time: string;
  event: string;
}

export interface PlausibleFixFailure {
  option: string;
  reason: string;
}

export function isWarRoomIncident(
  content: { type: string }
): content is WarRoomIncident {
  return content.type === "warroom-incident";
}

// Preview type for lobby (no sensitive content)
export interface WarRoomIncidentPreview {
  id: string;
  slug: string;
  title: string;
  summary: string;
  level: ContentLevel;
  durationMin: number;
  tech: TechTag[];
  free: boolean;
  patternId: string;
}

// ============================================================================
// Patterns — derived from completed incidents, never curated separately
// ============================================================================

export interface Pattern {
  id: string; // Same as incident.patternId
  name: string; // Extracted from postMortem.pattern (first sentence or bold text)
  description: string; // Full postMortem.pattern text
  tech: TechTag[];
  level: ContentLevel;
  sourceIncident: {
    id: string;
    slug: string;
    title: string;
  };
}

export interface UserProgress {
  oduleId: string;
  lessonId: string;
  status: "not_started" | "in_progress" | "completed";
  score?: number;
  attempts: number;
  lastAttemptAt?: string;
  completedAt?: string;
}

export interface ScenarioProgress {
  scenarioId: string;
  status: "not_started" | "in_progress" | "completed" | "failed";
  startedAt?: string;
  completedAt?: string;
  timeSpentSeconds?: number;
  exerciseResults: ExerciseResult[];
}

export interface ExerciseResult {
  exerciseId: string;
  answer: string | string[];
  isCorrect: boolean;
  score?: number;
  attemptedAt: string;
}

export interface ContentIndex {
  scenarios: {
    id: string;
    title: string;
    family: ContentFamily;
    difficulty: Difficulty;
    free: boolean;
  }[];
  calibration: {
    id: string;
    rung: number;
    title: string;
  }[];
  warroom: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    level: ContentLevel;
    durationMin: number;
    tech: TechTag[];
    free: boolean;
    patternId: string;
  }[];
  lastUpdated: string;
}

export function isInterviewScenario(
  content: ContentMeta
): content is InterviewScenario {
  return content.type === "interview-scenario";
}

export function isCalibrationItem(
  content: ContentMeta
): content is CalibrationItem {
  return content.type === "calibration-item";
}
