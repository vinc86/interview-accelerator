"use client";

import { useState } from "react";
import type { InterviewScenario, Exercise } from "@/types/content";
import { Button, Card, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components";

type Phase = "briefing" | "exercise" | "reveal";

interface ScenarioRunnerProps {
  scenario: InterviewScenario;
}

export function ScenarioRunner({ scenario }: ScenarioRunnerProps) {
  const [phase, setPhase] = useState<Phase>("briefing");
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [submitted, setSubmitted] = useState(false);

  const currentExercise = scenario.exercises[currentExerciseIndex];
  const isLastExercise = currentExerciseIndex === scenario.exercises.length - 1;

  function handleStartExercises() {
    setPhase("exercise");
  }

  function handleAnswer(exerciseId: string, answer: string | string[]) {
    setAnswers((prev) => ({ ...prev, [exerciseId]: answer }));
  }

  function handleNext() {
    if (isLastExercise) {
      setSubmitted(true);
      setPhase("reveal");
    } else {
      setCurrentExerciseIndex((prev) => prev + 1);
    }
  }

  function handleReset() {
    setPhase("briefing");
    setCurrentExerciseIndex(0);
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <div>
      <Tabs defaultValue={phase} className="w-full">
        <TabsList className="mb-8">
          <TabsTrigger
            value="briefing"
            disabled={phase !== "briefing"}
          >
            Briefing
          </TabsTrigger>
          <TabsTrigger
            value="exercise"
            disabled={phase === "briefing"}
          >
            Exercise
          </TabsTrigger>
          <TabsTrigger
            value="reveal"
            disabled={!submitted}
          >
            Reveal
          </TabsTrigger>
        </TabsList>

        {phase === "briefing" && (
          <div>
            <Card>
              <div className="prose prose-invert max-w-none">
                <div
                  className="text-text-secondary leading-relaxed whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: scenario.briefing }}
                />
              </div>
            </Card>

            <div className="mt-8 flex justify-end">
              <Button onClick={handleStartExercises}>
                Start exercises →
              </Button>
            </div>
          </div>
        )}

        {phase === "exercise" && currentExercise && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-sm text-text-tertiary">
                Exercise {currentExerciseIndex + 1} of {scenario.exercises.length}
              </span>
              <span className="rounded-full bg-surface-muted px-3 py-1 font-mono text-xs text-text-secondary">
                {currentExercise.type}
              </span>
            </div>

            <Card>
              <ExerciseRenderer
                exercise={currentExercise}
                answer={answers[currentExercise.id]}
                onAnswer={(answer) => handleAnswer(currentExercise.id, answer)}
                showResult={false}
              />
            </Card>

            <div className="mt-8 flex justify-between">
              <Button
                variant="ghost"
                onClick={() => setCurrentExerciseIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentExerciseIndex === 0}
              >
                ← Previous
              </Button>
              <Button
                onClick={handleNext}
                disabled={!answers[currentExercise.id]}
              >
                {isLastExercise ? "Submit & Reveal" : "Next →"}
              </Button>
            </div>
          </div>
        )}

        {phase === "reveal" && (
          <div className="space-y-8">
            {scenario.exercises.map((exercise, index) => (
              <Card key={exercise.id}>
                <div className="mb-4 flex items-center justify-between">
                  <span className="font-mono text-sm text-text-tertiary">
                    Exercise {index + 1}
                  </span>
                  <ResultBadge
                    answer={answers[exercise.id]}
                    correct={exercise.correctAnswer}
                  />
                </div>
                <ExerciseRenderer
                  exercise={exercise}
                  answer={answers[exercise.id]}
                  onAnswer={() => {}}
                  showResult
                />
              </Card>
            ))}

            {scenario.modelAnswer && (
              <Card>
                <h3 className="mb-4 font-display text-lg text-text-primary">
                  Model Answer
                </h3>
                <div className="text-text-secondary whitespace-pre-wrap">
                  {scenario.modelAnswer}
                </div>
              </Card>
            )}

            {scenario.postMortem && (
              <Card>
                <h3 className="mb-4 font-display text-lg text-text-primary">
                  Post-Mortem
                </h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-text-primary">Summary</h4>
                    <p className="mt-1 text-text-secondary">{scenario.postMortem.summary}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-text-primary">Root Cause</h4>
                    <p className="mt-1 text-text-secondary">{scenario.postMortem.rootCause}</p>
                  </div>
                  {scenario.postMortem.lessonsLearned.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-text-primary">Lessons Learned</h4>
                      <ul className="mt-1 list-disc pl-5 text-text-secondary">
                        {scenario.postMortem.lessonsLearned.map((lesson, i) => (
                          <li key={i}>{lesson}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </Card>
            )}

            <div className="flex justify-center">
              <Button variant="secondary" onClick={handleReset}>
                Try again
              </Button>
            </div>
          </div>
        )}
      </Tabs>
    </div>
  );
}

function ExerciseRenderer({
  exercise,
  answer,
  onAnswer,
  showResult,
}: {
  exercise: Exercise;
  answer: string | string[] | undefined;
  onAnswer: (answer: string | string[]) => void;
  showResult: boolean;
}) {
  return (
    <div>
      <p className="mb-6 text-text-primary">{exercise.prompt}</p>

      {exercise.codeSnippet && (
        <pre className="mb-6 overflow-x-auto rounded-md bg-surface-muted p-4 font-mono text-sm">
          <code>{exercise.codeSnippet.code}</code>
        </pre>
      )}

      {exercise.options && (
        <div className="space-y-3">
          {exercise.options.map((option) => {
            const isSelected = answer === option.id;
            const isCorrect = showResult && option.isCorrect;
            const isWrong = showResult && isSelected && !option.isCorrect;

            return (
              <button
                key={option.id}
                onClick={() => !showResult && onAnswer(option.id)}
                disabled={showResult}
                className={`
                  w-full rounded-md border p-4 text-left transition-colors
                  ${isCorrect ? "border-success bg-success-soft" : ""}
                  ${isWrong ? "border-danger bg-danger-soft" : ""}
                  ${isSelected && !showResult ? "border-primary bg-primary-soft" : ""}
                  ${!isSelected && !showResult ? "border-border-default hover:border-border-strong" : ""}
                  ${showResult && !isCorrect && !isWrong ? "border-border-default opacity-60" : ""}
                `}
              >
                <div className="font-medium text-text-primary">{option.label}</div>
                {option.description && (
                  <div className="mt-1 text-sm text-text-secondary">
                    {option.description}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {(exercise.type === "VERBAL" || exercise.type === "PREDICT") && !exercise.options && (
        <textarea
          value={(answer as string) || ""}
          onChange={(e) => onAnswer(e.target.value)}
          disabled={showResult}
          rows={6}
          className="w-full rounded-md border border-border-strong bg-surface p-4 text-text-primary placeholder:text-text-tertiary focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-60"
          placeholder="Type your answer..."
        />
      )}
    </div>
  );
}

function ResultBadge({
  answer,
  correct,
}: {
  answer: string | string[] | undefined;
  correct: string | string[] | undefined;
}) {
  if (!correct) return null;

  const isCorrect = Array.isArray(correct)
    ? Array.isArray(answer) && correct.every((c) => answer.includes(c))
    : answer === correct;

  return (
    <span
      className={`rounded-full px-2.5 py-0.5 font-mono text-xs ${
        isCorrect
          ? "bg-success-soft text-success"
          : "bg-danger-soft text-danger"
      }`}
    >
      {isCorrect ? "Correct" : "Incorrect"}
    </span>
  );
}
