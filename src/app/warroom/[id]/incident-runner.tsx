"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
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
import { markIncidentComplete } from "@/lib/incident-progress";
import { getSolutionData } from "./actions";
import type {
  WarRoomIncident,
  IncidentFile,
  IncidentSolution,
  IncidentPostMortem,
  GitCommit,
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

export function IncidentRunner({ incident }: IncidentRunnerProps) {
  const [phase, setPhase] = useState<Phase>("briefing");
  const [selectedFile, setSelectedFile] = useState(incident.files[0]?.path);

  // Line hunting state
  const [selectedLines, setSelectedLines] = useState<Set<number>>(new Set());
  const [huntSubmitted, setHuntSubmitted] = useState(false);

  // Root cause state
  const [selectedCause, setSelectedCause] = useState<string | null>(null);
  const [causeSubmitted, setCauseSubmitted] = useState(false);

  // Fix choice state
  const [selectedFix, setSelectedFix] = useState<string | null>(null);
  const [fixSubmitted, setFixSubmitted] = useState(false);

  // Hypothesis state (FIX 7)
  const [selectedHypothesis, setSelectedHypothesis] = useState<string | null>(null);

  // Transfer check state (FIX 9)
  const [transferAnswer, setTransferAnswer] = useState<number | null>(null);
  const [transferSubmitted, setTransferSubmitted] = useState(false);

  // Scoring
  const [score, setScore] = useState(0);

  // Solution data — fetched only after fix phase is complete
  const [solutionData, setSolutionData] = useState<{
    solution: IncidentSolution;
    postMortem: IncidentPostMortem;
  } | null>(null);
  const [loadingSolution, setLoadingSolution] = useState(false);

  // Concept discovery
  const [newlyDiscovered, setNewlyDiscovered] = useState<TechConcept[]>([]);
  const [showDiscoveryToast, setShowDiscoveryToast] = useState(false);

  // Briefing drawer
  const [showBriefingDrawer, setShowBriefingDrawer] = useState(false);

  // Completion state
  const [markedComplete, setMarkedComplete] = useState(false);
  const [markingComplete, setMarkingComplete] = useState(false);

  const currentFile = incident.files.find((f) => f.path === selectedFile);
  const buggyLinesForFile = incident.findTheBug.buggyLines.find(
    (bl) => bl.file === selectedFile
  );
  const buggyLines = buggyLinesForFile?.lines || [];

  function toggleLine(lineNum: number) {
    if (huntSubmitted) return;
    const newSelected = new Set(selectedLines);
    if (newSelected.has(lineNum)) {
      newSelected.delete(lineNum);
    } else {
      newSelected.add(lineNum);
    }
    setSelectedLines(newSelected);
  }

  function submitHunt() {
    const { pointsPerCorrectLine, penaltyPerWrongLine, bonusAllFound } =
      incident.findTheBug.scoring;
    let huntScore = 0;

    selectedLines.forEach((line) => {
      if (buggyLines.includes(line)) {
        huntScore += pointsPerCorrectLine;
      } else {
        huntScore -= penaltyPerWrongLine;
      }
    });

    const foundAll = buggyLines.every((l) => selectedLines.has(l));
    if (foundAll) huntScore += bonusAllFound;

    setScore((prev) => prev + Math.max(0, huntScore));
    setHuntSubmitted(true);
  }

  function submitCause() {
    const correctIndex = incident.rootCause.correctIndex;
    const selectedIndex = incident.rootCause.options.findIndex(
      (o) => o.id === selectedCause
    );
    if (selectedIndex === correctIndex) {
      setScore((prev) => prev + incident.rootCause.points);
    }
    setCauseSubmitted(true);
  }

  function submitFix() {
    const selectedOption = incident.fixChoice.options.find(
      (c) => c.id === selectedFix
    );
    if (selectedOption?.correct) {
      setScore((prev) => prev + incident.fixChoice.points);
    }
    setFixSubmitted(true);
  }

  async function enterSolutionPhase() {
    setLoadingSolution(true);
    try {
      const data = await getSolutionData(incident.slug);
      if (data) {
        setSolutionData(data as { solution: IncidentSolution; postMortem: IncidentPostMortem });
      }
    } finally {
      setLoadingSolution(false);
      setPhase("solution");
    }
  }

  function getStars() {
    const { pointsPerCorrectLine, bonusAllFound } = incident.findTheBug.scoring;
    const maxHunt = buggyLines.length * pointsPerCorrectLine + bonusAllFound;
    const maxScore = maxHunt + incident.rootCause.points + incident.fixChoice.points;
    const percentage = score / maxScore;

    if (percentage >= 0.9) return 3;
    if (percentage >= 0.6) return 2;
    return 1;
  }

  function resetIncident() {
    setPhase("briefing");
    setSelectedLines(new Set());
    setHuntSubmitted(false);
    setSelectedCause(null);
    setCauseSubmitted(false);
    setSelectedFix(null);
    setFixSubmitted(false);
    setSelectedHypothesis(null);
    setTransferAnswer(null);
    setTransferSubmitted(false);
    setScore(0);
    setSolutionData(null);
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

  return (
    <div>
      {/* Progress & Score Bar */}
      <div className="mb-6 rounded-xl border border-border-default bg-surface p-4">
        <div className="flex items-center justify-between">
          {/* Step indicators */}
          <div className="flex items-center gap-1">
            {([
              { key: "briefing", label: "Briefing" },
              { key: "hypothesis", label: "Hypothesis" },
              { key: "hunt", label: "Find Bug" },
              { key: "diagnose", label: "Diagnose" },
              { key: "fix", label: "Fix" },
              { key: "solution", label: "Solution" },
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

          {/* Right side: briefing button + score */}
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
            <div className="flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-1.5">
              <svg className="h-4 w-4 text-warning" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span className="font-mono text-sm font-semibold text-text-primary">{score}</span>
            </div>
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
                Start investigation →
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Hypothesis Phase (FIX 7) */}
      {phase === "hypothesis" && (
        <div className="mx-auto max-w-2xl">
          <Card className="mb-6 border-primary-accent">
            <h3 className="mb-2 font-display text-lg text-text-primary">
              {incident.hypothesis.question}
            </h3>
            <p className="text-sm text-text-secondary">
              No points — commit to a theory. Real incident response starts with a hypothesis, not with the code.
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
              onClick={() => setPhase("hunt")}
              disabled={!selectedHypothesis}
              className="w-full"
            >
              Continue to investigation →
            </Button>
          </div>
        </div>
      )}

      {/* Line Hunting Phase */}
      {phase === "hunt" && (
        <HuntPhase
          incident={incident}
          selectedFile={selectedFile}
          setSelectedFile={setSelectedFile}
          currentFile={currentFile}
          selectedLines={selectedLines}
          buggyLines={buggyLines}
          toggleLine={toggleLine}
          huntSubmitted={huntSubmitted}
          submitHunt={submitHunt}
          onNext={() => setPhase("diagnose")}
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
              Select the most accurate explanation. +{incident.rootCause.points} points for correct answer.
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
                Submit answer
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
              Select the correct fix. +{incident.fixChoice.points} points for correct answer.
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
                        <span className="text-xs text-danger">Incorrect</span>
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
                Submit answer
              </Button>
            ) : (
              <Button onClick={enterSolutionPhase} disabled={loadingSolution} className="w-full">
                {loadingSolution ? "Loading..." : "View Solution →"}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Solution Phase */}
      {phase === "solution" && (
        <div className="space-y-6">
          {/* Final Score */}
          <Card className="text-center">
            <div className="mb-4 flex justify-center gap-1">
              {[1, 2, 3].map((star) => (
                <svg
                  key={star}
                  className={`h-8 w-8 ${star <= getStars() ? "text-warning" : "text-border-default"}`}
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              ))}
            </div>
            <p className="text-2xl font-display text-text-primary">
              {score} points
            </p>
          </Card>

          {solutionData ? (
            <>
              {/* Your Run (FIX 8) */}
              <Card className="border-info-border">
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  Your Run
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-text-tertiary">Initial hypothesis:</span>
                    <span className="text-text-primary">
                      {incident.hypothesis.options.find((o) => o.id === selectedHypothesis)?.text || "None selected"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-text-tertiary">Diagnosis:</span>
                    <span className={selectedCause === incident.rootCause.options[incident.rootCause.correctIndex]?.id ? "text-success" : "text-danger"}>
                      {selectedCause === incident.rootCause.options[incident.rootCause.correctIndex]?.id ? "Correct" : "Incorrect"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-text-tertiary">Fix:</span>
                    <span className={incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct ? "text-success" : "text-danger"}>
                      {incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct ? "Correct" : "Incorrect"}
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
                      <div className="mt-4 rounded-lg border border-warning-border bg-warning-soft p-3">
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
              <Card className="border-success-border">
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  Solution
                </h3>
                <div className="space-y-6">
                  <div>
                    <h4 className="mb-2 text-sm font-medium text-success">Root Cause</h4>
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

              {/* The Pattern — always expanded */}
              <Card>
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  The Pattern
                </h3>
                <Markdown>{solutionData.postMortem.pattern}</Markdown>
              </Card>

              {/* What You Could Have Noticed — always expanded */}
              <Card>
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  What You Could Have Noticed Earlier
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

              {/* Transfer Check (FIX 9) */}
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
                      Check answer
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

              {/* How This Shows Up in Interviews (FIX 10) */}
              {solutionData.postMortem.interviewQuestions && solutionData.postMortem.interviewQuestions.length > 0 && (
                <Card>
                  <h3 className="mb-4 font-display text-xl text-text-primary">
                    How This Shows Up in Interviews
                  </h3>
                  <ul className="space-y-2">
                    {solutionData.postMortem.interviewQuestions.map((q, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <span className="mt-0.5 text-text-tertiary">•</span>
                        <span className="text-text-secondary italic">"{q}"</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {/* How You'd Tell This Story (FIX 10) */}
              {solutionData.postMortem.tellingTheStory && (
                <Card>
                  <h3 className="mb-4 font-display text-xl text-text-primary">
                    How You'd Tell This Story
                  </h3>
                  <div className="rounded-lg border border-border-default bg-surface-muted p-4">
                    <p className="text-sm leading-relaxed text-text-secondary">
                      {solutionData.postMortem.tellingTheStory}
                    </p>
                  </div>
                </Card>
              )}

              {/* Why Plausible Fixes Fail (FIX 8 — user's choice expanded first) */}
              <Card>
                <h3 className="mb-4 font-display text-xl text-text-primary">
                  {(() => {
                    const userChoseCorrect = incident.fixChoice.options.find((o) => o.id === selectedFix)?.correct;
                    return userChoseCorrect ? "Why Your Fix Works" : "Why the Plausible Fixes Fail";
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
                          <summary className={`cursor-pointer rounded-lg border p-4 ${isUserChoice ? "border-primary bg-primary-soft" : "border-border-default bg-surface-muted"}`}>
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

              {/* Post-Mortem Details — collapsed by default */}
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
              <p className="text-text-tertiary">Loading solution...</p>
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
                <span>View all concepts</span>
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
              <Button
                onClick={async () => {
                  setMarkingComplete(true);
                  await markIncidentComplete(incident.id, score, getStars());
                  setMarkedComplete(true);
                  setMarkingComplete(false);
                }}
                disabled={markingComplete}
                className="w-full max-w-xs"
              >
                {markingComplete ? "Saving..." : "Mark Complete"}
              </Button>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-sm font-medium text-success">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Completed
              </div>
            )}
            <div className="flex gap-4">
              <Button variant="secondary" onClick={resetIncident}>
                Try again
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

const lineHunterTheme = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    background: "var(--surface-muted)",
    margin: 0,
    padding: 0,
    fontSize: "0.8125rem",
    lineHeight: "1.7",
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    background: "transparent",
    fontSize: "0.8125rem",
  },
};

function LineHunter({
  code,
  language,
  filename,
  selectedLines,
  buggyLines,
  onToggleLine,
  showResults,
}: {
  code: string;
  language: string;
  filename: string;
  selectedLines: Set<number>;
  buggyLines: number[];
  onToggleLine: (line: number) => void;
  showResults: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border-default">
      <div className="flex items-center gap-2 border-b border-border-default bg-surface-muted px-4 py-2">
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
        <span className="font-mono text-xs text-text-secondary">{filename}</span>
      </div>
      <div className="overflow-x-auto">
        <SyntaxHighlighter
          language={language === "typescript" ? "tsx" : language}
          style={lineHunterTheme}
          showLineNumbers
          wrapLines
          lineNumberStyle={(lineNumber) => {
            const isSelected = selectedLines.has(lineNumber);
            const isBuggy = buggyLines.includes(lineNumber);
            const isCorrectHit = showResults && isSelected && isBuggy;
            const isWrongHit = showResults && isSelected && !isBuggy;
            const isMissed = showResults && !isSelected && isBuggy;

            return {
              minWidth: "3rem",
              paddingRight: "1rem",
              paddingLeft: "0.75rem",
              color: isCorrectHit
                ? "var(--success)"
                : isWrongHit
                  ? "var(--danger)"
                  : isMissed
                    ? "var(--warning)"
                    : isSelected && !showResults
                      ? "var(--primary-text)"
                      : "var(--text-tertiary)",
              userSelect: "none",
              fontWeight: isSelected || isMissed ? 600 : 400,
            };
          }}
          lineProps={(lineNumber) => {
            const isSelected = selectedLines.has(lineNumber);
            const isBuggy = buggyLines.includes(lineNumber);
            const isCorrectHit = showResults && isSelected && isBuggy;
            const isWrongHit = showResults && isSelected && !isBuggy;
            const isMissed = showResults && !isSelected && isBuggy;

            let backgroundColor = "transparent";
            let borderLeft = "3px solid transparent";

            if (isCorrectHit) {
              backgroundColor = "rgba(34, 197, 94, 0.15)";
              borderLeft = "3px solid var(--success)";
            } else if (isWrongHit) {
              backgroundColor = "rgba(239, 68, 68, 0.15)";
              borderLeft = "3px solid var(--danger)";
            } else if (isMissed) {
              backgroundColor = "rgba(234, 179, 8, 0.15)";
              borderLeft = "3px solid var(--warning)";
            } else if (isSelected && !showResults) {
              backgroundColor = "rgba(255, 68, 0, 0.15)";
              borderLeft = "3px solid var(--primary-accent)";
            }

            return {
              style: {
                backgroundColor,
                borderLeft,
                display: "block",
                cursor: showResults ? "default" : "pointer",
                paddingRight: "1rem",
              },
              onClick: () => !showResults && onToggleLine(lineNumber),
            };
          }}
        >
          {code.trim()}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}

function HuntPhase({
  incident,
  selectedFile,
  setSelectedFile,
  currentFile,
  selectedLines,
  buggyLines,
  toggleLine,
  huntSubmitted,
  submitHunt,
  onNext,
}: {
  incident: IncidentRunnerProps["incident"];
  selectedFile: string;
  setSelectedFile: (path: string) => void;
  currentFile: IncidentFile | undefined;
  selectedLines: Set<number>;
  buggyLines: number[];
  toggleLine: (line: number) => void;
  huntSubmitted: boolean;
  submitHunt: () => void;
  onNext: () => void;
}) {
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

  return (
    <div className="flex flex-col gap-4">
      {/* Instructions */}
      <Card className="border-primary-accent">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="mb-1 font-display text-lg text-text-primary">
              Find the Bug
            </h3>
            <p className="text-sm text-text-secondary">
              Click on the lines that contain the bug. +{incident.findTheBug.scoring.pointsPerCorrectLine} points per correct line, -{incident.findTheBug.scoring.penaltyPerWrongLine} for incorrect.
              Find all buggy lines for a +{incident.findTheBug.scoring.bonusAllFound} bonus.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Code Editor */}
        <div className="lg:col-span-2">
          <div className="flex flex-col overflow-hidden rounded-lg border border-border-default">
            {/* File tabs */}
            <div className="flex items-center gap-1 border-b border-border-default bg-surface-muted px-2">
              {incident.files.map((file) => (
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
                </button>
              ))}
            </div>

            {/* Code viewer with line selection */}
            {currentFile && (
              <LineHunter
                code={currentFile.content}
                language={currentFile.language}
                filename={currentFile.path}
                selectedLines={selectedLines}
                buggyLines={buggyLines}
                onToggleLine={toggleLine}
                showResults={huntSubmitted}
              />
            )}
          </div>

          {/* Terminal Panel */}
          <div className="mt-6">
            <Terminal
              commands={terminalCommands}
              usage="git log, git show <hash>, or git blame <file>"
            />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg text-text-primary">
                Selected Lines
              </h3>
              <span className="font-mono text-sm text-primary-text">
                {selectedLines.size}
              </span>
            </div>
            {selectedLines.size > 0 ? (
              <div className="flex flex-wrap gap-2">
                {Array.from(selectedLines).sort((a, b) => a - b).map((line) => (
                  <span
                    key={line}
                    className={`rounded-full px-2 py-1 font-mono text-xs
                      ${huntSubmitted
                        ? buggyLines.includes(line)
                          ? "bg-success-soft text-success"
                          : "bg-danger-soft text-danger"
                        : "bg-primary-soft text-primary-text"
                      }`}
                  >
                    L{line}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-tertiary">Click lines in the code</p>
            )}
          </Card>

          {!huntSubmitted ? (
            <Button
              onClick={submitHunt}
              disabled={selectedLines.size === 0}
              className="w-full"
            >
              Submit selection
            </Button>
          ) : (
            <div className="space-y-4">
              <Card className={buggyLines.every((l) => selectedLines.has(l)) ? "border-success" : "border-warning"}>
                <p className="text-sm text-text-secondary">
                  {buggyLines.every((l) => selectedLines.has(l))
                    ? `Found all ${buggyLines.length} buggy lines.`
                    : `Found ${buggyLines.filter((l) => selectedLines.has(l)).length} of ${buggyLines.length} buggy lines.`
                  }
                </p>
              </Card>
              <Button onClick={onNext} className="w-full">
                Next: Root Cause →
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
