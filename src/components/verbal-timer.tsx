"use client";

import { useEffect, useState, useCallback } from "react";

interface VerbalTimerProps {
  durationSeconds: number;
  onTimeUp?: () => void;
  onTick?: (remaining: number) => void;
  autoStart?: boolean;
  className?: string;
}

type TimerState = "idle" | "running" | "paused" | "finished";

export function VerbalTimer({
  durationSeconds,
  onTimeUp,
  onTick,
  autoStart = false,
  className = "",
}: VerbalTimerProps) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const [state, setState] = useState<TimerState>(autoStart ? "running" : "idle");

  const start = useCallback(() => setState("running"), []);
  const pause = useCallback(() => setState("paused"), []);
  const reset = useCallback(() => {
    setRemaining(durationSeconds);
    setState("idle");
  }, [durationSeconds]);

  useEffect(() => {
    if (state !== "running") return;

    const interval = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1;
        onTick?.(next);

        if (next <= 0) {
          clearInterval(interval);
          setState("finished");
          onTimeUp?.();
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state, onTimeUp, onTick]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const progress = (remaining / durationSeconds) * 100;

  const isLow = remaining <= 30;
  const isCritical = remaining <= 10;

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className={`
              font-mono text-2xl tabular-nums
              ${isCritical ? "text-danger" : isLow ? "text-warning" : "text-text-primary"}
            `}
            role="timer"
            aria-live="polite"
            aria-label={`${minutes} minutes ${seconds} seconds remaining`}
          >
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          {isCritical && state === "running" && (
            <span className="text-xs text-danger">Time running out</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {state === "idle" && (
            <button
              onClick={start}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              Start
            </button>
          )}
          {state === "running" && (
            <button
              onClick={pause}
              className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
            >
              Pause
            </button>
          )}
          {state === "paused" && (
            <>
              <button
                onClick={start}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-on-primary transition-colors hover:bg-primary-hover"
              >
                Resume
              </button>
              <button
                onClick={reset}
                className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-muted"
              >
                Reset
              </button>
            </>
          )}
          {state === "finished" && (
            <button
              onClick={reset}
              className="rounded-md border border-border-strong px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-muted"
            >
              Try again
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuenow={remaining}
        aria-valuemin={0}
        aria-valuemax={durationSeconds}
      >
        <div
          className={`
            h-full rounded-full transition-all duration-1000 ease-linear
            ${isCritical ? "bg-danger" : isLow ? "bg-warning" : "bg-primary-accent"}
          `}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
