"use client";

import type { ExerciseOption, CodeDiff } from "@/types/content";

interface FixChoiceProps {
  prompt: string;
  options: ExerciseOption[];
  onSelect: (optionId: string) => void;
  selectedId?: string;
  showResults?: boolean;
  disabled?: boolean;
}

export function FixChoice({
  prompt,
  options,
  onSelect,
  selectedId,
  showResults = false,
  disabled = false,
}: FixChoiceProps) {
  return (
    <div>
      <p className="mb-6 text-lg text-text-primary">{prompt}</p>

      <div className="space-y-4">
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
                group w-full rounded-lg border text-left transition-all
                ${isCorrect ? "border-success" : ""}
                ${isWrong ? "border-danger" : ""}
                ${isSelected && !showResults ? "border-primary ring-1 ring-primary" : ""}
                ${!isSelected && !showResults && !disabled ? "border-border-default hover:border-border-strong" : ""}
                ${showResults && !isCorrect && !isWrong ? "border-border-default opacity-50" : ""}
                ${disabled && !showResults ? "cursor-not-allowed opacity-60" : ""}
              `}
            >
              <div className="flex items-center justify-between border-b border-inherit bg-surface-muted px-4 py-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`
                      flex h-5 w-5 items-center justify-center rounded-full
                      font-mono text-xs font-medium
                      ${isSelected ? "bg-primary text-on-primary" : "bg-surface text-text-secondary"}
                    `}
                  >
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span className="text-sm font-medium text-text-primary">
                    {option.label}
                  </span>
                </div>

                {showResults && (
                  <span>
                    {isCorrect && (
                      <svg
                        className="h-4 w-4 text-success"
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
                        className="h-4 w-4 text-danger"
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

              {option.diff && <DiffView diff={option.diff} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DiffView({ diff }: { diff: CodeDiff }) {
  const beforeLines = diff.before.split("\n");
  const afterLines = diff.after.split("\n");

  return (
    <div className="grid grid-cols-2 divide-x divide-border-default">
      <div className="overflow-x-auto">
        <div className="bg-danger-soft/30 px-3 py-1 text-xs text-danger">
          Before
        </div>
        <pre className="p-3 font-mono text-xs leading-relaxed">
          {beforeLines.map((line, i) => (
            <div key={i} className="flex">
              <span className="mr-3 select-none text-text-tertiary">
                {String(i + 1).padStart(2)}
              </span>
              <span className="text-text-secondary">{line}</span>
            </div>
          ))}
        </pre>
      </div>
      <div className="overflow-x-auto">
        <div className="bg-success-soft/30 px-3 py-1 text-xs text-success">
          After
        </div>
        <pre className="p-3 font-mono text-xs leading-relaxed">
          {afterLines.map((line, i) => (
            <div key={i} className="flex">
              <span className="mr-3 select-none text-text-tertiary">
                {String(i + 1).padStart(2)}
              </span>
              <span className="text-text-secondary">{line}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}
