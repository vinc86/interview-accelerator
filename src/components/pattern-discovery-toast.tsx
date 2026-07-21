"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Pattern } from "@/types/content";

interface PatternDiscoveryToastProps {
  patterns: Pattern[];
  onClose: () => void;
}

export function PatternDiscoveryToast({
  patterns,
  onClose,
}: PatternDiscoveryToastProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(showTimer);
  }, []);

  if (patterns.length === 0) return null;

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 w-80 overflow-hidden rounded-xl border border-border-default bg-surface shadow-2xl transition-all duration-300 ${
        isVisible
          ? "translate-y-0 opacity-100"
          : "translate-y-4 opacity-0"
      }`}
    >
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-success/10" />
        <div className="relative p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success-soft">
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
                  d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-medium text-text-primary">
                {patterns.length === 1
                  ? "Pattern added to your deck:"
                  : `${patterns.length} patterns added to your deck`}
              </h4>
              <div className="mt-2 space-y-1">
                {patterns.slice(0, 3).map((pattern) => (
                  <div
                    key={pattern.id}
                    className="text-sm text-text-secondary"
                  >
                    {patterns.length === 1 ? pattern.name : `• ${pattern.name}`}
                  </div>
                ))}
                {patterns.length > 3 && (
                  <div className="text-sm text-text-tertiary">
                    +{patterns.length - 3} more
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 rounded-lg p-1 text-text-tertiary hover:bg-surface-muted hover:text-text-primary"
            >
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <Link
            href="/patterns"
            className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-surface-muted py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border-default"
          >
            <span>View in Patterns</span>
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
      </div>
    </div>
  );
}
