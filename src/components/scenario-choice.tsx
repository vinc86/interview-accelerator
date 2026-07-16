"use client";

import { useState } from "react";
import type { ExerciseOption } from "@/types/content";

interface ScenarioChoiceProps {
  prompt: string;
  options: ExerciseOption[];
  onSelect: (optionId: string) => void;
  selectedId?: string;
  showResults?: boolean;
  disabled?: boolean;
}

export function ScenarioChoice({
  prompt,
  options,
  onSelect,
  selectedId,
  showResults = false,
  disabled = false,
}: ScenarioChoiceProps) {
  return (
    <div>
      <p className="mb-6 text-lg text-text-primary">{prompt}</p>

      <div className="space-y-3">
        {options.map((option, index) => {
          const isSelected = selectedId === option.id;
          const isCorrect = showResults && option.isCorrect;
          const isWrong = showResults && isSelected && !option.isCorrect;

          return (
            <button
              key={option.id}
              onClick={() => !disabled && onSelect(option.id)}
              disabled={disabled}
              className={`
                group relative w-full rounded-lg border p-5 text-left transition-all
                ${isCorrect ? "border-success bg-success-soft" : ""}
                ${isWrong ? "border-danger bg-danger-soft" : ""}
                ${isSelected && !showResults ? "border-primary ring-1 ring-primary" : ""}
                ${!isSelected && !showResults && !disabled ? "border-border-default hover:border-border-strong hover:bg-surface-muted" : ""}
                ${showResults && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""}
                ${disabled && !showResults ? "cursor-not-allowed opacity-60" : ""}
              `}
            >
              <div className="flex items-start gap-4">
                <span
                  className={`
                    flex h-6 w-6 shrink-0 items-center justify-center rounded-full
                    font-mono text-xs font-medium
                    ${isSelected ? "bg-primary text-on-primary" : "bg-surface-muted text-text-secondary"}
                  `}
                >
                  {String.fromCharCode(65 + index)}
                </span>

                <div className="flex-1">
                  <div className="font-medium text-text-primary">
                    {option.label}
                  </div>
                  {option.description && (
                    <p className="mt-1 text-sm text-text-secondary">
                      {option.description}
                    </p>
                  )}
                </div>

                {showResults && (
                  <span className="shrink-0">
                    {isCorrect && (
                      <svg
                        className="h-5 w-5 text-success"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                    {isWrong && (
                      <svg
                        className="h-5 w-5 text-danger"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    )}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
