"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import Prism from "prismjs";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import {
  Button,
  Card,
  Markdown,
  CodeBlock,
  Terminal,
} from "@/components";
import { PatternDiscoveryToast } from "@/components/pattern-discovery-toast";
import { saveIncidentCompletion } from "@/lib/incident-progress";
import type { Pattern } from "@/types/content";
import { getSolutionData, getIncidentBenchmarkStats, validateDiagnosis, validateFixChoice, validateEvidenceAnswer, type BenchmarkStats } from "./actions";
import type {
  WarRoomIncident,
  IncidentFile,
  IncidentSolution,
  IncidentPostMortem,
  GitCommit,
  InvestigationZone,
  BlameLineInfo,
  EvidenceQuestion,
  CausalChain,
} from "@/types/content";

// ============================================================================
// TYPES
// ============================================================================

type TaskId =
  | "incident-report"
  | "investigate"
  | "locate"
  | "diagnose"
  | "fix"
  | "debrief";

type TaskStatus = "future" | "active" | "completed";

interface TaskState {
  status: TaskStatus;
  answer?: string | string[];
  correct?: boolean;
  firstTry?: boolean;
}

interface FlaggedZone {
  file: string;
  startLine: number;
  endLine: number;
  kind: "wrong" | "missing";
}

// Props that the runner receives at mount — NO solution or postMortem
export interface IncidentRunnerProps {
  incident: {
    id: string;
    slug: string;
    title: string;
    briefing: WarRoomIncident["briefing"];
    hypothesis: WarRoomIncident["hypothesis"];
    files: IncidentFile[];
    gitHistory: WarRoomIncident["gitHistory"];
    findTheBug: WarRoomIncident["findTheBug"];
    investigationZones: InvestigationZone[];
    maxFlags: number;
    evidenceQuestions: EvidenceQuestion[];
    causalChain?: CausalChain;
    rootCause: WarRoomIncident["rootCause"];
    fixChoice: WarRoomIncident["fixChoice"];
  };
}

const TASK_ORDER: TaskId[] = [
  "incident-report",
  "investigate",
  "locate",
  "diagnose",
  "fix",
  "debrief",
];

