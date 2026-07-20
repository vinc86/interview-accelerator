"use client";

import { useState, useEffect, useMemo } from "react";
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
import { ConceptDiscoveryToast } from "@/components/concept-discovery-toast";
import { getConceptsForIncident, type TechConcept } from "@/lib/concepts";
import { discoverConcepts } from "@/lib/discovered-concepts";
import { saveIncidentCompletion, type FlaggedLine } from "@/lib/incident-progress";
import { getSolutionData, getIncidentBenchmarkStats, type BenchmarkStats } from "./actions";
import type {
  WarRoomIncident,
  IncidentFile,
  IncidentSolution,
  IncidentPostMortem,
  GitCommit,
  BuggyZone,
  BlameData,
  BlameLineInfo,
} from "@/types/content";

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
    rootCause: WarRoomIncident["rootCause"];
    fixChoice: WarRoomIncident["fixChoice"];
  };
}

type Phase = "briefing" | "hypothesis" | "hunt" | "diagnose" | "fix" | "solution";

// Maximum number of flags the user can place during Silent Hunter phase
const MAX_FLAGS = 2;

export function IncidentRunner({ incident }: IncidentRunnerProps) {
  const [phase, setPhase] = useState<Phase>("briefing");
  const [selectedFile, setSelectedFile] = useState(incident.files[0]?.path);

  // ========== SILENT HUNTER STATE (replaces zone-hunting with immediate feedback) ==========
  const [flaggedLines, setFlaggedLines] = useState<FlaggedLine[]>([]);

  // Root cause state
  const [selectedCause, setSelectedCause] = useState<string | null>(null);
  const [causeSubmitted, setCauseSubmitted] = useState(false);

  // Fix choice state
  const [selectedFix, setSelectedFix] = useState<string | null>(null);
  const [fixSubmitted, setFixSubmitted] = useState(false);

  // Hypothesis state
  const [selectedHypothesis, setSelectedHypothesis] = useState<string | null>(null);

  // Transfer check state
  const [transferAnswer, setTransferAnswer] = useState<number | null>(null);
  const [transferSubmitted, setTransferSubmitted] = useState(false);

  // ========== BENCHMARKING STATE ==========
  const [startTime, setStartTime] = useState<number | null>(null);
  const [diagnoseFailedFirstTry, setDiagnoseFailedFirstTry] = useState(false);
  const [fixFailedFirstTry, setFixFailedFirstTry] = useState(false);
  const [completionDuration, setCompletionDuration] = useState<number | null>(null);

  // Solution data — fetched only after fix phase is complete
  const [solutionData, setSolutionData] = useState<{
    solution: IncidentSolution;
    postMortem: IncidentPostMortem;
  } | null>(null);
  const [loadingSolution, setLoadingSolution] = useState(false);

  // Benchmark stats — fetched when entering solution phase
  const [benchmarkStats, setBenchmarkStats] = useState<BenchmarkStats | null>(null);

  // Concept discovery
  const [newlyDiscovered, setNewlyDiscovered] = useState<TechConcept[]>([]);
  const [showDiscoveryToast, setShowDiscoveryToast] = useState(false);

  // Briefing drawer
  const [showBriefingDrawer, setShowBriefingDrawer] = useState(false);

  // Completion state
  const [markedComplete, setMarkedComplete] = useState(false);

  const currentFile = incident.files.find((f) => f.path === selectedFile);

  // ========== SILENT HUNTER: Toggle line flag ==========
  function toggleLineFlag(file: string, lineNumber: number) {
    setFlaggedLines((prev) => {
      const existingIndex = prev.findIndex(
        (f) => f.file === file && f.lineNumber === lineNumber
      );

      if (existingIndex >= 0) {
        // Remove the flag
        return prev.filter((_, i) => i !== existingIndex);
      } else {
        // Add new flag (only if under limit)
        if (prev.length >= MAX_FLAGS) {
          return prev; // Silently ignore — forces analytical precision
        }
        return [...prev, { file, lineNumber }];
      }
    });
  }

  // Check if a line is flagged
  function isLineFlagged(file: string, lineNumber: number): boolean {
    return flaggedLines.some((f) => f.file === file && f.lineNumber === lineNumber);
  }

  // Proceed from hunt to diagnose
  function proceedFromHunt() {
    setPhase("diagnose");
  }

  function submitCause() {
    const correctIndex = incident.rootCause.correctIndex;
    const selectedIndex = incident.rootCause.options.findIndex(
      (o) => o.id === selectedCause
    );

    // Track first-try failure
    if (selectedIndex !== correctIndex) {
      setDiagnoseFailedFirstTry(true);
    }

    setCauseSubmitted(true);
  }

  function submitFix() {
    const selectedOption = incident.fixChoice.options.find(
      (c) => c.id === selectedFix
    );

    // Track first-try failure
    if (!selectedOption?.correct) {
      setFixFailedFirstTry(true);
    }

    setFixSubmitted(true);
  }

  // Transition from hypothesis to hunt — START THE TIMER
  function startHuntPhase() {
    setStartTime(Date.now());
    setPhase("hunt");
  }

  async function enterSolutionPhase() {
    // STOP THE TIMER and calculate duration
    const durationSeconds = startTime
      ? Math.round((Date.now() - startTime) / 1000)
      : 0;
    setCompletionDuration(durationSeconds);

    // Save completion with flagged lines
    await saveIncidentCompletion({
      incidentId: incident.id,
      completedAt: new Date().toISOString(),
      durationSeconds,
      firstTryDiagnose: !diagnoseFailedFirstTry,
      firstTryFix: !fixFailedFirstTry,
      flaggedLines,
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
      setPhase("solution");
    }
  }

  function resetIncident() {
    setPhase("briefing");
    setFlaggedLines([]);
    setSelectedCause(null);
    setCauseSubmitted(false);
    setSelectedFix(null);
    setFixSubmitted(false);
    setSelectedHypothesis(null);
    setTransferAnswer(null);
    setTransferSubmitted(false);
    setStartTime(null);
    setDiagnoseFailedFirstTry(false);
    setFixFailedFirstTry(false);
    setCompletionDuration(null);
    setSolutionData(null);
    setBenchmarkStats(null);
    setNewlyDiscovered([]);
    setShowDiscoveryToast(false);
    setShowBriefingDrawer(false);
    setMarkedComplete(false);
  }

  // Trigger concept discovery when entering solution phase
  useEffect(() => {
    if (phase === "solution" && solutionData) {
      const incidentConcepts = getConceptsForIncident(incident.id);
      const conceptIds = incidentConcepts.map((c) => c.id);
      discoverConcepts(conceptIds).then((newIds) => {
        if (newIds.length > 0) {
          const discovered = incidentConcepts.filter((c) => newIds.includes(c.id));
          setNewlyDiscovered(discovered);
          setShowDiscoveryToast(true);
        }
      });
    }
  }, [phase, solutionData, incident.id]);

  // Computed values for benchmarking display
  const userFirstTryDiagnose = !diagnoseFailedFirstTry && causeSubmitted;
  const userFirstTryFix = !fixFailedFirstTry && fixSubmitted;

  return (
    <div>
      {/* Progress Bar — Phase Tracker */}
      <div className="mb-6 rounded-xl border border-border-default bg-surface p-4">
        <div className="flex items-center justify-between">
          {/* Step indicators */}
          <div className="flex items-center gap-1">
            {([
              { key: "briefing", label: "Briefing" },
              { key: "hypothesis", label: "Hypothesis" },
              { key: "hunt", label: "Investigate" },
              { key: "diagnose", label: "Diagnose" },
              { key: "fix", label: "Fix" },
              { key: "solution", label: "Debrief" },
            ] as const).map((step, i, arr) => {
              const phases: Phase[] = ["briefing", "hypothesis", "hunt", "diagnose", "fix", "solution"];
              const currentIndex = phases.indexOf(phase);
              const stepIndex = phases.indexOf(step.key);
              const isCurrent = phase === step.key;
              const isCompleted = currentIndex > stepIndex;
              const isFuture = currentIndex < stepIndex;

              return (
                <div key={step.key} className="flex items-center">
                  <div
                    className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors
                      ${isCurrent ? "bg-primary/10 text-primary" : ""}
                      ${isCompleted ? "bg-success-soft text-success" : ""}
                      ${isFuture ? "bg-surface-muted text-text-tertiary" : ""}
                    `}
                  >
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold
                      ${isCurrent ? "bg-primary text-on-primary" : ""}
                      ${isCompleted ? "bg-success text-white" : ""}
                      ${isFuture ? "bg-surface text-text-tertiary ring-1 ring-border-default" : ""}
                    `}>
                      {isCompleted ? (
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <svg className={`mx-1 h-4 w-4 ${isCompleted ? "text-success" : "text-text-tertiary"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right side: briefing button + timer */}
          <div className="flex items-center gap-4">
            {phase !== "briefing" && phase !== "solution" && (
              <button
                onClick={() => setShowBriefingDrawer(true)}
                className="flex items-center gap-1.5 rounded-lg border border-border-default px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-muted hover:text-text-primary"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
                Briefing
              </button>
            )}
            {startTime && phase !== "solution" && (
              <ElapsedTimer startTime={startTime} />
            )}
          </div>
        </div>
      </div>

      {/* Briefing Phase */}
      {phase === "briefing" && (
        <div className="space-y-6">
          {/* Header with severity badge */}
          <div className="flex flex-wrap items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium
              ${incident.briefing.severity === "critical" ? "bg-danger-soft text-danger" : ""}
              ${incident.briefing.severity === "high" ? "bg-warning-soft text-warning" : ""}
              ${incident.briefing.severity === "medium" ? "bg-info-soft text-info" : ""}
              ${incident.briefing.severity === "low" ? "bg-surface-muted text-text-secondary" : ""}
            `}>
              <span className={`h-2 w-2 rounded-full
                ${incident.briefing.severity === "critical" ? "bg-danger" : ""}
                ${incident.briefing.severity === "high" ? "bg-warning" : ""}
                ${incident.briefing.severity === "medium" ? "bg-info" : ""}
                ${incident.briefing.severity === "low" ? "bg-text-tertiary" : ""}
              `} />
              {incident.briefing.severity.charAt(0).toUpperCase() + incident.briefing.severity.slice(1)} Severity
            </span>
            <span className="text-sm text-text-tertiary">
              Reported by {incident.briefing.reportedBy} · {incident.briefing.environment} · {incident.briefing.timeOfFirstReport}
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Main content */}
            <div className="space-y-6 lg:col-span-2">
              {/* Summary */}
              <Card>
                <p className="text-text-primary leading-relaxed">
                  {incident.briefing.summary}
                </p>
              </Card>

              {/* Customer Reports */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-text-secondary uppercase tracking-wide">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                  </svg>
                  Customer Reports
                </h3>
                <div className="space-y-3">
                  {incident.briefing.customerReports.map((report, i) => (
                    <div key={i} className="rounded-lg border-l-2 border-info bg-info-soft py-3 pl-4 pr-4">
                      <p className="text-sm italic text-text-primary">{report}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* What We Know */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium text-text-secondary uppercase tracking-wide">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
                  </svg>
                  What We Know
                </h3>
                <Card className="bg-surface-muted">
                  <ul className="space-y-2">
                    {incident.briefing.whatWeKnow.map((fact, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                        <span className="text-text-primary">{fact}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <Card className="border-primary-accent bg-primary-soft">
                <h3 className="mb-4 flex items-center gap-2 font-display text-lg text-text-primary">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                  </svg>
                  Your Mission
                </h3>
                <ul className="space-y-3">
                  {incident.briefing.mission.map((obj, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-on-primary">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 text-text-primary">{obj}</span>
                    </li>
                  ))}
                </ul>
              </Card>
              <Button onClick={() => setPhase("hypothesis")} className="w-full">
                Start Investigation →
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Hypothesis Phase */}
      {phase === "hypothesis" && (
        <div className="mx-auto max-w-2xl">
          <Card className="mb-6 border-primary-accent">
            <h3 className="mb-2 font-display text-lg text-text-primary">
              {incident.hypothesis.question}
            </h3>
            <p className="text-sm text-text-secondary">
              Commit to a theory before investigating. Real incident response starts with a hypothesis.
            </p>
          </Card>

          <div className="space-y-3">
            {incident.hypothesis.options.map((option) => {
              const isSelected = selectedHypothesis === option.id;

              return (
                <button
                  key={option.id}
                  onClick={() => setSelectedHypothesis(option.id)}
                  className={`w-full rounded-lg border p-4 text-left transition-all
                    ${isSelected ? "border-primary ring-1 ring-primary" : "border-border-default hover:border-border-strong"}
                  `}
                >
                  <p className="text-sm text-text-primary">{option.text}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            <Button
              onClick={startHuntPhase}
              disabled={!selectedHypothesis}
              className="w-full"
            >
              Confirm and Investigate →
            </Button>
          </div>
        </div>
      )}

      {/* Silent Hunter Phase (hunt) */}
      {phase === "hunt" && (
        <SilentHunterPhase
          incident={incident}
          selectedFile={selectedFile}
          setSelectedFile={setSelectedFile}
          currentFile={currentFile}
          flaggedLines={flaggedLines}
          toggleLineFlag={toggleLineFlag}
          isLineFlagged={isLineFlagged}
          onSubmitDiagnosis={proceedFromHunt}
        />
      )}

      {/* Root Cause Phase */}
      {phase === "diagnose" && (
        <div className="mx-auto max-w-2xl">
          <Card className="mb-6 border-primary-accent">
            <h3 className="mb-2 font-display text-lg text-text-primary">
              {incident.rootCause.question}
            </h3>
            <p className="text-sm text-text-secondary">
              Select the most accurate explanation of the root cause.
            </p>
          </Card>

          <div className="space-y-3">
            {incident.rootCause.options.map((option, idx) => {
              const isSelected = selectedCause === option.id;
              const isCorrect = causeSubmitted && idx === incident.rootCause.correctIndex;
              const isWrong = causeSubmitted && isSelected && idx !== incident.rootCause.correctIndex;

              return (
                <button
                  key={option.id}
                  onClick={() => !causeSubmitted && setSelectedCause(option.id)}
                  disabled={causeSubmitted}
                  className={`w-full rounded-lg border p-4 text-left transition-all
                    ${isCorrect ? "border-success bg-success-soft" : ""}
                    ${isWrong ? "border-danger bg-danger-soft" : ""}
                    ${isSelected && !causeSubmitted ? "border-primary ring-1 ring-primary" : ""}
                    ${!isSelected && !causeSubmitted ? "border-border-default hover:border-border-strong" : ""}
                    ${causeSubmitted && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""}
                  `}
                >
                  <p className="text-sm text-text-primary">{option.text}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            {!causeSubmitted ? (
              <Button
                onClick={submitCause}
                disabled={!selectedCause}
                className="w-full"
              >
                Confirm Diagnosis
              </Button>
            ) : (
              <Button onClick={() => setPhase("fix")} className="w-full">
                Next: Choose the Fix →
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Fix Choice Phase */}
      {phase === "fix" && (
        <div className="mx-auto max-w-3xl">
          <Card className="mb-6 border-primary-accent">
            <h3 className="mb-2 font-display text-lg text-text-primary">
              {incident.fixChoice.question}
            </h3>
            <p className="text-sm text-text-secondary">
              Select the correct fix from the available options.
            </p>
          </Card>

          <div className="space-y-4">
            {incident.fixChoice.options.map((choice) => {
              const isSelected = selectedFix === choice.id;
              const isCorrect = fixSubmitted && choice.correct;
              const isWrong = fixSubmitted && isSelected && !choice.correct;

              return (
                <button
                  key={choice.id}
                  onClick={() => !fixSubmitted && setSelectedFix(choice.id)}
                  disabled={fixSubmitted}
                  className={`w-full rounded-lg border text-left transition-all
                    ${isCorrect ? "border-success bg-success-soft" : ""}
                    ${isWrong ? "border-danger bg-danger-soft" : ""}
                    ${isSelected && !fixSubmitted ? "border-primary ring-1 ring-primary" : ""}
                    ${!isSelected && !fixSubmitted ? "border-border-default hover:border-border-strong" : ""}
                    ${fixSubmitted && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""}
                  `}
                >
                  <div className="p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs
                        ${isCorrect ? "bg-success text-white" : ""}
                        ${isWrong ? "bg-danger text-white" : ""}
                        ${!fixSubmitted ? "bg-surface-muted text-text-secondary" : ""}
                        ${fixSubmitted && !isCorrect && !isWrong ? "bg-surface-muted text-text-tertiary" : ""}
                      `}>
                        {choice.label}
                      </span>
                      {fixSubmitted && isCorrect && (
                        <span className="text-xs text-success">Correct</span>
                      )}
                      {fixSubmitted && isWrong && (
                        <span className="text-xs text-danger">Wrong</span>
                      )}
                    </div>
                    <pre className="overflow-x-auto rounded-md bg-surface-muted p-3 font-mono text-xs leading-relaxed">
                      {choice.diff.split('\n').map((line, i) => {
                        let className = "text-text-secondary";
                        if (line.startsWith('+') && !line.startsWith('+++')) {
                          className = "text-success";
                        } else if (line.startsWith('-') && !line.startsWith('---')) {
                          className = "text-danger";
                        } else if (line.startsWith('@@')) {
                          className = "text-info";
                        }
                        return (
                          <div key={i} className={className}>
                            {line || ' '}
                          </div>
                        );
                      })}
                    </pre>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            {!fixSubmitted ? (
              <Button
                onClick={submitFix}
                disabled={!selectedFix}
                className="w-full"
              >
                Apply Fix
              </Button>
            ) : (
              <Button onClick={enterSolutionPhase} disabled={loadingSolution} className="w-full">
                {loadingSolution ? "Loading..." : "View Debrief →"}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Solution Phase (Debrief with Senior Benchmarking) */}
      {phase === "solution" && (
        <div className="space-y-6">
          {/* Senior Benchmarking Dashboard */}
          <SeniorBenchmark
            userDurationSeconds={completionDuration ?? 0}
            userFirstTryDiagnose={userFirstTryDiagnose}
            userFirstTryFix={userFirstTryFix}
            benchmarkStats={benchmarkStats}
          />

          {/* Your Run Analysis — Flagged Lines Review */}
          <YourRunAnalysis
            flaggedLines={flaggedLines}
            buggyZones={incident.findTheBug.zones}
          />

          {solutionData ? (
            <>
              {/* Your Run Summary */}
              <Card className="border-border-default">
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  Your Session
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-text-tertiary">Initial hypothesis:</span>
                    <span className="text-text-primary">
                      {incident.hypothesis.options.find((o) => o.id === selectedHypothesis)?.text || "None"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-text-tertiary">Diagnosis:</span>
                    <span className={selectedCause === incident.rootCause.options[incident.rootCause.correctIndex]?.id ? "text-success" : "text-danger"}>
                      {selectedCause === incident.rootCause.options[incident.rootCause.correctIndex]?.id ? "Correct" : "Wrong"}
                      {userFirstTryDiagnose && <span className="ml-1 text-text-tertiary">(first try)</span>}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-text-tertiary">Fix:</span>
                    <span className={incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct ? "text-success" : "text-danger"}>
                      {incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct ? "Correct" : "Wrong"}
                      {userFirstTryFix && <span className="ml-1 text-text-tertiary">(first try)</span>}
                    </span>
                  </div>
                </div>

                {/* Hypothesis debrief if wrong */}
                {(() => {
                  const correctHypothesisId = incident.hypothesis.options.find(
                    (o) => o.hypothesisDebrief.toLowerCase().startsWith("correct")
                  )?.id;
                  const selectedOption = incident.hypothesis.options.find((o) => o.id === selectedHypothesis);
                  const wasHypothesisWrong = selectedHypothesis && selectedHypothesis !== correctHypothesisId;

                  if (wasHypothesisWrong && selectedOption) {
                    return (
                      <div className="mt-4 rounded-lg border border-warning/20 bg-warning-soft p-3">
                        <p className="text-sm text-text-secondary">
                          <span className="font-medium text-warning">Your hypothesis was off track.</span>{" "}
                          {selectedOption.hypothesisDebrief}
                        </p>
                      </div>
                    );
                  }
                  return null;
                })()}
              </Card>

              {/* Solution */}
              <Card className="border-success/20">
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  Solution
                </h3>
                <div className="space-y-6">
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-success">Root cause</h4>
                    <Markdown>{solutionData.solution.rootCause}</Markdown>
                  </div>
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-success">Explanation</h4>
                    <Markdown>{solutionData.solution.explanation}</Markdown>
                  </div>

                  {/* Side-by-side code comparison */}
                  <div>
                    <h4 className="mb-3 text-sm font-medium text-success">Code Comparison</h4>
                    <div className="grid gap-4 lg:grid-cols-2">
                      <div>
                        <div className="mb-2 flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-danger-soft text-xs text-danger">✗</span>
                          <span className="text-sm font-medium text-danger">Before (buggy)</span>
                        </div>
                        <CodeBlock code={solutionData.solution.before} language="typescript" />
                      </div>
                      <div>
                        <div className="mb-2 flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-xs text-success">✓</span>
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
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  The Pattern
                </h3>
                <Markdown>{solutionData.postMortem.pattern}</Markdown>
              </Card>

              {/* What You Could Have Noticed */}
              <Card>
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  What You Could Have Noticed
                </h3>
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
                  <h3 className="mb-4 font-display text-xl text-text-primary">
                    Transfer Check
                  </h3>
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
                      const isWrong = transferSubmitted && isSelected && idx !== solutionData.postMortem.transferCheck.correctIndex;

                      return (
                        <button
                          key={idx}
                          onClick={() => !transferSubmitted && setTransferAnswer(idx)}
                          disabled={transferSubmitted}
                          className={`w-full rounded-lg border p-3 text-left text-sm transition-all
                            ${isCorrect ? "border-success bg-success-soft" : ""}
                            ${isWrong ? "border-danger bg-danger-soft" : ""}
                            ${isSelected && !transferSubmitted ? "border-primary ring-1 ring-primary" : ""}
                            ${!isSelected && !transferSubmitted ? "border-border-default hover:border-border-strong" : ""}
                            ${transferSubmitted && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""}
                          `}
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

              {/* Interview Questions */}
              {solutionData.postMortem.interviewQuestions && solutionData.postMortem.interviewQuestions.length > 0 && (
                <Card>
                  <h3 className="mb-4 font-display text-xl text-text-primary">
                    How It Appears in Interviews
                  </h3>
                  <ul className="space-y-2">
                    {solutionData.postMortem.interviewQuestions.map((q, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <span className="mt-0.5 text-text-tertiary">•</span>
                        <span className="text-text-secondary italic">&ldquo;{q}&rdquo;</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {/* How to Tell This Story */}
              {solutionData.postMortem.tellingTheStory && (
                <Card>
                  <h3 className="mb-4 font-display text-xl text-text-primary">
                    How to Tell This Story
                  </h3>
                  <div className="rounded-lg border border-border-default bg-surface-muted p-4">
                    <p className="text-sm leading-relaxed text-text-secondary">
                      {solutionData.postMortem.tellingTheStory}
                    </p>
                  </div>
                </Card>
              )}

              {/* Why Plausible Fixes Fail */}
              <Card>
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  {(() => {
                    const userChoseCorrect = incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct;
                    return userChoseCorrect ? "Why Your Fix Works" : "Why Plausible Fixes Fail";
                  })()}
                </h3>
                <div className="space-y-4">
                  {(() => {
                    const userFixLabel = incident.fixChoice.options.find((o) => o.id === selectedFix)?.label;
                    const userChoseCorrect = incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct;

                    const sortedFixes = [...solutionData.postMortem.whyPlausibleFixesFail].sort((a, b) => {
                      const aIsUserChoice = a.option.includes(`Option ${userFixLabel}`) || a.option.includes(`(Fix option ${userFixLabel})`);
                      const bIsUserChoice = b.option.includes(`Option ${userFixLabel}`) || b.option.includes(`(Fix option ${userFixLabel})`);
                      if (aIsUserChoice && !bIsUserChoice) return -1;
                      if (!aIsUserChoice && bIsUserChoice) return 1;
                      return 0;
                    });

                    return sortedFixes.map((fix, i) => {
                      const isUserChoice = fix.option.includes(`Option ${userFixLabel}`) || fix.option.includes(`(Fix option ${userFixLabel})`);
                      return (
                        <details key={i} open={isUserChoice || i < 1}>
                          <summary className={`cursor-pointer rounded-lg border p-4 ${isUserChoice ? "border-primary/30 bg-primary-soft" : "border-border-default bg-surface-muted"}`}>
                            <span className="font-medium text-text-primary">
                              {isUserChoice && (
                                <span className={`mr-2 text-xs ${userChoseCorrect ? "text-success" : "text-danger"}`}>
                                  {userChoseCorrect ? "(Your correct choice)" : "(Your choice)"}
                                </span>
                              )}
                              {fix.option}
                            </span>
                          </summary>
                          <div className="mt-2 rounded-b-lg border border-t-0 border-border-default bg-surface p-4">
                            <p className="text-sm text-text-secondary">{fix.reason}</p>
                          </div>
                        </details>
                      );
                    });
                  })()}
                </div>
              </Card>

              {/* Post-Mortem Details */}
              <Card>
                <details>
                  <summary className="cursor-pointer font-display text-xl text-text-primary">
                    Post-Mortem Details
                  </summary>
                  <div className="mt-4 rounded-lg border border-border-default bg-surface-muted p-5 font-mono text-sm leading-relaxed">
                    <div className="space-y-4 text-text-secondary">
                      <div>
                        <span className="font-medium text-text-primary">## Incident Summary</span>
                        <p className="mt-1">{solutionData.postMortem.incidentSummary}</p>
                      </div>

                      <details>
                        <summary className="cursor-pointer font-medium text-text-primary">## Timeline</summary>
                        <ul className="mt-1 space-y-0.5">
                          {solutionData.postMortem.timeline.map((t, i) => (
                            <li key={i}>{t.time} — {t.event}</li>
                          ))}
                        </ul>
                      </details>

                      <div>
                        <span className="font-medium text-text-primary">## Root Cause</span>
                        <p className="mt-1">{solutionData.postMortem.rootCause}</p>
                      </div>

                      <details>
                        <summary className="cursor-pointer font-medium text-text-primary">## Impact</summary>
                        <ul className="mt-1 space-y-0.5">
                          {solutionData.postMortem.impact.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </details>

                      <details>
                        <summary className="cursor-pointer font-medium text-text-primary">## Resolution</summary>
                        <p className="mt-1">{solutionData.postMortem.resolution}</p>
                      </details>

                      <details>
                        <summary className="cursor-pointer font-medium text-text-primary">## Prevention</summary>
                        <ul className="mt-1 space-y-0.5">
                          {solutionData.postMortem.prevention.map((p, i) => (
                            <li key={i}>☑ {p}</li>
                          ))}
                        </ul>
                      </details>
                    </div>
                  </div>
                </details>
              </Card>
            </>
          ) : (
            <Card className="text-center py-12">
              <p className="text-text-tertiary">Caricamento soluzione...</p>
            </Card>
          )}

          {/* Tech Concepts Link */}
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg text-text-primary">
                  Tech Concepts
                </h3>
                <p className="mt-1 text-sm text-text-secondary">
                  {newlyDiscovered.length > 0
                    ? `You discovered ${newlyDiscovered.length} new concept${newlyDiscovered.length > 1 ? "s" : ""} from this incident.`
                    : "Review the concepts related to this incident."}
                </p>
              </div>
              <Link
                href="/concepts"
                className="flex items-center gap-2 rounded-lg bg-surface-muted px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border-default"
              >
                <span>All concepts</span>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </Link>
            </div>
          </Card>

          <div className="flex flex-col items-center gap-4">
            {!markedComplete ? (
              <div className="flex items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-sm font-medium text-success">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Completed
              </div>
            ) : null}
            <div className="flex gap-4">
              <Button variant="secondary" onClick={resetIncident}>
                Try Again
              </Button>
              <Button variant="ghost" onClick={() => (window.location.href = "/warroom")}>
                Back to War Room
              </Button>
            </div>
          </div>

          {/* Discovery Toast */}
          {showDiscoveryToast && newlyDiscovered.length > 0 && (
            <ConceptDiscoveryToast
              concepts={newlyDiscovered}
              onClose={() => setShowDiscoveryToast(false)}
            />
          )}
        </div>
      )}

      {/* Briefing Drawer */}
      {showBriefingDrawer && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50 transition-opacity"
            onClick={() => setShowBriefingDrawer(false)}
          />
          {/* Drawer */}
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg overflow-y-auto bg-surface shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border-default bg-surface px-6 py-4">
              <h2 className="font-display text-lg text-text-primary">Incident Briefing</h2>
              <button
                onClick={() => setShowBriefingDrawer(false)}
                className="rounded-md p-1.5 text-text-tertiary transition-colors hover:bg-surface-muted hover:text-text-primary"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-6 p-6">
              {/* Severity */}
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium
                  ${incident.briefing.severity === "critical" ? "bg-danger-soft text-danger" : ""}
                  ${incident.briefing.severity === "high" ? "bg-warning-soft text-warning" : ""}
                  ${incident.briefing.severity === "medium" ? "bg-info-soft text-info" : ""}
                  ${incident.briefing.severity === "low" ? "bg-surface-muted text-text-secondary" : ""}
                `}>
                  <span className={`h-2 w-2 rounded-full
                    ${incident.briefing.severity === "critical" ? "bg-danger" : ""}
                    ${incident.briefing.severity === "high" ? "bg-warning" : ""}
                    ${incident.briefing.severity === "medium" ? "bg-info" : ""}
                    ${incident.briefing.severity === "low" ? "bg-text-tertiary" : ""}
                  `} />
                  {incident.briefing.severity.charAt(0).toUpperCase() + incident.briefing.severity.slice(1)}
                </span>
                <span className="text-sm text-text-secondary">
                  {incident.briefing.reportedBy} · {incident.briefing.timeOfFirstReport}
                </span>
              </div>

              {/* Summary */}
              <div>
                <p className="text-text-primary leading-relaxed">{incident.briefing.summary}</p>
              </div>

              {/* Customer Reports */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-text-secondary uppercase tracking-wide">
                  Customer Reports
                </h3>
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
                <h3 className="mb-3 text-sm font-medium text-text-secondary uppercase tracking-wide">
                  What We Know
                </h3>
                <ul className="space-y-2">
                  {incident.briefing.whatWeKnow.map((fact, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                      <span className="text-text-primary">{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Mission */}
              <div>
                <h3 className="mb-3 text-sm font-medium text-text-secondary uppercase tracking-wide">
                  Your Mission
                </h3>
                <ul className="space-y-2">
                  {incident.briefing.mission.map((obj, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-on-primary">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 text-text-primary">{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// SUPPORTING COMPONENTS
// ============================================================================

/**
 * Live elapsed timer during the hunt phase
 */
function ElapsedTimer({ startTime }: { startTime: number }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

  return (
    <div className="flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-1.5">
      <svg className="h-4 w-4 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="font-mono text-sm text-text-secondary">
        {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
      </span>
    </div>
  );
}

/**
 * Format seconds into human-readable duration
 */
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

/**
 * Senior Benchmarking Dashboard — shows user performance vs community stats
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
  const timeDiff = Math.abs(userDurationSeconds - stats.avgDurationSeconds);

  return (
    <div className="rounded-xl border border-border-default bg-surface p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-xl text-text-primary">Senior Benchmark</h2>
        {stats.totalRuns > 0 && (
          <span className="text-xs text-text-tertiary">
            Based on {stats.totalRuns} completed runs
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {/* Time Card */}
        <div className="rounded-lg border border-border-default bg-surface-muted p-4">
          <div className="mb-3 flex items-center gap-2">
            <svg className="h-5 w-5 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm font-medium text-text-secondary">Resolution Time</span>
          </div>
          <div className="mb-2">
            <span className={`text-2xl font-semibold ${isFaster ? 'text-success' : 'text-text-primary'}`}>
              {formatDuration(userDurationSeconds)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-text-tertiary">Community avg:</span>
            <span className="text-text-secondary">{formatDuration(stats.avgDurationSeconds)}</span>
          </div>
          {isFaster && (
            <div className="mt-2 flex items-center gap-1 text-xs text-success">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
              {formatDuration(timeDiff)} faster
            </div>
          )}
        </div>

        {/* Diagnosis Card */}
        <div className="rounded-lg border border-border-default bg-surface-muted p-4">
          <div className="mb-3 flex items-center gap-2">
            <svg className="h-5 w-5 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <span className="text-sm font-medium text-text-secondary">Root Cause</span>
          </div>
          <div className="mb-2">
            <span className={`text-2xl font-semibold ${userFirstTryDiagnose ? 'text-success' : 'text-danger'}`}>
              {userFirstTryDiagnose ? 'First Try' : 'Missed'}
            </span>
          </div>
          <div className="text-sm text-text-tertiary">
            <span className="text-text-secondary">{stats.diagnoseSuccessRate}%</span> of seniors get it on first try
          </div>
        </div>

        {/* Fix Card */}
        <div className="rounded-lg border border-border-default bg-surface-muted p-4">
          <div className="mb-3 flex items-center gap-2">
            <svg className="h-5 w-5 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" />
            </svg>
            <span className="text-sm font-medium text-text-secondary">Correct Fix</span>
          </div>
          <div className="mb-2">
            <span className={`text-2xl font-semibold ${userFirstTryFix ? 'text-success' : 'text-danger'}`}>
              {userFirstTryFix ? 'First Try' : 'Missed'}
            </span>
          </div>
          <div className="text-sm text-text-tertiary">
            <span className="text-text-secondary">{stats.fixSuccessRate}%</span> of seniors apply the correct fix on first try
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Your Run Analysis — Compares flagged lines against real buggy zones
 */
function YourRunAnalysis({
  flaggedLines,
  buggyZones,
}: {
  flaggedLines: FlaggedLine[];
  buggyZones: BuggyZone[];
}) {
  // Check if a flagged line falls within any buggy zone
  function isLineInBuggyZone(flag: FlaggedLine): boolean {
    return buggyZones.some(
      (zone) =>
        zone.file === flag.file &&
        flag.lineNumber >= zone.startLine &&
        flag.lineNumber <= zone.endLine
    );
  }

  const hits = flaggedLines.filter(isLineInBuggyZone);
  const hasHits = hits.length > 0;

  if (flaggedLines.length === 0) {
    return (
      <Card className="border-border-default">
        <h3 className="mb-4 font-display text-xl text-text-primary">
          Your Investigation Analysis
        </h3>
        <p className="text-sm text-text-tertiary">
          You did not flag any lines during the investigation phase.
        </p>
      </Card>
    );
  }

  return (
    <Card className="border-border-default">
      <h3 className="mb-4 font-display text-xl text-text-primary">
        Your Investigation Analysis
      </h3>

      {/* Flagged lines list */}
      <div className="mb-4 space-y-2">
        {flaggedLines.map((flag, i) => {
          const isHit = isLineInBuggyZone(flag);
          const fileName = flag.file.split('/').pop() || flag.file;
          return (
            <div
              key={i}
              className={`flex items-center justify-between rounded-lg border px-4 py-2 ${
                isHit
                  ? "border-success/30 bg-success-soft"
                  : "border-danger/30 bg-danger-soft"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`font-mono text-sm ${isHit ? "text-success" : "text-danger"}`}>
                  {fileName} : L{flag.lineNumber}
                </span>
              </div>
              <span className={`text-xs font-medium ${isHit ? "text-success" : "text-danger"}`}>
                {isHit ? "✓ Target Hit" : "✗ Red Herring"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Summary paragraph */}
      <div className={`rounded-lg border p-4 ${hasHits ? "border-success/20 bg-success-soft/50" : "border-warning/20 bg-warning-soft/50"}`}>
        <p className="text-sm text-text-secondary">
          {hasHits ? (
            <>
              <span className="font-medium text-success">Sharp diagnostic eye.</span>{" "}
              You isolated the bug zone before even formulating the formal diagnosis.
              This drastically reduces recovery time in production.
            </>
          ) : (
            <>
              <span className="font-medium text-warning">You went off track during the visual code inspection.</span>{" "}
              You focused on areas that did not affect the subscription lifecycle.
              Re-read the briefing and consider which cleanup patterns are critical in React.
            </>
          )}
        </p>
      </div>
    </Card>
  );
}

/**
 * Silent Hunter Phase — Code investigation with line flagging (no immediate feedback)
 * Now with interactive git blame: when user runs `git blame <file>`, blame metadata
 * appears inline in the code viewer — a discriminating signal for recent changes.
 */
function SilentHunterPhase({
  incident,
  selectedFile,
  setSelectedFile,
  currentFile,
  flaggedLines,
  toggleLineFlag,
  isLineFlagged,
  onSubmitDiagnosis,
}: {
  incident: IncidentRunnerProps["incident"];
  selectedFile: string;
  setSelectedFile: (path: string) => void;
  currentFile: IncidentFile | undefined;
  flaggedLines: FlaggedLine[];
  toggleLineFlag: (file: string, lineNumber: number) => void;
  isLineFlagged: (file: string, lineNumber: number) => boolean;
  onSubmitDiagnosis: () => void;
}) {
  // Track which file has blame visible (activated via terminal command)
  const [blameActiveForFile, setBlameActiveForFile] = useState<string | null>(null);

  // Build terminal commands from gitHistory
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
    "git blame Dashboard.tsx": { output: incident.gitHistory.blame, outputType: "blame" },
  };

  // Add git blame for all files
  incident.files.forEach((file) => {
    const fileName = file.name;
    const filePath = file.path;
    terminalCommands[`git blame ${fileName}`] = { output: incident.gitHistory.blame, outputType: "blame" };
    terminalCommands[`git blame ${filePath}`] = { output: incident.gitHistory.blame, outputType: "blame" };
  });

  commits.forEach((commit: GitCommit) => {
    if (commit.diff) {
      terminalCommands[`git show ${commit.hash}`] = {
        output: `commit ${commit.hash}
Author: ${commit.author}
Date:   ${commit.date}

    ${commit.message}

${commit.diff}`,
        outputType: "diff",
      };
    }
  });

  // Handle terminal command execution — detect git blame and activate inline blame
  function handleTerminalCommand(command: string) {
    const blameMatch = command.match(/^git blame\s+(.+)$/);
    if (blameMatch) {
      const targetFile = blameMatch[1].trim();
      // Find matching file by name or path
      const matchedFile = incident.files.find(
        (f) => f.name === targetFile || f.path === targetFile || f.path.endsWith(`/${targetFile}`)
      );
      if (matchedFile && incident.gitHistory.blameData?.[matchedFile.path]) {
        setBlameActiveForFile(matchedFile.path);
        // Auto-switch to the blamed file
        setSelectedFile(matchedFile.path);
      }
    }
  }

  // Get blame data for current file
  const currentBlameData = blameActiveForFile === currentFile?.path
    ? incident.gitHistory.blameData?.[currentFile.path]
    : undefined;

  return (
    <div className="flex flex-col gap-4">
      {/* Compact header bar: title + clues + submit + tip all in one row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-accent bg-surface p-3">
        {/* Left: Title */}
        <div className="flex items-center gap-3">
          <h3 className="font-display text-base text-text-primary">
            Investigate the Code
          </h3>
          <span className="hidden text-sm text-text-tertiary sm:inline">
            Click suspicious lines to flag them
          </span>
        </div>

        {/* Right: Clues + Submit + Tip */}
        <div className="flex items-center gap-3">
          {/* Collected Clues — compact inline display */}
          <div className="flex items-center gap-2">
            {flaggedLines.length > 0 ? (
              flaggedLines.map((flag, i) => {
                const fileName = flag.file.split('/').pop() || flag.file;
                return (
                  <div
                    key={i}
                    className="flex items-center gap-1.5 rounded-md border border-danger/30 bg-danger-soft px-2 py-1"
                  >
                    <span className="font-mono text-xs text-danger">
                      {fileName}:L{flag.lineNumber}
                    </span>
                    <button
                      onClick={() => toggleLineFlag(flag.file, flag.lineNumber)}
                      className="rounded p-0.5 text-danger/70 transition-colors hover:bg-danger/20 hover:text-danger"
                    >
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                );
              })
            ) : (
              <span className="text-xs text-text-tertiary">
                {MAX_FLAGS} flags available
              </span>
            )}
            <span className="font-mono text-xs text-text-tertiary">
              ({flaggedLines.length}/{MAX_FLAGS})
            </span>
          </div>

          {/* Submit Button */}
          <Button
            onClick={onSubmitDiagnosis}
            disabled={flaggedLines.length === 0}
            size="sm"
          >
            Submit Diagnosis →
          </Button>

          {/* Tip — icon with tooltip on hover */}
          <div className="group relative">
            <button className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary transition-colors hover:bg-surface-muted hover:text-text-secondary">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
              </svg>
            </button>
            <div className="pointer-events-none absolute right-0 top-full z-10 mt-2 w-64 rounded-lg border border-border-default bg-surface p-3 opacity-0 shadow-lg transition-opacity group-hover:pointer-events-auto group-hover:opacity-100">
              <p className="text-xs text-text-secondary">
                <strong className="text-text-primary">Tip:</strong> Use the terminal to explore
                the git history. Recent commits often reveal the cause.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Code Editor + Terminal — full width now */}
      <div className="flex flex-col overflow-hidden rounded-lg border border-border-default">
        {/* File tabs */}
        <div className="flex items-center gap-1 border-b border-border-default bg-surface-muted px-2">
          {incident.files.map((file) => {
            const fileFlagCount = flaggedLines.filter((f) => f.file === file.path).length;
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
                <svg
                  className="h-4 w-4 text-blue-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"
                  />
                </svg>
                {file.name}
                {hasBlame && (
                  <span className="rounded bg-warning/20 px-1 py-0.5 text-[9px] font-medium text-warning">
                    BLAME
                  </span>
                )}
                {fileFlagCount > 0 && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[10px] font-semibold text-white">
                    {fileFlagCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Code viewer with silent line flagging + blame */}
        {currentFile && (
          <SilentCodeViewer
            code={currentFile.content}
            language={currentFile.language}
            filePath={currentFile.path}
            isLineFlagged={isLineFlagged}
            toggleLineFlag={toggleLineFlag}
            maxFlags={MAX_FLAGS}
            currentFlagCount={flaggedLines.length}
            blameData={currentBlameData}
          />
        )}
      </div>

      {/* Terminal Panel */}
      <Terminal
        commands={terminalCommands}
        usage="git log, git show <hash>, or git blame <file>"
        onCommandExecuted={handleTerminalCommand}
      />
    </div>
  );
}

/**
 * Silent Code Viewer — No immediate feedback on clicks, just toggles flags.
 * When blameData is provided, displays a blame column next to line numbers
 * showing commit hash, author, and date — the discriminating signal for
 * identifying recent changes that correlate with the bug timeline.
 */
function SilentCodeViewer({
  code,
  language,
  filePath,
  isLineFlagged,
  toggleLineFlag,
  maxFlags,
  currentFlagCount,
  blameData,
}: {
  code: string;
  language: string;
  filePath: string;
  isLineFlagged: (file: string, lineNumber: number) => boolean;
  toggleLineFlag: (file: string, lineNumber: number) => void;
  maxFlags: number;
  currentFlagCount: number;
  blameData?: BlameLineInfo[];
}) {
  const lines = code.split("\n");

  // Map language to Prism grammar
  const prismLang = language === "typescript" ? "tsx" : language;
  const grammar = Prism.languages[prismLang] || Prism.languages.javascript;

  // Highlight each line individually
  const highlightedLines = useMemo(() => {
    return lines.map((line) => {
      if (!line.trim()) return "";
      return Prism.highlight(line, grammar, prismLang);
    });
  }, [lines, grammar, prismLang]);

  function handleLineClick(lineNumber: number) {
    const isFlagged = isLineFlagged(filePath, lineNumber);
    // Only allow adding if under limit, always allow removing
    if (isFlagged || currentFlagCount < maxFlags) {
      toggleLineFlag(filePath, lineNumber);
    }
  }

  // Detect if a blame entry is "recent" (contains "d ago" with single digit = within ~9 days)
  function isRecentChange(date: string): boolean {
    const match = date.match(/^(\d+)d/);
    if (match) {
      const days = parseInt(match[1], 10);
      return days <= 10;
    }
    return false;
  }

  return (
    <div className="overflow-x-auto bg-terminal-bg">
      <pre className="p-4">
        <code className={`language-${prismLang}`}>
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const isFlagged = isLineFlagged(filePath, lineNum);
            const canAddMore = currentFlagCount < maxFlags;
            const blame = blameData?.[idx];
            const isRecent = blame && isRecentChange(blame.date);

            return (
              <div
                key={lineNum}
                onClick={() => handleLineClick(lineNum)}
                className={`flex cursor-pointer transition-colors ${
                  isFlagged
                    ? "bg-danger/15 border-l-2 border-danger"
                    : canAddMore
                    ? "hover:bg-white/5"
                    : "opacity-70"
                }`}
              >
                {/* Line number */}
                <span
                  className={`w-10 shrink-0 select-none pr-2 text-right font-mono text-xs ${
                    isFlagged ? "text-danger font-semibold" : "text-text-tertiary"
                  }`}
                >
                  {lineNum}
                </span>

                {/* Blame column — only visible when blameData is active */}
                {blameData && (
                  <span
                    className={`w-44 shrink-0 select-none overflow-hidden text-ellipsis whitespace-nowrap border-r border-white/5 pr-3 font-mono text-[10px] ${
                      isRecent ? "text-warning/80" : "text-text-tertiary/50"
                    }`}
                    title={blame ? `${blame.hash} · ${blame.author} · ${blame.date}` : undefined}
                  >
                    {blame ? (
                      <>
                        <span className={isRecent ? "text-warning" : "text-text-tertiary/60"}>
                          {blame.hash}
                        </span>
                        <span className="mx-1">·</span>
                        <span>{blame.author}</span>
                        <span className="mx-1">·</span>
                        <span className={isRecent ? "font-medium" : ""}>{blame.date}</span>
                      </>
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </span>
                )}

                {/* Code content */}
                <span
                  className="flex-1 font-mono text-sm whitespace-pre pl-2"
                  dangerouslySetInnerHTML={{
                    __html: highlightedLines[idx] || (line ? escapeHtml(line) : " "),
                  }}
                />

                {/* Flag indicator */}
                {isFlagged && (
                  <span className="shrink-0 px-2 text-danger">
                    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z" />
                    </svg>
                  </span>
                )}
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
