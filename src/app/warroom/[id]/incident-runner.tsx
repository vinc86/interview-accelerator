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
import { discoverConcepts, getDiscoveredConcepts } from "@/lib/discovered-concepts";

interface IncidentFile {
  path: string;
  language: string;
  content: string;
  buggyLines?: number[];
}

interface FixChoice {
  id: string;
  label: string;
  diff: string;
  isCorrect: boolean;
}

interface RootCauseOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface CommitLog {
  hash: string;
  author: string;
  date: string;
  message: string;
  isCulprit?: boolean;
  diff?: string;
}

interface IncidentData {
  id: string;
  title: string;
  briefing: string;
  objectives: string[];
  commits: CommitLog[];
  gitBlame: string;
  files: IncidentFile[];
  rootCauseOptions: RootCauseOption[];
  fixChoices: FixChoice[];
  solution: {
    explanation: string;
    rootCause: string;
    buggyCode: string;
    fix: string;
    postMortemExtras?: string;
  };
}

type Phase = "briefing" | "hunt" | "diagnose" | "fix" | "solution";

export function IncidentRunner({ incident }: { incident: IncidentData }) {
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


  // Scoring
  const [score, setScore] = useState(0);

  // Concept discovery
  const [newlyDiscovered, setNewlyDiscovered] = useState<TechConcept[]>([]);
  const [showDiscoveryToast, setShowDiscoveryToast] = useState(false);

  const currentFile = incident.files.find((f) => f.path === selectedFile);
  const buggyLines = currentFile?.buggyLines || [];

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
    let huntScore = 0;
    selectedLines.forEach((line) => {
      if (buggyLines.includes(line)) {
        huntScore += 10;
      } else {
        huntScore -= 5;
      }
    });
    // Bonus for finding all buggy lines
    const foundAll = buggyLines.every((l) => selectedLines.has(l));
    if (foundAll) huntScore += 15;

    setScore((prev) => prev + Math.max(0, huntScore));
    setHuntSubmitted(true);
  }

  function submitCause() {
    const correct = incident.rootCauseOptions.find((o) => o.id === selectedCause)?.isCorrect;
    if (correct) {
      setScore((prev) => prev + 25);
    }
    setCauseSubmitted(true);
  }

  function submitFix() {
    const correct = incident.fixChoices.find((c) => c.id === selectedFix)?.isCorrect;
    if (correct) {
      setScore((prev) => prev + 20);
    }
    setFixSubmitted(true);
  }

  function getStars() {
    const maxScore = buggyLines.length * 10 + 15 + 25 + 20; // hunt + bonus + diagnose + fix-choice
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
    setScore(0);
    setNewlyDiscovered([]);
    setShowDiscoveryToast(false);
  }

  // Trigger concept discovery when entering solution phase
  useEffect(() => {
    if (phase === "solution") {
      const incidentConcepts = getConceptsForIncident(incident.id);
      const conceptIds = incidentConcepts.map((c) => c.id);
      const newIds = discoverConcepts(conceptIds);

      if (newIds.length > 0) {
        const discovered = incidentConcepts.filter((c) => newIds.includes(c.id));
        setNewlyDiscovered(discovered);
        setShowDiscoveryToast(true);
      }
    }
  }, [phase, incident.id]);


  return (
    <div>
      {/* Progress & Score Bar */}
      <div className="mb-6 flex items-center justify-between rounded-lg border border-border-default bg-surface p-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            {(["briefing", "hunt", "diagnose", "fix", "solution"] as Phase[]).map((p, i) => {
              const phases: Phase[] = ["briefing", "hunt", "diagnose", "fix", "solution"];
              const currentIndex = phases.indexOf(phase);
              return (
                <div
                  key={p}
                  className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs
                    ${phase === p ? "bg-primary text-on-primary" : ""}
                    ${currentIndex > i ? "bg-success text-white" : ""}
                    ${currentIndex < i ? "bg-surface-muted text-text-tertiary" : ""}
                  `}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>
        </div>
        <div className="text-sm">
          <span className="text-text-tertiary">Score:</span>{" "}
          <span className="font-mono text-primary-text">{score}</span>
        </div>
      </div>

      {/* Briefing Phase */}
      {phase === "briefing" && (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <Markdown>{incident.briefing}</Markdown>
            </Card>
          </div>
          <div className="space-y-4">
            <Card>
              <h3 className="mb-4 font-display text-lg text-text-primary">
                Objectives
              </h3>
              <ul className="space-y-2">
                {incident.objectives.map((obj, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-muted font-mono text-xs text-text-tertiary">
                      {i + 1}
                    </span>
                    <span className="text-text-secondary">{obj}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Button onClick={() => setPhase("hunt")} className="w-full">
              Start investigation →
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
              What is the Root Cause?
            </h3>
            <p className="text-sm text-text-secondary">
              Select the most accurate explanation. +25 points for correct answer.
            </p>
          </Card>

          <div className="space-y-3">
            {incident.rootCauseOptions.map((option) => {
              const isSelected = selectedCause === option.id;
              const isCorrect = causeSubmitted && option.isCorrect;
              const isWrong = causeSubmitted && isSelected && !option.isCorrect;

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
              Which fix actually stops the leak?
            </h3>
            <p className="text-sm text-text-secondary">
              Select the correct fix. +20 points for correct answer.
            </p>
          </Card>

          <div className="space-y-4">
            {incident.fixChoices.map((choice) => {
              const isSelected = selectedFix === choice.id;
              const isCorrect = fixSubmitted && choice.isCorrect;
              const isWrong = fixSubmitted && isSelected && !choice.isCorrect;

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
              <Button onClick={() => setPhase("solution")} className="w-full">
                View Solution →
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

          {/* Solution */}
          <Card className="border-success-border">
            <h3 className="mb-4 font-display text-xl text-text-primary">
              Solution
            </h3>
            <div className="space-y-6">
              <div>
                <h4 className="mb-2 text-sm font-medium text-success">Root Cause</h4>
                <Markdown>{incident.solution.rootCause}</Markdown>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-medium text-success">Explanation</h4>
                <Markdown>{incident.solution.explanation}</Markdown>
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
                    <CodeBlock code={incident.solution.buggyCode} language="typescript" />
                  </div>
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-xs text-success">✓</span>
                      <span className="text-sm font-medium text-success">After (fixed)</span>
                    </div>
                    <CodeBlock code={incident.solution.fix} language="typescript" />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Post-Mortem Example */}
          <Card>
            <h3 className="mb-4 font-display text-xl text-text-primary">
              Post-Mortem
            </h3>
            <div className="rounded-lg border border-border-default bg-surface-muted p-5 font-mono text-sm leading-relaxed">
              <div className="space-y-4 text-text-secondary">
                <div>
                  <span className="font-medium text-text-primary">## Incident Summary</span>
                  <p className="mt-1">
                    On Monday at 09:15 CET, enterprise customers reported the analytics dashboard becoming unresponsive after 2-4 hours of use. Chrome Task Manager showed memory climbing from ~150MB to 2GB+ before tab crash. 3 accounts affected, causing users to refresh every 1-2 hours.
                  </p>
                </div>

                <div>
                  <span className="font-medium text-text-primary">## Timeline</span>
                  <ul className="mt-1 space-y-0.5">
                    <li>09:15 — First customer report via Customer Success</li>
                    <li>09:30 — Engineering notified, investigation started</li>
                    <li>10:15 — Reproduced locally with DevTools Memory panel</li>
                    <li>10:45 — Root cause identified: missing useEffect cleanup</li>
                    <li>11:30 — Fix deployed to production</li>
                    <li>11:45 — Customers confirmed resolution</li>
                  </ul>
                </div>

                <div>
                  <span className="font-medium text-text-primary">## Root Cause</span>
                  <p className="mt-1">
                    The Dashboard component subscribed to analyticsService on mount but never unsubscribed on unmount. Each navigation cycle added a new callback to the service's listener Set, holding references to stale React component state. Memory grew unbounded as callbacks accumulated.
                  </p>
                </div>

                <div>
                  <span className="font-medium text-text-primary">## Impact</span>
                  <ul className="mt-1 space-y-0.5">
                    <li>Users affected: 3 enterprise accounts (~50 users)</li>
                    <li>Duration: ~5 days (since last deploy)</li>
                    <li>Workaround: manual refresh every 1-2 hours</li>
                  </ul>
                </div>

                <div>
                  <span className="font-medium text-text-primary">## Resolution</span>
                  <p className="mt-1">
                    Added cleanup function to useEffect that calls analyticsService.unsubscribe() on unmount. Used named callback reference to ensure the same function is passed to both subscribe and unsubscribe.
                  </p>
                </div>

                <div>
                  <span className="font-medium text-text-primary">## Prevention</span>
                  <ul className="mt-1 space-y-0.5">
                    <li>☑ Add ESLint rule: react-hooks/exhaustive-deps with cleanup warning</li>
                    <li>☑ Code review checklist: verify useEffect cleanup for subscriptions</li>
                    <li>☑ Add memory regression test for long-running dashboard sessions</li>
                    <li>☑ Document subscription pattern in team wiki</li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>

          {/* Post-Mortem Extras: Pattern, Signals, Confutations */}
          {incident.solution.postMortemExtras && (
            <Card>
              <Markdown>{incident.solution.postMortemExtras}</Markdown>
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

          <div className="flex justify-center gap-4">
            <Button variant="secondary" onClick={resetIncident}>
              Try again
            </Button>
            <Button onClick={() => (window.location.href = "/warroom")}>
              Back to War Room
            </Button>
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
  incident: IncidentData;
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
  // Build terminal commands
  const gitLogOutput = incident.commits
    .map((c) => `${c.hash} ${c.message} (${c.author}, ${c.date})`)
    .join("\n");

  const terminalCommands: Record<string, { output: string; outputType?: "diff" | "log" | "blame" }> = {
    "git log": { output: gitLogOutput, outputType: "log" },
    "git log --oneline": {
      output: incident.commits.map((c) => `${c.hash} ${c.message}`).join("\n"),
      outputType: "log",
    },
    [`git blame ${incident.files[0]?.path}`]: { output: incident.gitBlame, outputType: "blame" },
    "git blame Dashboard.tsx": { output: incident.gitBlame, outputType: "blame" },
  };

  incident.commits.forEach((commit) => {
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
              Click on the lines that contain the bug. +10 points per correct line, -5 for incorrect.
              Find all buggy lines for a +15 bonus.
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
                  {file.path.split("/").pop()}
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
              hint="Try: git log, git show <hash>, or git blame <file>"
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
