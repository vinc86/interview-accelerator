"use client";

import { useState, useEffect } from "react";
import { Button, Card, Badge } from "@/components";

interface LadderRung {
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

const LADDER_RUNGS: LadderRung[] = [
  {
    rung: 1,
    title: "Event Loop Basics",
    difficulty: "junior",
    prompt: "What will be logged first?",
    options: [
      { id: "a", label: "setTimeout callback", isCorrect: false },
      { id: "b", label: "Promise.then callback", isCorrect: true },
      { id: "c", label: "They run in parallel", isCorrect: false },
    ],
  },
  {
    rung: 2,
    title: "Closure Behavior",
    difficulty: "junior",
    prompt: "After the loop, what does arr[0]() return?",
    options: [
      { id: "a", label: "0", isCorrect: false },
      { id: "b", label: "3", isCorrect: true },
      { id: "c", label: "undefined", isCorrect: false },
    ],
  },
  {
    rung: 3,
    title: "React Re-render",
    difficulty: "mid",
    prompt: "Why does this component re-render infinitely?",
    options: [
      { id: "a", label: "Missing dependency in useEffect", isCorrect: false },
      { id: "b", label: "Object reference changes on every render", isCorrect: true },
      { id: "c", label: "State is mutated directly", isCorrect: false },
    ],
  },
  {
    rung: 4,
    title: "Memory Leak Pattern",
    difficulty: "senior",
    prompt: "Which pattern causes memory leaks in this subscription code?",
    options: [
      { id: "a", label: "Event listener not removed on unmount", isCorrect: true },
      { id: "b", label: "Closure captures too much context", isCorrect: false },
      { id: "c", label: "WeakMap should be used instead of Map", isCorrect: false },
    ],
  },
  {
    rung: 5,
    title: "Concurrent Rendering",
    difficulty: "senior",
    prompt: "Why might this component show stale data with concurrent features?",
    options: [
      { id: "a", label: "Missing Suspense boundary", isCorrect: false },
      { id: "b", label: "External store not useSyncExternalStore-aware", isCorrect: true },
      { id: "c", label: "useTransition timeout too short", isCorrect: false },
    ],
  },
];

type LadderState = "intro" | "running" | "complete";

export function CalibrationLadder() {
  const [state, setState] = useState<LadderState>("intro");
  const [currentRung, setCurrentRung] = useState(0);
  const [stumbles, setStumbles] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showResult, setShowResult] = useState(false);
  const [breakingPoint, setBreakingPoint] = useState<number | null>(null);

  const rung = LADDER_RUNGS[currentRung];
  const isLastRung = currentRung === LADDER_RUNGS.length - 1;

  function handleStart() {
    setState("running");
    setCurrentRung(0);
    setStumbles(0);
    setAnswers({});
    setShowResult(false);
    setBreakingPoint(null);
  }

  function handleAnswer(optionId: string) {
    if (showResult) return;
    setAnswers((prev) => ({ ...prev, [currentRung]: optionId }));
  }

  function handleSubmit() {
    const selectedOption = rung.options.find((o) => o.id === answers[currentRung]);
    const isCorrect = selectedOption?.isCorrect ?? false;

    setShowResult(true);

    if (!isCorrect) {
      const newStumbles = stumbles + 1;
      setStumbles(newStumbles);

      if (newStumbles >= 2) {
        setBreakingPoint(currentRung + 1);
        setTimeout(() => setState("complete"), 1500);
        return;
      }
    }
  }

  function handleNext() {
    if (isLastRung) {
      setState("complete");
    } else {
      setCurrentRung((prev) => prev + 1);
      setShowResult(false);
    }
  }

