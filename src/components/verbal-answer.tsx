"use client";

import { useState } from "react";
import type { Rubric } from "@/types/content";
import { VerbalTimer } from "./verbal-timer";
import { Button } from "./button";

interface VerbalAnswerProps {
  prompt: string;
  timeLimit: number;
  rubric?: Rubric;
  modelAnswer?: string;
  onSubmit: (answer: string) => void;
  disabled?: boolean;
}

type Phase = "ready" | "answering" | "submitted";

export function VerbalAnswer({
  prompt,
  timeLimit,
  rubric,
  modelAnswer,
  onSubmit,
  disabled = false,
}: VerbalAnswerProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [answer, setAnswer] = useState("");
  const [showRubric, setShowRubric] = useState(false);

  function handleStart() {
    setPhase("answering");
  }

  function handleTimeUp() {
    handleSubmit();
  }

  function handleSubmit() {
    setPhase("submitted");
    onSubmit(answer);
  }

  return (
    <div>
      <p className="mb-6 text-lg text-text-primary">{prompt}</p>

      {phase === "ready" && (
        <div className="rounded-lg border border-border-default bg-surface-muted p-8 text-center">
          <div className="mb-4 font-mono text-4xl text-text-primary">
            {Math.floor(timeLimit / 60)}:{String(timeLimit % 60).padStart(2, "0")}
          </div>
          <p className="mb-6 text-sm text-text-secondary">
            You will have {Math.floor(timeLimit / 60)} minutes to answer this question.
            <br />
            The timer starts when you click the button below.
          </p>
          <Button onClick={handleStart} disabled={disabled}>
            Start timer
          </Button>
        </div>
      )}

      {phase === "answering" && (
        <div>
          <div className="mb-4 rounded-lg border border-border-default bg-surface p-4">
            <VerbalTimer
              durationSeconds={timeLimit}
              onTimeUp={handleTimeUp}
              autoStart
            />
          </div>

          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={10}
            autoFocus
            className="w-full rounded-lg border border-border-strong bg-surface p-4 text-text-primary placeholder:text-text-tertiary focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Type your answer here. Structure your response clearly..."
          />

          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm text-text-tertiary">
              {answer.split(/\s+/).filter(Boolean).length} words
            </span>
            <Button onClick={handleSubmit} disabled={!answer.trim()}>
              Submit answer
            </Button>
          </div>
        </div>
      )}

      {phase === "submitted" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-border-default bg-surface p-6">
            <h3 className="mb-2 text-sm font-medium text-text-tertiary">
              Your Answer
            </h3>
            <div className="whitespace-pre-wrap text-text-primary">{answer}</div>
          </div>

          {rubric && (
            <div className="rounded-lg border border-border-default bg-surface">
              <button
                onClick={() => setShowRubric(!showRubric)}
                className="flex w-full items-center justify-between p-4 text-left"
              >
                <h3 className="font-medium text-text-primary">Scoring Rubric</h3>
                <svg
                  className={`h-5 w-5 text-text-tertiary transition-transform ${
                    showRubric ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {showRubric && (
                <div className="border-t border-border-default p-4">
                  <p className="mb-4 text-sm text-text-secondary">
                    Passing score: {rubric.passingScore}%
                  </p>
                  <div className="space-y-4">
                    {rubric.criteria.map((criterion) => (
                      <div key={criterion.id}>
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-text-primary">
                            {criterion.label}
                          </span>
                          <span className="text-sm text-text-tertiary">
                            Weight: {criterion.weight}%
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-text-secondary">
                          {criterion.description}
                        </p>
                        <div className="mt-2 space-y-1">
                          {criterion.levels.map((level) => (
                            <div
                              key={level.score}
                              className="flex gap-2 text-xs"
                            >
                              <span className="shrink-0 font-mono text-text-tertiary">
                                {level.score}pt
                              </span>
                              <span className="text-text-secondary">
                                {level.description}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {modelAnswer && (
            <div className="rounded-lg border border-success-border bg-success-soft p-6">
              <h3 className="mb-2 font-medium text-text-primary">
                Model Answer
              </h3>
              <div className="whitespace-pre-wrap text-sm text-text-secondary">
                {modelAnswer}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
