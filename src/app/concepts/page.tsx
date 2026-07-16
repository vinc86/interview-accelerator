"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, Badge } from "@/components";
import { Markdown } from "@/components/markdown";
import { TECH_CONCEPTS, CONCEPT_CATEGORIES, type TechConcept } from "@/lib/concepts";
import { getDiscoveredConcepts } from "@/lib/discovered-concepts";

const CATEGORY_COLORS = {
  info: "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  success: "bg-success-soft text-success",
} as const;

export default function ConceptsPage() {
  const [discovered, setDiscovered] = useState<string[]>([]);
  const [selectedConcept, setSelectedConcept] = useState<TechConcept | null>(null);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  useEffect(() => {
    getDiscoveredConcepts().then(setDiscovered);
  }, []);

  const filteredConcepts = filterCategory
    ? TECH_CONCEPTS.filter((c) => c.category === filterCategory)
    : TECH_CONCEPTS;

  const discoveredCount = TECH_CONCEPTS.filter((c) =>
    discovered.includes(c.id)
  ).length;

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <nav className="mb-8">
        <Link
          href="/dashboard"
          className="text-sm text-text-secondary hover:text-text-primary"
        >
          ← Back to Dashboard
        </Link>
      </nav>

      <header className="mb-8">
        <h1 className="font-display text-3xl text-text-primary">Tech Concepts</h1>
        <p className="mt-2 text-text-secondary">
          Discover concepts as you complete War Room incidents.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <div className="flex h-8 items-center rounded-full bg-surface-muted px-3">
            <span className="text-sm text-text-secondary">
              <span className="font-medium text-primary-text">{discoveredCount}</span>
              {" / "}
              {TECH_CONCEPTS.length} discovered
            </span>
          </div>
        </div>
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => setFilterCategory(null)}
          className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
            filterCategory === null
              ? "bg-text-primary text-surface"
              : "bg-surface-muted text-text-secondary hover:text-text-primary"
          }`}
        >
          All
        </button>
        {Object.entries(CONCEPT_CATEGORIES).map(([key, { label }]) => (
          <button
            key={key}
            onClick={() => setFilterCategory(key)}
            className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
              filterCategory === key
                ? "bg-text-primary text-surface"
                : "bg-surface-muted text-text-secondary hover:text-text-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredConcepts.map((concept) => {
          const isDiscovered = discovered.includes(concept.id);
          const categoryConfig = CONCEPT_CATEGORIES[concept.category];

          return (
            <button
              key={concept.id}
              onClick={() => isDiscovered && setSelectedConcept(concept)}
              disabled={!isDiscovered}
              className={`group relative rounded-lg border p-5 text-left transition-all ${
                isDiscovered
                  ? "border-border-default bg-surface hover:border-border-strong"
                  : "cursor-not-allowed border-border-muted bg-surface-muted/50"
              }`}
            >
              {!isDiscovered && (
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface/80 backdrop-blur-sm">
                  <div className="flex items-center gap-2 text-text-tertiary">
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                    <span className="text-sm">Complete related incident</span>
                  </div>
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3
                    className={`font-medium ${
                      isDiscovered ? "text-text-primary" : "text-text-tertiary"
                    }`}
                  >
                    {concept.title}
                  </h3>
                  <p
                    className={`mt-1 text-sm ${
                      isDiscovered ? "text-text-secondary" : "text-text-tertiary"
                    }`}
                  >
                    {concept.summary}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    CATEGORY_COLORS[categoryConfig.color]
                  } ${!isDiscovered && "opacity-50"}`}
                >
                  {categoryConfig.label}
                </span>
              </div>

              {isDiscovered && (
                <div className="mt-3 flex items-center gap-1 text-xs text-text-tertiary group-hover:text-text-secondary">
                  <span>Read more</span>
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedConcept && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
          onClick={() => setSelectedConcept(null)}
        >
          <div
            className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border-default bg-surface p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                    CATEGORY_COLORS[
                      CONCEPT_CATEGORIES[selectedConcept.category].color
                    ]
                  }`}
                >
                  {CONCEPT_CATEGORIES[selectedConcept.category].label}
                </span>
                <h2 className="mt-2 font-display text-2xl text-text-primary">
                  {selectedConcept.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedConcept(null)}
                className="rounded-lg p-2 text-text-tertiary hover:bg-surface-muted hover:text-text-primary"
              >
                <svg
                  className="h-5 w-5"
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

            <div className="prose-custom">
              <Markdown>{selectedConcept.content}</Markdown>
            </div>

            {selectedConcept.relatedIncidents.length > 0 && (
              <div className="mt-6 border-t border-border-default pt-4">
                <p className="text-xs text-text-tertiary">Related incidents:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedConcept.relatedIncidents.map((incidentId) => (
                    <Link
                      key={incidentId}
                      href={`/warroom/${incidentId}`}
                      className="rounded-md bg-surface-muted px-2 py-1 text-xs text-text-secondary hover:text-text-primary"
                    >
                      {incidentId}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