  if (state === "intro") {
    return (
      <Card className="text-center">
        <div className="mx-auto max-w-md py-8">
          <div className="mb-6 flex justify-center">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="mx-1 flex h-10 w-10 items-center justify-center rounded-full border border-border-default font-mono text-sm text-text-secondary"
              >
                {n}
              </div>
            ))}
          </div>
          <h2 className="font-display text-xl text-text-primary">
            How it works
          </h2>
          <p className="mt-4 text-text-secondary">
            You'll face 5 progressively harder questions. The ladder stops after
            two wrong answers — that's your breaking point, the level where
            your deep-dive should begin.
          </p>
          <Button onClick={handleStart} className="mt-8">
            Start the ladder
          </Button>
        </div>
      </Card>
    );
  }

  if (state === "complete") {
    const correctCount = Object.entries(answers).filter(([idx, answerId]) => {
      const rungData = LADDER_RUNGS[parseInt(idx)];
      return rungData.options.find((o) => o.id === answerId)?.isCorrect;
    }).length;

    return (
      <Card className="text-center">
        <div className="mx-auto max-w-md py-8">
          <div className="mb-6 flex justify-center">
            {LADDER_RUNGS.map((r, idx) => {
              const answer = answers[idx];
              const isCorrect = r.options.find((o) => o.id === answer)?.isCorrect;
              const wasAttempted = answer !== undefined;

              return (
                <div
                  key={r.rung}
                  className={`
                    mx-1 flex h-10 w-10 items-center justify-center rounded-full font-mono text-sm
                    ${!wasAttempted ? "border border-border-default text-text-tertiary" : ""}
                    ${wasAttempted && isCorrect ? "bg-success text-white" : ""}
                    ${wasAttempted && !isCorrect ? "bg-danger text-white" : ""}
                  `}
                >
                  {r.rung}
                </div>
              );
            })}
          </div>

          <h2 className="font-display text-xl text-text-primary">
            {breakingPoint
              ? `Breaking point: Rung ${breakingPoint}`
              : "Ladder complete"}
          </h2>

          <p className="mt-4 text-text-secondary">
            {breakingPoint ? (
              <>
                You got {correctCount} correct before hitting your breaking point at
                the <strong>{LADDER_RUNGS[breakingPoint - 1]?.difficulty}</strong> level.
                This is where your deep-dive should focus.
              </>
            ) : (
              <>
                You completed the ladder with {correctCount} out of 5 correct.
                {correctCount === 5
                  ? " Impressive — you're ready for senior-level challenges."
                  : " Review the areas where you stumbled."}
              </>
            )}
          </p>

          <div className="mt-8 flex justify-center gap-4">
            <Button variant="secondary" onClick={handleStart}>
              Try again
            </Button>
            <Button onClick={() => (window.location.href = "/scenarios")}>
              Explore scenarios
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex">
            {LADDER_RUNGS.map((r, idx) => {
              const isCurrent = idx === currentRung;
              const isPast = idx < currentRung;
              const answer = answers[idx];
              const isCorrect = r.options.find((o) => o.id === answer)?.isCorrect;

              return (
                <div
                  key={r.rung}
                  className={`
                    mx-0.5 flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs transition-all
                    ${isCurrent ? "bg-primary text-on-primary" : ""}
                    ${isPast && isCorrect ? "bg-success text-white" : ""}
                    ${isPast && !isCorrect ? "bg-danger text-white" : ""}
                    ${!isCurrent && !isPast ? "border border-border-default text-text-tertiary" : ""}
                  `}
                >
                  {r.rung}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-tertiary">Stumbles:</span>
          <span className={`font-mono text-sm ${stumbles > 0 ? "text-danger" : "text-text-secondary"}`}>
            {stumbles}/2
          </span>
        </div>
      </div>

      <Card>
        <div className="mb-4 flex items-center gap-3">
          <span className="font-mono text-lg text-primary-text">
            Rung {rung.rung}
          </span>
          <Badge>{rung.difficulty}</Badge>
        </div>

        <h3 className="mb-2 font-display text-lg text-text-primary">
          {rung.title}
        </h3>
        <p className="mb-6 text-text-secondary">{rung.prompt}</p>

        <div className="space-y-3">
          {rung.options.map((option) => {
            const isSelected = answers[currentRung] === option.id;
            const isCorrect = showResult && option.isCorrect;
            const isWrong = showResult && isSelected && !option.isCorrect;

            return (
              <button
                key={option.id}
                onClick={() => handleAnswer(option.id)}
                disabled={showResult}
                className={`
                  w-full rounded-lg border p-4 text-left transition-all
                  ${isCorrect ? "border-success bg-success-soft" : ""}
                  ${isWrong ? "border-danger bg-danger-soft" : ""}
                  ${isSelected && !showResult ? "border-primary ring-1 ring-primary" : ""}
                  ${!isSelected && !showResult ? "border-border-default hover:border-border-strong" : ""}
                  ${showResult && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""}
                `}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end">
          {!showResult ? (
            <Button
              onClick={handleSubmit}
              disabled={!answers[currentRung]}
            >
              Check answer
            </Button>
          ) : (
            <Button onClick={handleNext}>
              {isLastRung ? "See results" : "Next rung →"}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