const TASK_TITLES: Record<TaskId, string> = {
  "incident-report": "Incident Report",
  investigate: "Investigate",
  locate: "Locate",
  diagnose: "Diagnose",
  fix: "Fix",
  debrief: "Debrief",
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function IncidentRunner({ incident }: IncidentRunnerProps) {
  // Task states
  const [tasks, setTasks] = useState<Record<TaskId, TaskState>>(() => ({
    "incident-report": { status: "active" },
    investigate: { status: "future" },
    locate: { status: "future" },
    diagnose: { status: "future" },
    fix: { status: "future" },
    debrief: { status: "future" },
  }));

  // Hypothesis (Task 1)
  const [selectedHypothesis, setSelectedHypothesis] = useState<string | null>(null);

  // Evidence (Task 2)
  const [evidenceAnswers, setEvidenceAnswers] = useState<Record<string, { value: string; correct: boolean | null; attempts: number }>>({});

  // Locate (Task 3)
  const [flaggedZones, setFlaggedZones] = useState<FlaggedZone[]>([]);
  const [selectedFile, setSelectedFile] = useState(incident.files[0]?.path);

  // Diagnose (Task 4)
  const [selectedCause, setSelectedCause] = useState<string | null>(null);
  const [causeSubmitted, setCauseSubmitted] = useState(false);
  const [causeCorrect, setCauseCorrect] = useState(false);
  const [causeFirstTry, setCauseFirstTry] = useState(true);

  // Causal chain ordering (optional part of Task 4)
  const [chainOrder, setChainOrder] = useState<string[]>([]);
  const [chainSubmitted, setChainSubmitted] = useState(false);
  const [chainCorrect, setChainCorrect] = useState(false);

  // Fix (Task 5)
  const [selectedFix, setSelectedFix] = useState<string | null>(null);
  const [fixSubmitted, setFixSubmitted] = useState(false);
  const [fixCorrect, setFixCorrect] = useState(false);
  const [fixFirstTry, setFixFirstTry] = useState(true);

  // Transfer check (Task 6)
  const [transferAnswer, setTransferAnswer] = useState<number | null>(null);
  const [transferSubmitted, setTransferSubmitted] = useState(false);

  // Timer
  const [startTime, setStartTime] = useState<number | null>(null);
  const [completionDuration, setCompletionDuration] = useState<number | null>(null);

  // Solution data — fetched only after fix phase is complete
  const [solutionData, setSolutionData] = useState<{
    solution: IncidentSolution;
    postMortem: IncidentPostMortem;
  } | null>(null);
  const [loadingSolution, setLoadingSolution] = useState(false);

  // Benchmark stats
  const [benchmarkStats, setBenchmarkStats] = useState<BenchmarkStats | null>(null);

  // Pattern discovery
  const [discoveredPattern, setDiscoveredPattern] = useState<Pattern | null>(null);
  const [showDiscoveryToast, setShowDiscoveryToast] = useState(false);

  // Completion tracking
  const [markedComplete, setMarkedComplete] = useState(false);

  // ========== TASK NAVIGATION ==========
  const activeTask = TASK_ORDER.find((id) => tasks[id].status === "active") || "debrief";

  const completeTask = useCallback((taskId: TaskId, answer?: string | string[], correct?: boolean, firstTry?: boolean) => {
    setTasks((prev) => {
      const updated = { ...prev };
      updated[taskId] = {
        status: "completed",
        answer,
        correct,
        firstTry
      };

      // Activate next task
      const currentIndex = TASK_ORDER.indexOf(taskId);
      const nextTaskId = TASK_ORDER[currentIndex + 1];
      if (nextTaskId) {
        updated[nextTaskId] = { ...updated[nextTaskId], status: "active" };
      }

      return updated;
    });
  }, []);

  // ========== TASK 1: Incident Report ==========
  const handleSubmitHypothesis = useCallback(() => {
    if (!selectedHypothesis) return;
    // Start timer when hypothesis is submitted
    setStartTime(Date.now());
    completeTask("incident-report", selectedHypothesis);
  }, [selectedHypothesis, completeTask]);

  // ========== TASK 2: Evidence Questions ==========
  const handleEvidenceAnswer = useCallback(async (questionId: string, answer: string) => {
    const result = await validateEvidenceAnswer(incident.slug, questionId, answer);

    setEvidenceAnswers((prev) => ({
      ...prev,
      [questionId]: {
        value: answer,
        correct: result.correct,
        attempts: (prev[questionId]?.attempts || 0) + 1,
      },
    }));
  }, [incident.slug]);

  // Check if all evidence questions are answered correctly
  const allEvidenceCorrect = useMemo(() => {
    return incident.evidenceQuestions.every(
      (q) => evidenceAnswers[q.id]?.correct === true
    );
  }, [incident.evidenceQuestions, evidenceAnswers]);

  const handleCompleteInvestigation = useCallback(() => {
    if (!allEvidenceCorrect) return;
    const answers = Object.entries(evidenceAnswers).map(([id, data]) => `${id}:${data.value}`);
    completeTask("investigate", answers);
  }, [allEvidenceCorrect, evidenceAnswers, completeTask]);

  // ========== TASK 3: Locate ==========
  const handleCompleteLocate = useCallback(() => {
    const zoneStrings = flaggedZones.map((z) => `${z.file}:${z.startLine}-${z.endLine}:${z.kind}`);
    completeTask("locate", zoneStrings);
  }, [flaggedZones, completeTask]);

  // ========== TASK 4: Diagnose ==========
  const handleSubmitCause = useCallback(async () => {
    if (!selectedCause) return;

    const result = await validateDiagnosis(incident.slug, selectedCause);
    setCauseCorrect(result.correct);
    setCauseSubmitted(true);

    if (!result.correct) {
      setCauseFirstTry(false);
    }
  }, [incident.slug, selectedCause]);

  const handleCompleteDiagnose = useCallback(() => {
    if (!causeCorrect) return;
    completeTask("diagnose", selectedCause || "", causeCorrect, causeFirstTry);
  }, [causeCorrect, selectedCause, causeFirstTry, completeTask]);

  // ========== TASK 5: Fix (ONE attempt only) ==========
  const handleSubmitFix = useCallback(async () => {
    if (!selectedFix || fixSubmitted) return;

    const result = await validateFixChoice(incident.slug, selectedFix);
    setFixCorrect(result.correct);
    setFixSubmitted(true);

    // Record first try result
    setFixFirstTry(true);

    // Auto-complete since fix is one attempt only
    setTimeout(() => {
      completeTask("fix", selectedFix, result.correct, true);
    }, 1500);
  }, [incident.slug, selectedFix, fixSubmitted, completeTask]);

  // ========== TASK 6: Debrief ==========
  useEffect(() => {
    if (activeTask === "debrief" && !solutionData && !loadingSolution) {
      const fetchSolution = async () => {
        // Stop timer
        const durationSeconds = startTime
          ? Math.round((Date.now() - startTime) / 1000)
          : 0;
        setCompletionDuration(durationSeconds);

        // Save completion
        await saveIncidentCompletion({
          incidentId: incident.id,
          completedAt: new Date().toISOString(),
          durationSeconds,
          firstTryDiagnose: causeFirstTry && causeCorrect,
          firstTryFix: fixCorrect,
          flaggedLines: flaggedZones.map((z) => ({
            file: z.file,
            lineNumber: z.startLine,
          })),
        });

        setLoadingSolution(true);
        try {
          const [data, stats] = await Promise.all([
            getSolutionData(incident.slug),
            getIncidentBenchmarkStats(incident.id),
          ]);

          if (data) {
            setSolutionData(data as { solution: IncidentSolution; postMortem: IncidentPostMortem });
          }
          setBenchmarkStats(stats);
        } finally {
          setLoadingSolution(false);
        }
      };

      fetchSolution();
    }
  }, [activeTask, solutionData, loadingSolution, startTime, incident.id, incident.slug, causeFirstTry, causeCorrect, fixCorrect, flaggedZones]);

  // Pattern discovery — derived from incident postMortem
  useEffect(() => {
    if (activeTask === "debrief" && solutionData && !discoveredPattern) {
      const boldMatch = solutionData.postMortem.pattern.match(/\*\*([^*]+)\*\*/);
      const name = boldMatch
        ? boldMatch[1].trim()
        : solutionData.postMortem.pattern.split(/[.!?]/)[0].replace(/^This is (a|an) /, "").trim();

      const pattern: Pattern = {
        id: incident.slug, // Use slug as patternId for now
        name,
        description: solutionData.postMortem.pattern,
        tech: [], // Not available at client-side
        level: "senior", // Default, not critical for toast
        sourceIncident: {
          id: incident.id,
          slug: incident.slug,
          title: incident.title,
        },
      };

      setDiscoveredPattern(pattern);
      setShowDiscoveryToast(true);
    }
  }, [activeTask, solutionData, discoveredPattern, incident.id, incident.slug, incident.title]);

  // Reset function
  const resetIncident = useCallback(() => {
    setTasks({
      "incident-report": { status: "active" },
      investigate: { status: "future" },
      locate: { status: "future" },
      diagnose: { status: "future" },
      fix: { status: "future" },
      debrief: { status: "future" },
    });
    setSelectedHypothesis(null);
    setEvidenceAnswers({});
    setFlaggedZones([]);
    setSelectedFile(incident.files[0]?.path);
    setSelectedCause(null);
    setCauseSubmitted(false);
    setCauseCorrect(false);
    setCauseFirstTry(true);
    setChainOrder([]);
    setChainSubmitted(false);
    setChainCorrect(false);
    setSelectedFix(null);
    setFixSubmitted(false);
    setFixCorrect(false);
    setFixFirstTry(true);
    setTransferAnswer(null);
    setTransferSubmitted(false);
    setStartTime(null);
    setCompletionDuration(null);
    setSolutionData(null);
    setBenchmarkStats(null);
    setDiscoveredPattern(null);
    setShowDiscoveryToast(false);
    setMarkedComplete(false);
  }, [incident.files]);

  // Calculate stars at the end
  const stars = useMemo(() => {
    if (activeTask !== "debrief") return 0;
    const diagnoseFirstTry = tasks.diagnose.firstTry && tasks.diagnose.correct;
    const fixFirstTry = tasks.fix.firstTry && tasks.fix.correct;
    if (diagnoseFirstTry && fixFirstTry) return 3;
    if (diagnoseFirstTry || fixFirstTry) return 2;
    return 1;
  }, [activeTask, tasks]);

  const currentFile = incident.files.find((f) => f.path === selectedFile);

  return (
    <div className="space-y-4">
      {/* Task List */}
      <div className="space-y-2">
        {TASK_ORDER.map((taskId) => {
          const task = tasks[taskId];
          const isActive = task.status === "active";
          const isCompleted = task.status === "completed";
          const isFuture = task.status === "future";

          return (
            <div
              key={taskId}
              className={`rounded-xl border transition-all ${
                isActive
                  ? "border-primary bg-surface"
                  : isCompleted
                  ? "border-border-default bg-surface-muted"
                  : "border-border-default/50 bg-surface-muted/50"
              }`}
            >
              {/* Task Header */}
              <TaskHeader
                taskId={taskId}
                status={task.status}
                answer={task.answer}
                incident={incident}
                selectedHypothesis={selectedHypothesis}
                evidenceAnswers={evidenceAnswers}
                flaggedZones={flaggedZones}
                selectedCause={selectedCause}
                causeCorrect={causeCorrect}
                selectedFix={selectedFix}
                fixCorrect={fixCorrect}
              />

              {/* Active Task Content */}
              {isActive && (
                <div className="px-6 pb-6">
                  {taskId === "incident-report" && (
                    <IncidentReportTask
                      incident={incident}
                      selectedHypothesis={selectedHypothesis}
                      setSelectedHypothesis={setSelectedHypothesis}
                      onSubmit={handleSubmitHypothesis}
                    />
                  )}

                  {taskId === "investigate" && (
                    <InvestigateTask
                      incident={incident}
                      evidenceAnswers={evidenceAnswers}
                      onAnswer={handleEvidenceAnswer}
                      allCorrect={allEvidenceCorrect}
                      onComplete={handleCompleteInvestigation}
                      selectedFile={selectedFile}
                      setSelectedFile={setSelectedFile}
                      currentFile={currentFile}
                    />
                  )}

                  {taskId === "locate" && (
                    <LocateTask
                      incident={incident}
                      flaggedZones={flaggedZones}
                      setFlaggedZones={setFlaggedZones}
                      selectedFile={selectedFile}
                      setSelectedFile={setSelectedFile}
                      currentFile={currentFile}
                      onComplete={handleCompleteLocate}
                    />
                  )}

                  {taskId === "diagnose" && (
                    <DiagnoseTask
                      incident={incident}
                      selectedCause={selectedCause}
                      setSelectedCause={setSelectedCause}
                      causeSubmitted={causeSubmitted}
                      causeCorrect={causeCorrect}
                      onSubmit={handleSubmitCause}
                      onComplete={handleCompleteDiagnose}
                      causalChain={incident.causalChain}
                      chainOrder={chainOrder}
                      setChainOrder={setChainOrder}
                      chainSubmitted={chainSubmitted}
                      setChainSubmitted={setChainSubmitted}
                      chainCorrect={chainCorrect}
                      setChainCorrect={setChainCorrect}
                    />
                  )}

                  {taskId === "fix" && (
                    <FixTask
                      incident={incident}
                      selectedFix={selectedFix}
                      setSelectedFix={setSelectedFix}
                      fixSubmitted={fixSubmitted}
                      fixCorrect={fixCorrect}
                      onSubmit={handleSubmitFix}
                    />
                  )}

                  {taskId === "debrief" && (
                    <DebriefTask
                      incident={incident}
                      solutionData={solutionData}
                      loadingSolution={loadingSolution}
                      benchmarkStats={benchmarkStats}
                      completionDuration={completionDuration}
                      tasks={tasks}
                      flaggedZones={flaggedZones}
                      selectedHypothesis={selectedHypothesis}
                      transferAnswer={transferAnswer}
                      setTransferAnswer={setTransferAnswer}
                      transferSubmitted={transferSubmitted}
                      setTransferSubmitted={setTransferSubmitted}
                      stars={stars}
                      onReset={resetIncident}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Pattern Discovery Toast */}
      {showDiscoveryToast && discoveredPattern && (
        <PatternDiscoveryToast
          patterns={[discoveredPattern]}
          onClose={() => setShowDiscoveryToast(false)}
        />
      )}
    </div>
  );
}

// ============================================================================
// TASK HEADER COMPONENT
// ============================================================================

interface TaskHeaderProps {
  taskId: TaskId;
  status: TaskStatus;
  answer?: string | string[];
  incident: IncidentRunnerProps["incident"];
  selectedHypothesis: string | null;
  evidenceAnswers: Record<string, { value: string; correct: boolean | null; attempts: number }>;
  flaggedZones: FlaggedZone[];
  selectedCause: string | null;
  causeCorrect: boolean;
  selectedFix: string | null;
  fixCorrect: boolean;
}

function TaskHeader({
  taskId,
  status,
  answer,
  incident,
  selectedHypothesis,
  evidenceAnswers,
  flaggedZones,
  selectedCause,
  causeCorrect,
  selectedFix,
  fixCorrect,
}: TaskHeaderProps) {
  const isCompleted = status === "completed";
  const isFuture = status === "future";

  // Get summary for completed tasks
  const getSummary = (): string | null => {
    if (!isCompleted) return null;

    switch (taskId) {
      case "incident-report": {
        const hypothesis = incident.hypothesis.options.find((o) => o.id === selectedHypothesis);
        return hypothesis ? `Hypothesis: "${hypothesis.text.slice(0, 60)}..."` : null;
      }
      case "investigate": {
        const correctCount = Object.values(evidenceAnswers).filter((a) => a.correct).length;
        return `${correctCount}/${incident.evidenceQuestions.length} evidence questions`;
      }
      case "locate": {
        return `${flaggedZones.length} zone${flaggedZones.length !== 1 ? "s" : ""} flagged`;
      }
      case "diagnose": {
        return causeCorrect ? "Root cause identified" : "Diagnosis submitted";
      }
      case "fix": {
        return fixCorrect ? "Correct fix selected" : "Fix submitted";
      }
      default:
        return null;
    }
  };

  const summary = getSummary();

  return (
    <button
      className={`flex w-full items-center justify-between px-6 py-4 text-left ${
        isCompleted ? "cursor-default" : isFuture ? "cursor-not-allowed" : "cursor-default"
      }`}
      disabled={isFuture}
      tabIndex={0}
      aria-expanded={status === "active"}
    >
      <div className="flex items-center gap-3">
        {/* Status indicator */}
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
            isCompleted
              ? "bg-success text-white"
              : status === "active"
              ? "bg-primary text-on-primary"
              : "bg-surface-muted text-text-tertiary ring-1 ring-border-default"
          }`}
          aria-label={isCompleted ? "Completed" : status === "active" ? "Active" : "Not started"}
        >
          {isCompleted ? (
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            TASK_ORDER.indexOf(taskId) + 1
          )}
        </span>

        {/* Title */}
        <span
          className={`font-display text-base ${
            isFuture ? "text-text-tertiary" : "text-text-primary"
          }`}
        >
          {TASK_TITLES[taskId]}
        </span>

        {/* Summary for completed tasks */}
        {summary && (
          <span className="ml-2 text-sm text-text-secondary">
            {summary}
          </span>
        )}
      </div>
    </button>
  );
}

// ============================================================================
// TASK 1: INCIDENT REPORT
// ============================================================================

interface IncidentReportTaskProps {
  incident: IncidentRunnerProps["incident"];
  selectedHypothesis: string | null;
  setSelectedHypothesis: (id: string | null) => void;
  onSubmit: () => void;
}

function IncidentReportTask({
  incident,
  selectedHypothesis,
  setSelectedHypothesis,
  onSubmit,
}: IncidentReportTaskProps) {
  return (
    <div className="space-y-6">
      {/* Briefing */}
      <div className="space-y-4">
        {/* Severity + meta */}
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${
              incident.briefing.severity === "critical" ? "bg-danger-soft text-danger" : ""
            } ${incident.briefing.severity === "high" ? "bg-warning-soft text-warning" : ""} ${
              incident.briefing.severity === "medium" ? "bg-info-soft text-info" : ""
            } ${incident.briefing.severity === "low" ? "bg-surface-muted text-text-secondary" : ""}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                incident.briefing.severity === "critical" ? "bg-danger" : ""
              } ${incident.briefing.severity === "high" ? "bg-warning" : ""} ${
                incident.briefing.severity === "medium" ? "bg-info" : ""
              } ${incident.briefing.severity === "low" ? "bg-text-tertiary" : ""}`}
            />
            {incident.briefing.severity.charAt(0).toUpperCase() + incident.briefing.severity.slice(1)}
          </span>
          <span className="text-sm text-text-tertiary">
            Reported by {incident.briefing.reportedBy} · {incident.briefing.environment} · {incident.briefing.timeOfFirstReport}
          </span>
        </div>

        {/* Summary */}
        <p className="text-text-primary leading-relaxed">{incident.briefing.summary}</p>

        {/* Customer Reports */}
        <div>
          <h4 className="mb-2 text-sm font-medium text-text-secondary uppercase tracking-wide">
            Customer Reports
          </h4>
          <div className="space-y-2">
            {incident.briefing.customerReports.map((report, i) => (
              <div key={i} className="rounded-lg border-l-2 border-info bg-info-soft py-2 pl-3 pr-3">
                <p className="text-sm italic text-text-primary">{report}</p>
              </div>
            ))}
          </div>
        </div>

        {/* What We Know */}
        <div>
          <h4 className="mb-2 text-sm font-medium text-text-secondary uppercase tracking-wide">
            What We Know
          </h4>
          <ul className="space-y-1.5">
            {incident.briefing.whatWeKnow.map((fact, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                <span className="text-text-primary">{fact}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Hypothesis selection */}
      <div className="border-t border-border-default pt-6">
        <h4 className="mb-3 font-display text-base text-text-primary">
          {incident.hypothesis.question}
        </h4>
        <div className="space-y-2">
          {incident.hypothesis.options.map((option) => {
            const isSelected = selectedHypothesis === option.id;
            return (
              <button
                key={option.id}
                onClick={() => setSelectedHypothesis(option.id)}
                className={`w-full rounded-lg border p-3 text-left text-sm transition-all ${
                  isSelected
                    ? "border-primary ring-1 ring-primary"
                    : "border-border-default hover:border-border-strong"
                }`}
                aria-pressed={isSelected}
              >
                {option.text}
              </button>
            );
          })}
        </div>

        <Button onClick={onSubmit} disabled={!selectedHypothesis} className="mt-4 w-full">
          Commit and Start Investigation
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// TASK 2: INVESTIGATE
// ============================================================================

interface InvestigateTaskProps {
  incident: IncidentRunnerProps["incident"];
  evidenceAnswers: Record<string, { value: string; correct: boolean | null; attempts: number }>;
  onAnswer: (questionId: string, answer: string) => void;
  allCorrect: boolean;
  onComplete: () => void;
  selectedFile: string;
  setSelectedFile: (path: string) => void;
  currentFile: IncidentFile | undefined;
}

function InvestigateTask({
  incident,
  evidenceAnswers,
  onAnswer,
  allCorrect,
  onComplete,
  selectedFile,
  setSelectedFile,
  currentFile,
}: InvestigateTaskProps) {
  const [blameActiveForFile, setBlameActiveForFile] = useState<string | null>(null);

  // Build terminal commands
  const commits = incident.gitHistory.commits;
  const gitLogOutput = commits
    .map((c: GitCommit) => `${c.hash} ${c.message} (${c.author}, ${c.date})`)
    .join("\n");

  const terminalCommands: Record<string, { output: string; outputType?: "diff" | "log" | "blame" }> = {
    "git log": { output: gitLogOutput, outputType: "log" },
    "git log --oneline": {
      output: commits.map((c: GitCommit) => `${c.hash} ${c.message}`).join("\n"),
      outputType: "log",
    },
    [`git blame ${incident.files[0]?.path}`]: { output: incident.gitHistory.blame, outputType: "blame" },
  };

  // Add git blame for all files
  incident.files.forEach((file) => {
    terminalCommands[`git blame ${file.name}`] = { output: incident.gitHistory.blame, outputType: "blame" };
    terminalCommands[`git blame ${file.path}`] = { output: incident.gitHistory.blame, outputType: "blame" };
  });

  commits.forEach((commit: GitCommit) => {
    if (commit.diff) {
      terminalCommands[`git show ${commit.hash}`] = {
        output: `commit ${commit.hash}\nAuthor: ${commit.author}\nDate:   ${commit.date}\n\n    ${commit.message}\n\n${commit.diff}`,
        outputType: "diff",
      };
    }
  });

  const handleTerminalCommand = (command: string) => {
    const blameMatch = command.match(/^git blame\s+(.+)$/);
    if (blameMatch) {
      const targetFile = blameMatch[1].trim();
      const matchedFile = incident.files.find(
        (f) => f.name === targetFile || f.path === targetFile || f.path.endsWith(`/${targetFile}`)
      );
      if (matchedFile && incident.gitHistory.blameData?.[matchedFile.path]) {
        setBlameActiveForFile(matchedFile.path);
        setSelectedFile(matchedFile.path);
      }
    }
  };

  const currentBlameData = blameActiveForFile === currentFile?.path
    ? incident.gitHistory.blameData?.[currentFile.path]
    : undefined;

  return (
    <div className="space-y-4">
      {/* Materials: Code + Terminal */}
      <div className="space-y-3">
        {/* File tabs + viewer */}
        <div className="overflow-hidden rounded-lg border border-border-default">
          <div className="flex items-center gap-1 border-b border-border-default bg-surface-muted px-2">
            {incident.files.map((file) => {
              const hasBlame = blameActiveForFile === file.path;
              return (
                <button
                  key={file.path}
                  onClick={() => setSelectedFile(file.path)}
                  className={`flex items-center gap-2 border-b-2 px-3 py-2 font-mono text-xs transition-colors ${
                    selectedFile === file.path
                      ? "border-primary-accent text-text-primary"
                      : "border-transparent text-text-tertiary hover:text-text-secondary"
                  }`}
                >
                  <svg className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                  </svg>
                  {file.name}
                  {hasBlame && (
                    <span className="rounded bg-warning/20 px-1 py-0.5 text-[9px] font-medium text-warning">
                      BLAME
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {currentFile && (
            <CodeViewer
              code={currentFile.content}
              language={currentFile.language}
              blameData={currentBlameData}
            />
          )}
        </div>

        {/* Terminal */}
        <Terminal
          commands={terminalCommands}
          usage="git log, git show <hash>, git blame <file>"
          onCommandExecuted={handleTerminalCommand}
        />
      </div>

      {/* Evidence Questions */}
      <div className="border-t border-border-default pt-4">
        <h4 className="mb-3 font-display text-base text-text-primary">Evidence Questions</h4>
        <div className="space-y-3">
          {incident.evidenceQuestions.map((question) => {
            const answerState = evidenceAnswers[question.id];
            const isCorrect = answerState?.correct === true;
            const isWrong = answerState?.correct === false;

            return (
              <EvidenceQuestionInput
                key={question.id}
                question={question}
                value={answerState?.value || ""}
                isCorrect={isCorrect}
                isWrong={isWrong}
                onSubmit={(answer) => onAnswer(question.id, answer)}
              />
            );
          })}
        </div>

        <Button onClick={onComplete} disabled={!allCorrect} className="mt-4 w-full">
          Continue to Locate
        </Button>
      </div>
    </div>
  );
}

interface EvidenceQuestionInputProps {
  question: EvidenceQuestion;
  value: string;
  isCorrect: boolean;
  isWrong: boolean;
  onSubmit: (answer: string) => void;
}

function EvidenceQuestionInput({ question, value, isCorrect, isWrong, onSubmit }: EvidenceQuestionInputProps) {
  const [inputValue, setInputValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isCorrect) {
      onSubmit(inputValue.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label className="block text-sm text-text-primary">{question.question}</label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isCorrect}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm ${
            isCorrect
              ? "border-success bg-success-soft text-success"
              : isWrong
              ? "border-warning bg-warning-soft"
              : "border-border-default bg-surface"
          }`}
          placeholder="Type your answer..."
        />
        {!isCorrect && (
          <Button type="submit" size="sm" disabled={!inputValue.trim()}>
            Check
          </Button>
        )}
      </div>
      {isWrong && !isCorrect && (
        <p className="text-xs text-warning">Not quite. Try again.</p>
      )}
      {isCorrect && (
        <p className="text-xs text-success">Correct.</p>
      )}
    </form>
  );
}

// ============================================================================
// TASK 3: LOCATE (Block and Junction selection)
// ============================================================================

interface LocateTaskProps {
  incident: IncidentRunnerProps["incident"];
  flaggedZones: FlaggedZone[];
  setFlaggedZones: React.Dispatch<React.SetStateAction<FlaggedZone[]>>;
  selectedFile: string;
  setSelectedFile: (path: string) => void;
  currentFile: IncidentFile | undefined;
  onComplete: () => void;
}

function LocateTask({
  incident,
  flaggedZones,
  setFlaggedZones,
  selectedFile,
  setSelectedFile,
  currentFile,
  onComplete,
}: LocateTaskProps) {
  const maxFlags = incident.maxFlags;

  // Check if current incident zones are all mode: "code"
  const isCodeMode = incident.investigationZones.every((z) => z.mode === "code");

  if (!isCodeMode) {
    // Fallback for non-code modes
    return (
      <div className="rounded-lg border border-warning/30 bg-warning-soft p-4">
        <p className="text-sm text-warning">
          This incident uses a locate mode that is not yet supported in this interface.
          The investigation zones use mode: {incident.investigationZones[0]?.mode || "unknown"}.
        </p>
        <Button onClick={onComplete} className="mt-4">
          Skip to Diagnose
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-text-secondary">
        Click on code blocks or the spaces between lines to mark where you think the bug lives.
        You can flag up to {maxFlags} zone{maxFlags !== 1 ? "s" : ""}.
      </p>

      {/* Flagged zones summary */}
      {flaggedZones.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {flaggedZones.map((zone, i) => {
            const fileName = zone.file.split("/").pop() || zone.file;
            return (
              <div
                key={i}
                className="flex items-center gap-1.5 rounded-md border border-flag-suspect-line/30 bg-flag-suspect-bg px-2 py-1"
              >
                <span className="font-mono text-xs text-flag-suspect-line">
                  {fileName}:{zone.startLine}-{zone.endLine} ({zone.kind})
                </span>
                <button
                  onClick={() => setFlaggedZones((prev) => prev.filter((_, idx) => idx !== i))}
                  className="rounded p-0.5 text-flag-suspect-line/70 transition-colors hover:bg-flag-suspect-bg hover:text-flag-suspect-line"
                  aria-label="Remove flag"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
          <span className="text-xs text-text-tertiary">
            ({flaggedZones.length}/{maxFlags})
          </span>
        </div>
      )}

      {/* File tabs + code viewer with block selection */}
      <div className="overflow-hidden rounded-lg border border-border-default">
        <div className="flex items-center gap-1 border-b border-border-default bg-surface-muted px-2">
          {incident.files.map((file) => {
            const fileFlagCount = flaggedZones.filter((z) => z.file === file.path).length;
            return (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file.path)}
                className={`flex items-center gap-2 border-b-2 px-3 py-2 font-mono text-xs transition-colors ${
                  selectedFile === file.path
                    ? "border-primary-accent text-text-primary"
                    : "border-transparent text-text-tertiary hover:text-text-secondary"
                }`}
              >
                <svg className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                </svg>
                {file.name}
                {fileFlagCount > 0 && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-flag-suspect-line text-[10px] font-semibold text-white">
                    {fileFlagCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {currentFile && (
          <BlockSelectionCodeViewer
            code={currentFile.content}
            language={currentFile.language}
            filePath={currentFile.path}
            flaggedZones={flaggedZones}
            setFlaggedZones={setFlaggedZones}
            maxFlags={maxFlags}
          />
        )}
      </div>

      <Button onClick={onComplete} disabled={flaggedZones.length === 0} className="w-full">
        Continue to Diagnose
      </Button>
    </div>
  );
}

// ============================================================================
// TASK 4: DIAGNOSE
// ============================================================================

interface DiagnoseTaskProps {
  incident: IncidentRunnerProps["incident"];
  selectedCause: string | null;
  setSelectedCause: (id: string | null) => void;
  causeSubmitted: boolean;
  causeCorrect: boolean;
  onSubmit: () => void;
  onComplete: () => void;
  causalChain?: CausalChain;
  chainOrder: string[];
  setChainOrder: React.Dispatch<React.SetStateAction<string[]>>;
  chainSubmitted: boolean;
  setChainSubmitted: React.Dispatch<React.SetStateAction<boolean>>;
  chainCorrect: boolean;
  setChainCorrect: React.Dispatch<React.SetStateAction<boolean>>;
}

function DiagnoseTask({
  incident,
  selectedCause,
  setSelectedCause,
  causeSubmitted,
  causeCorrect,
  onSubmit,
  onComplete,
  causalChain,
  chainOrder,
  setChainOrder,
  chainSubmitted,
  setChainSubmitted,
  chainCorrect,
  setChainCorrect,
}: DiagnoseTaskProps) {
  return (
    <div className="space-y-6">
      {/* Root cause MCQ */}
      <div>
        <h4 className="mb-3 font-display text-base text-text-primary">
          {incident.rootCause.question}
        </h4>
        <div className="space-y-2">
          {incident.rootCause.options.map((option) => {
            const isSelected = selectedCause === option.id;
            const isCorrect = causeSubmitted && isSelected && causeCorrect;
            const isWrong = causeSubmitted && isSelected && !causeCorrect;

            return (
              <button
                key={option.id}
                onClick={() => !causeCorrect && setSelectedCause(option.id)}
                disabled={causeCorrect}
                className={`w-full rounded-lg border p-3 text-left text-sm transition-all ${
                  isCorrect ? "border-success bg-success-soft" : ""
                } ${isWrong ? "border-warning bg-warning-soft" : ""} ${
                  isSelected && !causeCorrect ? "border-primary ring-1 ring-primary" : ""
                } ${!isSelected && !causeCorrect ? "border-border-default hover:border-border-strong" : ""} ${
                  causeCorrect && !isSelected ? "border-border-default opacity-50" : ""
                }`}
                aria-pressed={isSelected}
              >
                {option.text}
              </button>
            );
          })}
        </div>

        {!causeCorrect && (
          <Button onClick={onSubmit} disabled={!selectedCause} className="mt-4 w-full">
            Confirm Diagnosis
          </Button>
        )}
        {causeSubmitted && !causeCorrect && (
          <div className="mt-2 rounded-lg border border-warning/30 bg-warning-soft p-3">
            <p className="text-sm text-warning">Not quite. Try a different answer.</p>
          </div>
        )}
      </div>

      {/* Causal chain ordering (optional) */}
      {causeCorrect && causalChain && (
        <CausalChainOrdering
          causalChain={causalChain}
          chainOrder={chainOrder}
          setChainOrder={setChainOrder}
          chainSubmitted={chainSubmitted}
          setChainSubmitted={setChainSubmitted}
          chainCorrect={chainCorrect}
          setChainCorrect={setChainCorrect}
        />
      )}

      {/* Continue button */}
      {causeCorrect && (
        <Button onClick={onComplete} className="w-full">
          Continue to Fix
        </Button>
      )}
    </div>
  );
}

interface CausalChainOrderingProps {
  causalChain: CausalChain;
  chainOrder: string[];
  setChainOrder: React.Dispatch<React.SetStateAction<string[]>>;
  chainSubmitted: boolean;
  setChainSubmitted: React.Dispatch<React.SetStateAction<boolean>>;
  chainCorrect: boolean;
  setChainCorrect: React.Dispatch<React.SetStateAction<boolean>>;
}

function CausalChainOrdering({
  causalChain,
  chainOrder,
  setChainOrder,
  chainSubmitted,
  setChainSubmitted,
  chainCorrect,
  setChainCorrect,
}: CausalChainOrderingProps) {
  // Combine links and distractors, shuffle once
  const allItems = useMemo(() => {
    const items = [...causalChain.links, ...causalChain.distractors];
    // Simple shuffle
    return items.sort(() => Math.random() - 0.5);
  }, [causalChain]);

  const handleItemClick = (item: string) => {
    if (chainSubmitted) return;

    setChainOrder((prev) => {
      if (prev.includes(item)) {
        return prev.filter((i) => i !== item);
      }
      return [...prev, item];
    });
  };

  const handleSubmit = () => {
    // Check if order matches causalChain.links exactly
    const isCorrect =
      chainOrder.length === causalChain.links.length &&
      chainOrder.every((item, i) => item === causalChain.links[i]);
    setChainCorrect(isCorrect);
    setChainSubmitted(true);
  };

  return (
    <div className="border-t border-border-default pt-6">
      <h4 className="mb-3 font-display text-base text-text-primary">
        Order the Causal Chain
      </h4>
      <p className="mb-3 text-sm text-text-secondary">
        Select the events in the order they occur to cause the bug. Some items are distractors.
      </p>

      {/* Available items */}
      <div className="mb-4 space-y-2">
        {allItems.map((item, i) => {
          const orderIndex = chainOrder.indexOf(item);
          const isSelected = orderIndex >= 0;

          return (
            <button
              key={i}
              onClick={() => handleItemClick(item)}
              disabled={chainSubmitted}
              className={`w-full rounded-lg border p-3 text-left text-sm transition-all ${
                isSelected
                  ? "border-primary bg-primary-soft"
                  : "border-border-default hover:border-border-strong"
              } ${chainSubmitted ? "opacity-60" : ""}`}
            >
              <div className="flex items-center gap-3">
                {isSelected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-on-primary">
                    {orderIndex + 1}
                  </span>
                )}
                <span>{item}</span>
              </div>
            </button>
          );
        })}
      </div>

      {!chainSubmitted ? (
        <Button
          onClick={handleSubmit}
          disabled={chainOrder.length === 0}
          variant="secondary"
          className="w-full"
        >
          Check Chain Order
        </Button>
      ) : (
        <div
          className={`rounded-lg border p-3 ${
            chainCorrect ? "border-success/30 bg-success-soft" : "border-warning/30 bg-warning-soft"
          }`}
        >
          <p className={`text-sm ${chainCorrect ? "text-success" : "text-warning"}`}>
            {chainCorrect
              ? "Correct causal chain."
              : "The order is not quite right, but you can continue."}
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// TASK 5: FIX (ONE attempt only)
// ============================================================================

interface FixTaskProps {
  incident: IncidentRunnerProps["incident"];
  selectedFix: string | null;
  setSelectedFix: (id: string | null) => void;
  fixSubmitted: boolean;
  fixCorrect: boolean;
  onSubmit: () => void;
}

function FixTask({
  incident,
  selectedFix,
  setSelectedFix,
  fixSubmitted,
  fixCorrect,
  onSubmit,
}: FixTaskProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-warning/30 bg-warning-soft p-3">
        <p className="text-sm text-warning font-medium">
          One attempt only. This is a judgment call, not a search. Choose carefully.
        </p>
      </div>

      <h4 className="font-display text-base text-text-primary">
        {incident.fixChoice.question}
      </h4>

      <div className="space-y-3">
        {incident.fixChoice.options.map((choice) => {
          const isSelected = selectedFix === choice.id;
          const isCorrect = fixSubmitted && isSelected && fixCorrect;
          const isWrong = fixSubmitted && isSelected && !fixCorrect;

          return (
            <button
              key={choice.id}
              onClick={() => !fixSubmitted && setSelectedFix(choice.id)}
              disabled={fixSubmitted}
              className={`w-full rounded-lg border text-left transition-all ${
                isCorrect ? "border-success bg-success-soft" : ""
              } ${isWrong ? "border-danger bg-danger-soft" : ""} ${
                isSelected && !fixSubmitted ? "border-primary ring-1 ring-primary" : ""
              } ${!isSelected && !fixSubmitted ? "border-border-default hover:border-border-strong" : ""} ${
                fixSubmitted && !isSelected ? "border-border-default opacity-50" : ""
              }`}
              aria-pressed={isSelected}
            >
              <div className="p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs ${
                      isCorrect ? "bg-success text-white" : ""
                    } ${isWrong ? "bg-danger text-white" : ""} ${
                      !fixSubmitted ? "bg-surface-muted text-text-secondary" : ""
                    } ${fixSubmitted && !isSelected ? "bg-surface-muted text-text-tertiary" : ""}`}
                  >
                    {choice.label}
                  </span>
                  {fixSubmitted && isCorrect && <span className="text-xs text-success">Correct</span>}
                  {fixSubmitted && isWrong && <span className="text-xs text-danger">Wrong</span>}
                </div>
                <pre className="overflow-x-auto rounded-md bg-surface-muted p-3 font-mono text-xs leading-relaxed">
                  {choice.diff.split("\n").map((line, i) => {
                    let className = "text-text-secondary";
                    if (line.startsWith("+") && !line.startsWith("+++")) {
                      className = "text-success";
                    } else if (line.startsWith("-") && !line.startsWith("---")) {
                      className = "text-danger";
                    } else if (line.startsWith("@@")) {
                      className = "text-info";
                    }
                    return (
                      <div key={i} className={className}>
                        {line || " "}
                      </div>
                    );
                  })}
                </pre>
              </div>
            </button>
          );
        })}
      </div>

      {!fixSubmitted && (
        <Button onClick={onSubmit} disabled={!selectedFix} className="w-full">
          Apply Fix
        </Button>
      )}

      {fixSubmitted && (
        <div
          className={`rounded-lg border p-3 ${
            fixCorrect ? "border-success/30 bg-success-soft" : "border-danger/30 bg-danger-soft"
          }`}
        >
          <p className={`text-sm ${fixCorrect ? "text-success" : "text-danger"}`}>
            {fixCorrect
              ? "Correct fix selected. Proceeding to debrief..."
              : "That fix would not solve the problem. The debrief will explain why."}
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// TASK 6: DEBRIEF
// ============================================================================

interface DebriefTaskProps {
  incident: IncidentRunnerProps["incident"];
  solutionData: { solution: IncidentSolution; postMortem: IncidentPostMortem } | null;
  loadingSolution: boolean;
  benchmarkStats: BenchmarkStats | null;
  completionDuration: number | null;
  tasks: Record<TaskId, TaskState>;
  flaggedZones: FlaggedZone[];
  selectedHypothesis: string | null;
  transferAnswer: number | null;
  setTransferAnswer: (idx: number | null) => void;
  transferSubmitted: boolean;
  setTransferSubmitted: (submitted: boolean) => void;
  stars: number;
  onReset: () => void;
}

function DebriefTask({
  incident,
  solutionData,
  loadingSolution,
  benchmarkStats,
  completionDuration,
  tasks,
  flaggedZones,
  selectedHypothesis,
  transferAnswer,
  setTransferAnswer,
  transferSubmitted,
  setTransferSubmitted,
  stars,
  onReset,
}: DebriefTaskProps) {
  if (loadingSolution) {
    return (
      <div className="py-12 text-center">
        <p className="text-text-tertiary">Loading debrief...</p>
      </div>
    );
  }

  if (!solutionData) {
    return (
      <div className="py-12 text-center">
        <p className="text-text-tertiary">Unable to load debrief data.</p>
      </div>
    );
  }

  const userFirstTryDiagnose = tasks.diagnose.firstTry && tasks.diagnose.correct;
  const userFirstTryFix = tasks.fix.firstTry && tasks.fix.correct;

  return (
    <div className="space-y-6">
      {/* Stars display */}
      <div className="flex items-center justify-center gap-1">
        {[1, 2, 3].map((n) => (
          <svg
            key={n}
            className={`h-8 w-8 ${n <= stars ? "text-warning" : "text-text-tertiary/30"}`}
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        ))}
      </div>
      <p className="text-center text-sm text-text-secondary">
        {stars === 3 && "Both diagnosis and fix correct on first try."}
        {stars === 2 && "One of diagnosis or fix correct on first try."}
        {stars === 1 && "Completed."}
      </p>

      {/* Benchmark comparison */}
      <SeniorBenchmark
        userDurationSeconds={completionDuration ?? 0}
        userFirstTryDiagnose={userFirstTryDiagnose || false}
        userFirstTryFix={userFirstTryFix || false}
        benchmarkStats={benchmarkStats}
      />

      {/* Your Run Analysis */}
      <YourRunAnalysis
        flaggedZones={flaggedZones}
        investigationZones={incident.investigationZones}
        solutionData={solutionData}
      />

      {/* Hypothesis debrief */}
      {(() => {
        const selectedOption = incident.hypothesis.options.find((o) => o.id === selectedHypothesis);
        const correctOption = incident.hypothesis.options.find((o) =>
          o.hypothesisDebrief.toLowerCase().startsWith("correct")
        );
        const wasCorrect = selectedHypothesis === correctOption?.id;

        return (
          <Card>
            <h3 className="mb-3 font-display text-lg text-text-primary">Your Hypothesis</h3>
            <p className="mb-2 text-sm text-text-secondary">
              {selectedOption?.text || "No hypothesis selected"}
            </p>
            <div
              className={`rounded-lg border p-3 ${
                wasCorrect ? "border-success/20 bg-success-soft" : "border-warning/20 bg-warning-soft"
              }`}
            >
              <p className="text-sm text-text-secondary">{selectedOption?.hypothesisDebrief}</p>
            </div>
          </Card>
        );
      })()}

      {/* Solution */}
      <Card className="border-success/20">
        <h3 className="mb-4 font-display text-xl text-text-primary">Solution</h3>
        <div className="space-y-6">
          <div>
            <h4 className="mb-2 text-sm font-medium text-success">Root cause</h4>
            <Markdown>{solutionData.solution.rootCause}</Markdown>
          </div>
          <div>
            <h4 className="mb-2 text-sm font-medium text-success">Explanation</h4>
            <Markdown>{solutionData.solution.explanation}</Markdown>
          </div>

          {/* Code comparison */}
          <div>
            <h4 className="mb-3 text-sm font-medium text-success">Code Comparison</h4>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-danger-soft text-xs text-danger">
                    X
                  </span>
                  <span className="text-sm font-medium text-danger">Before (buggy)</span>
                </div>
                <CodeBlock code={solutionData.solution.before} language="typescript" />
              </div>
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-xs text-success">
                    V
                  </span>
                  <span className="text-sm font-medium text-success">After (fixed)</span>
                </div>
                <CodeBlock code={solutionData.solution.after} language="typescript" />
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* The Pattern */}
      <Card>
        <h3 className="mb-4 font-display text-xl text-text-primary">The Pattern</h3>
        <Markdown>{solutionData.postMortem.pattern}</Markdown>
      </Card>

      {/* What You Could Have Noticed */}
      <Card>
        <h3 className="mb-4 font-display text-xl text-text-primary">What You Could Have Noticed</h3>
        <ul className="space-y-3">
          {solutionData.postMortem.whatYouCouldHaveNoticed.map((notice, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-info-soft text-xs text-info">
                {i + 1}
              </span>
              <Markdown>{notice}</Markdown>
            </li>
          ))}
        </ul>
      </Card>

      {/* Transfer Check */}
      {solutionData.postMortem.transferCheck && (
        <Card className="border-primary-accent">
          <h3 className="mb-4 font-display text-xl text-text-primary">Transfer Check</h3>
          <p className="mb-4 text-sm text-text-secondary">
            {solutionData.postMortem.transferCheck.question}
          </p>
          <CodeBlock
            code={solutionData.postMortem.transferCheck.code}
            language={solutionData.postMortem.transferCheck.language}
          />
          <div className="mt-4 space-y-2">
            {solutionData.postMortem.transferCheck.options.map((option, idx) => {
              const isSelected = transferAnswer === idx;
              const isCorrect = transferSubmitted && idx === solutionData.postMortem.transferCheck.correctIndex;
              const isWrong =
                transferSubmitted && isSelected && idx !== solutionData.postMortem.transferCheck.correctIndex;

              return (
                <button
                  key={idx}
                  onClick={() => !transferSubmitted && setTransferAnswer(idx)}
                  disabled={transferSubmitted}
                  className={`w-full rounded-lg border p-3 text-left text-sm transition-all ${
                    isCorrect ? "border-success bg-success-soft" : ""
                  } ${isWrong ? "border-danger bg-danger-soft" : ""} ${
                    isSelected && !transferSubmitted ? "border-primary ring-1 ring-primary" : ""
                  } ${!isSelected && !transferSubmitted ? "border-border-default hover:border-border-strong" : ""} ${
                    transferSubmitted && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {!transferSubmitted ? (
            <Button
              onClick={() => setTransferSubmitted(true)}
              disabled={transferAnswer === null}
              className="mt-4 w-full"
            >
              Check Answer
            </Button>
          ) : (
            <div className="mt-4 rounded-lg border border-border-default bg-surface-muted p-3">
              <p className="text-sm text-text-secondary">
                {solutionData.postMortem.transferCheck.explanation}
              </p>
            </div>
          )}
        </Card>
      )}

      {/* Why Plausible Fixes Fail */}
      <Card>
        <h3 className="mb-4 font-display text-xl text-text-primary">Why Plausible Fixes Fail</h3>
        <div className="space-y-4">
          {solutionData.postMortem.whyPlausibleFixesFail.map((fix, i) => (
            <details key={i} open={i === 0}>
              <summary className="cursor-pointer rounded-lg border border-border-default bg-surface-muted p-4">
                <span className="font-medium text-text-primary">{fix.option}</span>
              </summary>
              <div className="mt-2 rounded-b-lg border border-t-0 border-border-default bg-surface p-4">
                <p className="text-sm text-text-secondary">{fix.reason}</p>
              </div>
            </details>
          ))}
        </div>
      </Card>

      {/* Actions */}
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-4">
          <Button variant="secondary" onClick={onReset}>
            Try Again
          </Button>
          <Link href="/warroom">
            <Button variant="ghost">Back to War Room</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUPPORTING COMPONENTS
// ============================================================================

/**
 * Senior Benchmarking Dashboard
 */
function SeniorBenchmark({
  userDurationSeconds,
  userFirstTryDiagnose,
  userFirstTryFix,
  benchmarkStats,
}: {
  userDurationSeconds: number;
  userFirstTryDiagnose: boolean;
  userFirstTryFix: boolean;
  benchmarkStats: BenchmarkStats | null;
}) {
  const stats = benchmarkStats ?? {
    avgDurationSeconds: 19 * 60,
    diagnoseSuccessRate: 65,
    fixSuccessRate: 48,
    totalRuns: 42,
  };

  const isFaster = userDurationSeconds < stats.avgDurationSeconds;

  return (
    <div className="rounded-xl border border-border-default bg-surface p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-lg text-text-primary">Senior Benchmark</h3>
        <span className="text-xs text-text-tertiary">Based on {stats.totalRuns} runs</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border-default bg-surface-muted p-4">
          <div className="mb-2 text-sm text-text-secondary">Time</div>
          <div className={`text-2xl font-semibold ${isFaster ? "text-success" : "text-text-primary"}`}>
            {formatDuration(userDurationSeconds)}
          </div>
          <div className="mt-1 text-xs text-text-tertiary">
            Avg: {formatDuration(stats.avgDurationSeconds)}
          </div>
        </div>

        <div className="rounded-lg border border-border-default bg-surface-muted p-4">
          <div className="mb-2 text-sm text-text-secondary">Diagnosis</div>
          <div className={`text-2xl font-semibold ${userFirstTryDiagnose ? "text-success" : "text-danger"}`}>
            {userFirstTryDiagnose ? "First Try" : "Missed"}
          </div>
          <div className="mt-1 text-xs text-text-tertiary">{stats.diagnoseSuccessRate}% first-try rate</div>
        </div>

        <div className="rounded-lg border border-border-default bg-surface-muted p-4">
          <div className="mb-2 text-sm text-text-secondary">Fix</div>
          <div className={`text-2xl font-semibold ${userFirstTryFix ? "text-success" : "text-danger"}`}>
            {userFirstTryFix ? "First Try" : "Missed"}
          </div>
          <div className="mt-1 text-xs text-text-tertiary">{stats.fixSuccessRate}% first-try rate</div>
        </div>
      </div>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

/**
 * Your Run Analysis — hit / near miss / red herring
 */
function YourRunAnalysis({
  flaggedZones,
  investigationZones,
  solutionData,
}: {
  flaggedZones: FlaggedZone[];
  investigationZones: InvestigationZone[];
  solutionData: { solution: IncidentSolution; postMortem: IncidentPostMortem };
}) {
  // Classify each flagged zone
  const classifyZone = (flagged: FlaggedZone): "hit" | "near-miss" | "red-herring" => {
    for (const zone of investigationZones) {
      if (zone.mode !== "code" || !zone.file) continue;
      const target = zone.target as { mode: "code"; startLine: number; endLine: number };

      // Check if flagged zone overlaps with investigation zone
      if (
        flagged.file === zone.file &&
        flagged.startLine <= target.endLine &&
        flagged.endLine >= target.startLine
      ) {
        // Overlaps — check kind
        if (flagged.kind === zone.kind) {
          return "hit";
        } else {
          return "near-miss";
        }
      }
    }
    return "red-herring";
  };

  // Count hits for summary
  const classifications = flaggedZones.map(classifyZone);
  const hitCount = classifications.filter((c) => c === "hit").length;
  const nearMissCount = classifications.filter((c) => c === "near-miss").length;

  if (flaggedZones.length === 0) {
    return (
      <Card>
        <h3 className="mb-3 font-display text-lg text-text-primary">Your Investigation</h3>
        <p className="text-sm text-text-tertiary">You did not flag any zones during the locate phase.</p>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="mb-4 font-display text-lg text-text-primary">Your Investigation</h3>

      {/* Summary */}
      <div className="mb-4 rounded-lg border border-border-default bg-surface-muted p-3">
        <p className="text-sm text-text-secondary">
          {hitCount > 0 && (
            <>
              <span className="text-success font-medium">{hitCount} hit{hitCount !== 1 ? "s" : ""}</span>
              {" - "}
            </>
          )}
          {nearMissCount > 0 && (
            <>
              <span className="text-warning font-medium">{nearMissCount} near miss{nearMissCount !== 1 ? "es" : ""}</span>
              {" - "}
            </>
          )}
          {hitCount === 0 && nearMissCount === 0 ? (
            "Your flags did not overlap with the actual bug locations."
          ) : hitCount > 0 ? (
            "You isolated the bug zone before formulating the formal diagnosis."
          ) : (
            "Close, but the classification matters for understanding the mechanism."
          )}
        </p>
      </div>

      <div className="space-y-3">
        {flaggedZones.map((zone, i) => {
          const classification = classifyZone(zone);
          const fileName = zone.file.split("/").pop() || zone.file;

          // Find the matching investigation zone for context
          const matchingZone = investigationZones.find((iz) => {
            if (iz.mode !== "code" || !iz.file) return false;
            const target = iz.target as { mode: "code"; startLine: number; endLine: number };
            return (
              zone.file === iz.file &&
              zone.startLine <= target.endLine &&
              zone.endLine >= target.startLine
            );
          });

          return (
            <div
              key={i}
              className={`rounded-lg border p-3 ${
                classification === "hit"
                  ? "border-outcome-hit-text/30 bg-outcome-hit-bg"
                  : classification === "near-miss"
                  ? "border-outcome-near-text/30 bg-outcome-near-bg"
                  : "border-border-default bg-outcome-herring-bg"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-text-primary">
                  {fileName}:{zone.startLine}-{zone.endLine}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-medium ${
                    classification === "hit"
                      ? "bg-outcome-hit-text/10 text-outcome-hit-text"
                      : classification === "near-miss"
                      ? "bg-outcome-near-text/10 text-outcome-near-text"
                      : "bg-surface-muted text-outcome-herring-text"
                  }`}
                >
                  {classification === "hit" && "Hit"}
                  {classification === "near-miss" && "Near Miss"}
                  {classification === "red-herring" && "Red Herring"}
                </span>
              </div>

              <div className="mt-1 text-xs text-text-tertiary">
                You marked this as: <span className="font-medium">{zone.kind === "missing" ? "missing code" : "wrong code"}</span>
              </div>

              {classification === "hit" && (
                <p className="mt-2 text-sm text-outcome-hit-text">
                  Correct location and classification. This zone contains the bug.
                </p>
              )}

              {classification === "near-miss" && matchingZone && (
                <p className="mt-2 text-sm text-outcome-near-text">
                  Your instinct was right: the bug is in this area. But the problem was{" "}
                  <span className="font-medium">
                    {matchingZone.kind === "missing" ? "missing code" : "wrong code"}
                  </span>
                  , not{" "}
                  <span className="font-medium">
                    {zone.kind === "missing" ? "missing code" : "wrong code"}
                  </span>
                  . {matchingZone.kind === "missing"
                    ? "The existing code is correct; something is absent that should be there."
                    : "The code is present but doing the wrong thing; nothing is missing."}
                </p>
              )}

              {classification === "red-herring" && (
                <p className="mt-2 text-sm text-outcome-herring-text">
                  This code looked relevant but was not the source of the bug.
                  Review the materials again: what evidence ruled this area out?
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/**
 * Code Viewer (read-only, with optional blame)
 */
function CodeViewer({
  code,
  language,
  blameData,
}: {
  code: string;
  language: string;
  blameData?: BlameLineInfo[];
}) {
  const lines = code.split("\n");
  const prismLang = language === "typescript" ? "tsx" : language;
  const grammar = Prism.languages[prismLang] || Prism.languages.javascript;

  const highlightedLines = useMemo(() => {
    return lines.map((line) => {
      if (!line.trim()) return "";
      return Prism.highlight(line, grammar, prismLang);
    });
  }, [lines, grammar, prismLang]);

  const isRecentChange = (date: string): boolean => {
    const match = date.match(/^(\d+)d/);
    if (match) {
      const days = parseInt(match[1], 10);
      return days <= 10;
    }
    return false;
  };

  return (
    <div className="overflow-x-auto bg-terminal-bg">
      <pre className="p-4">
        <code className={`language-${prismLang}`}>
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const blame = blameData?.[idx];
            const isRecent = blame && isRecentChange(blame.date);

            return (
              <div key={lineNum} className="flex">
                <span className="w-10 shrink-0 select-none pr-2 text-right font-mono text-xs text-text-tertiary">
                  {lineNum}
                </span>

                {blameData && (
                  <span
                    className={`w-44 shrink-0 select-none overflow-hidden text-ellipsis whitespace-nowrap border-r border-white/5 pr-3 font-mono text-[10px] ${
                      isRecent ? "text-warning/80" : "text-text-tertiary/50"
                    }`}
                    title={blame ? `${blame.hash} - ${blame.author} - ${blame.date}` : undefined}
                  >
                    {blame ? (
                      <>
                        <span className={isRecent ? "text-warning" : "text-text-tertiary/60"}>
                          {blame.hash}
                        </span>
                        <span className="mx-1">-</span>
                        <span>{blame.author}</span>
                        <span className="mx-1">-</span>
                        <span className={isRecent ? "font-medium" : ""}>{blame.date}</span>
                      </>
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </span>
                )}

                <span
                  className="flex-1 font-mono text-sm whitespace-pre pl-2"
                  dangerouslySetInnerHTML={{
                    __html: highlightedLines[idx] || (line ? escapeHtml(line) : " "),
                  }}
                />
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

/**
 * Block Selection Code Viewer — for Task 3 (Locate)
 * Allows selecting blocks (statement/scope) and junctions (spaces between lines)
 */
function BlockSelectionCodeViewer({
  code,
  language,
  filePath,
  flaggedZones,
  setFlaggedZones,
  maxFlags,
}: {
  code: string;
  language: string;
  filePath: string;
  flaggedZones: FlaggedZone[];
  setFlaggedZones: React.Dispatch<React.SetStateAction<FlaggedZone[]>>;
  maxFlags: number;
}) {
  const lines = code.split("\n");
  const prismLang = language === "typescript" ? "tsx" : language;
  const grammar = Prism.languages[prismLang] || Prism.languages.javascript;
  const [focusedLine, setFocusedLine] = useState<number | null>(null);

  const highlightedLines = useMemo(() => {
    return lines.map((line) => {
      if (!line.trim()) return "";
      return Prism.highlight(line, grammar, prismLang);
    });
  }, [lines, grammar, prismLang]);

  // Detect block boundaries — looks for enclosing scope (useEffect, function, callback, etc.)
  const getBlockBounds = (lineNumber: number): { start: number; end: number } => {
    const targetLine = lines[lineNumber - 1] || "";

    // Patterns that indicate the START of a block we want to capture
    const blockPatterns = [
      /^\s*(useEffect|useState|useMemo|useCallback|useRef)\s*\(/,
      /^\s*(const|let|var)\s+\w+\s*=\s*(async\s*)?\(/,
      /^\s*(const|let|var)\s+\w+\s*=\s*(async\s*)?function/,
      /^\s*(async\s+)?function\s+\w+/,
      /^\s*(if|for|while|switch)\s*\(/,
      /^\s*try\s*\{/,
    ];

    // Check if current line starts a recognizable block
    const startsBlock = blockPatterns.some(p => p.test(targetLine));

    if (startsBlock || targetLine.includes("{")) {
      let braceCount = 0;
      let foundFirstBrace = false;
      let start = lineNumber;
      let end = lineNumber;

      for (let i = lineNumber - 1; i < lines.length; i++) {
        const line = lines[i];
        for (const char of line) {
          if (char === "{") {
            braceCount++;
            foundFirstBrace = true;
          }
          if (char === "}") {
            braceCount--;
          }
        }
        if (foundFirstBrace && braceCount === 0) {
          end = i + 1;
          break;
        }
      }

      // Only return multi-line block if we actually found braces
      if (foundFirstBrace && end > start) {
        return { start, end };
      }
    }

    // Look backward for the start of an enclosing block
    let enclosingStart = lineNumber;
    let braceDepth = 0;

    for (let i = lineNumber - 1; i >= 0; i--) {
      const line = lines[i];
      for (let j = line.length - 1; j >= 0; j--) {
        if (line[j] === "}") braceDepth++;
        if (line[j] === "{") {
          if (braceDepth === 0) {
            // Found our enclosing open brace
            enclosingStart = i + 1;
            // Now find the matching close
            let innerCount = 1;
            for (let k = i; k < lines.length; k++) {
              const l = lines[k];
              const startIdx = k === i ? l.indexOf("{") + 1 : 0;
              for (let m = startIdx; m < l.length; m++) {
                if (l[m] === "{") innerCount++;
                if (l[m] === "}") innerCount--;
                if (innerCount === 0) {
                  return { start: enclosingStart, end: k + 1 };
                }
              }
            }
          }
          braceDepth--;
        }
      }
    }

    // Default: just the single line
    return { start: lineNumber, end: lineNumber };
  };

  const isLineInFlaggedZone = (lineNumber: number): FlaggedZone | null => {
    return (
      flaggedZones.find(
        (z) => z.file === filePath && lineNumber >= z.startLine && lineNumber <= z.endLine
      ) || null
    );
  };

  const handleLineClick = (lineNumber: number) => {
    const existingZone = isLineInFlaggedZone(lineNumber);

    if (existingZone) {
      // Remove the zone
      setFlaggedZones((prev) =>
        prev.filter(
          (z) => !(z.file === filePath && z.startLine === existingZone.startLine && z.endLine === existingZone.endLine)
        )
      );
    } else if (flaggedZones.length < maxFlags) {
      // Add a new zone (as a block)
      const { start, end } = getBlockBounds(lineNumber);
      setFlaggedZones((prev) => [
        ...prev,
        { file: filePath, startLine: start, endLine: end, kind: "wrong" },
      ]);
    }
  };

  const handleJunctionClick = (afterLine: number) => {
    // Check if there's already a junction marker at this position
    const existingJunction = flaggedZones.find(
      (z) => z.file === filePath && z.startLine === afterLine && z.endLine === afterLine && z.kind === "missing"
    );

    if (existingJunction) {
      // Remove the junction
      setFlaggedZones((prev) =>
        prev.filter((z) => !(z.file === filePath && z.startLine === afterLine && z.kind === "missing"))
      );
      return;
    }

    if (flaggedZones.length >= maxFlags) return;

    // Add a junction marker (single line, kind: "missing")
    setFlaggedZones((prev) => [
      ...prev,
      { file: filePath, startLine: afterLine, endLine: afterLine, kind: "missing" },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent, lineNumber: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleLineClick(lineNumber);
    }
  };

  const handleJunctionKeyDown = (e: React.KeyboardEvent, afterLine: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleJunctionClick(afterLine);
    }
  };

  return (
    <div className="overflow-x-auto bg-terminal-bg">
      <pre className="p-4">
        <code className={`language-${prismLang}`}>
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const flaggedZone = isLineInFlaggedZone(lineNum);
            const isFlagged = flaggedZone !== null;
            const isBlockStart = flaggedZone && flaggedZone.startLine === lineNum;
            const isBlockEnd = flaggedZone && flaggedZone.endLine === lineNum;
            const isMissing = flaggedZone?.kind === "missing";
            const canAddMore = flaggedZones.length < maxFlags;

            // Check if there's a junction marker before this line
            const hasJunctionBefore = lineNum > 1 && flaggedZones.some(
              (z) => z.file === filePath && z.startLine === lineNum - 1 && z.endLine === lineNum - 1 && z.kind === "missing"
            );

            return (
              <div key={lineNum}>
                {/* Junction marker (between lines) */}
                {lineNum > 1 && (
                  <button
                    onClick={() => handleJunctionClick(lineNum - 1)}
                    onKeyDown={(e) => handleJunctionKeyDown(e, lineNum - 1)}
                    className={`group flex h-3 w-full items-center transition-colors ${
                      hasJunctionBefore
                        ? "bg-flag-suspect-bg"
                        : canAddMore || hasJunctionBefore
                        ? "hover:bg-flag-suspect-bg/30"
                        : ""
                    }`}
                    disabled={!canAddMore && !hasJunctionBefore}
                    aria-label={hasJunctionBefore ? `Remove missing code marker after line ${lineNum - 1}` : `Add missing code marker after line ${lineNum - 1}`}
                    aria-pressed={hasJunctionBefore}
                  >
                    <span className="w-10 shrink-0" />
                    <span
                      className={`h-0.5 flex-1 transition-colors ${
                        hasJunctionBefore
                          ? "bg-seam-marker"
                          : canAddMore
                          ? "group-hover:bg-seam-marker/50"
                          : ""
                      }`}
                    />
                    {hasJunctionBefore && (
                      <span className="shrink-0 pr-2 text-xs text-seam-marker font-medium">
                        missing
                      </span>
                    )}
                  </button>
                )}

                {/* Code line */}
                <div
                  onClick={() => handleLineClick(lineNum)}
                  onKeyDown={(e) => handleKeyDown(e, lineNum)}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isFlagged}
                  aria-label={`Line ${lineNum}: ${line.trim() || "empty"}`}
                  className={`flex cursor-pointer transition-colors ${
                    isFlagged
                      ? isMissing
                        ? "bg-flag-suspect-bg border-l-2 border-seam-marker border-dashed"
                        : "bg-flag-suspect-bg border-l-2 border-flag-suspect-line"
                      : canAddMore
                      ? "hover:bg-white/5"
                      : "opacity-70"
                  } ${isBlockStart && !isMissing ? "rounded-t-md" : ""} ${
                    isBlockEnd && !isMissing ? "rounded-b-md" : ""
                  }`}
                >
                  <span
                    className={`w-10 shrink-0 select-none pr-2 text-right font-mono text-xs ${
                      isFlagged ? "text-flag-suspect-line font-semibold" : "text-text-tertiary"
                    }`}
                  >
                    {lineNum}
                  </span>

                  <span
                    className="flex-1 font-mono text-sm whitespace-pre pl-2"
                    dangerouslySetInnerHTML={{
                      __html: highlightedLines[idx] || (line ? escapeHtml(line) : " "),
                    }}
                  />

                  {isFlagged && isBlockStart && (
                    <span className="shrink-0 px-2 text-flag-suspect-line">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z" />
                      </svg>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
