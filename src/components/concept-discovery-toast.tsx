"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { TechConcept } from "@/lib/concepts";

interface ConceptDiscoveryToastProps {
  concepts: TechConcept[];
  onClose: () => void;
}

export function ConceptDiscoveryToast({
  concepts,
  onClose,
}: ConceptDiscoveryToastProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const showTimer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(showTimer);
  }, []);

  if (concepts.length === 0) return null;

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
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-medium text-text-primary">
                {concepts.length === 1
                  ? "New concept discovered!"
                  : `${concepts.length} new concepts discovered!`}
              </h4>
              <div className="mt-2 space-y-1">
                {concepts.slice(0, 3).map((concept) => (
                  <div
                    key={concept.id}
                    className="text-sm text-text-secondary"
                  >
                    • {concept.title}
                  </div>
                ))}
                {concepts.length > 3 && (
                  <div className="text-sm text-text-tertiary">
                    +{concepts.length - 3} more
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
            href="/concepts"
            className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-surface-muted py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border-default"
          >
            <span>View in Tech Concepts</span>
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
