"use client";

import { useState } from "react";
import { Button, Card, Badge, Markdown } from "@/components";
import type { CalibrationLadderRung } from "@/types/content";

interface CalibrationLadderProps {
  rungs: CalibrationLadderRung[];
}

type LadderState = "intro" | "running" | "complete";

export function CalibrationLadder({ rungs }: CalibrationLadderProps) {
  const [state, setState] = useState<LadderState>("intro");
  const [currentRung, setCurrentRung] = useState(0);
  const [stumbles, setStumbles] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showResult, setShowResult] = useState(false);
  const [breakingPoint, setBreakingPoint] = useState<number | null>(null);

  const rung = rungs[currentRung];
  const isLastRung = currentRung === rungs.length - 1;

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
            {rungs.map((r) => (
              <div
                key={r.rung}
                className="mx-1 flex h-10 w-10 items-center justify-center rounded-full border border-border-default font-mono text-sm text-text-secondary"
              >
                {r.rung}
              </div>
            ))}
          </div>
          <h2 className="font-display text-xl text-text-primary">
            How it works
          </h2>
          <p className="mt-4 text-text-secondary">
            You'll face {rungs.length} progressively harder questions. The ladder stops after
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
      const rungData = rungs[parseInt(idx)];
      return rungData.options.find((o) => o.id === answerId)?.isCorrect;
    }).length;

    return (
      <Card className="text-center">
        <div className="mx-auto max-w-md py-8">
          <div className="mb-6 flex justify-center">
            {rungs.map((r, idx) => {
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
                the <strong>{rungs[breakingPoint - 1]?.difficulty}</strong> level.
                This is where your deep-dive should focus.
              </>
            ) : (
              <>
                You completed the ladder with {correctCount} out of {rungs.length} correct.
                {correctCount === rungs.length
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
            {rungs.map((r, idx) => {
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

        <h3 className="mb-4 font-display text-lg text-text-primary">
          {rung.title}
        </h3>
        <div className="mb-6">
          <Markdown>{rung.prompt}</Markdown>
        </div>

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
