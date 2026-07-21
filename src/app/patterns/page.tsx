import Link from "next/link";
import { Card } from "@/components";
import { Markdown } from "@/components/markdown";
import { listPatterns, countLockedPatterns } from "@/lib/content";
import { getCompletedIncidents } from "@/lib/incident-progress";
import { getTechCategory, type TechCategory } from "@/lib/tech-category";
import type { Pattern, TechTag } from "@/types/content";

export const metadata = {
  title: "Patterns — become.dev",
  description: "Patterns you've discovered from solving incidents.",
};

const CATEGORY_STYLES: Record<TechCategory, string> = {
  lang: "bg-[var(--cat-lang-bg)] text-[var(--cat-lang-text)] border-[var(--cat-lang-line)]",
  data: "bg-[var(--cat-data-bg)] text-[var(--cat-data-text)] border-[var(--cat-data-line)]",
  runtime: "bg-[var(--cat-runtime-bg)] text-[var(--cat-runtime-text)] border-[var(--cat-runtime-line)]",
  process: "bg-[var(--cat-process-bg)] text-[var(--cat-process-text)] border-[var(--cat-process-line)]",
};

function getTechStyle(tag: TechTag): string {
  return CATEGORY_STYLES[getTechCategory(tag)];
}

export default async function PatternsPage() {
  const completedIncidents = await getCompletedIncidents();
  const completedIds = completedIncidents.map((c) => c.incidentId);

  const [patterns, lockedCount] = await Promise.all([
    listPatterns(completedIds),
    countLockedPatterns(completedIds),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <nav className="mb-8">
        <Link
          href="/dashboard"
          className="text-sm text-text-secondary hover:text-text-primary"
        >
          &larr; Back to Dashboard
        </Link>
      </nav>

      <header className="mb-8">
        <h1 className="font-display text-3xl text-text-primary">Patterns</h1>
        <p className="mt-2 text-text-secondary">
          Named patterns you've discovered from solving incidents.
        </p>
        {patterns.length > 0 && (
          <div className="mt-4">
            <span className="text-sm text-text-tertiary">
              <span className="font-medium text-text-primary">{patterns.length}</span>
              {" "}pattern{patterns.length !== 1 ? "s" : ""} in your deck
            </span>
          </div>
        )}
      </header>

      {patterns.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {patterns.map((pattern) => (
              <PatternCard key={pattern.id} pattern={pattern} />
            ))}
          </div>

          {lockedCount > 0 && (
            <p className="mt-8 text-center text-sm text-text-tertiary">
              {lockedCount} more unlock{lockedCount !== 1 ? "" : "s"} as you work through incidents.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="py-12 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted">
        <svg
          className="h-6 w-6 text-text-tertiary"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
          />
        </svg>
      </div>
      <p className="text-text-secondary">
        Your deck fills as you close incidents.
      </p>
      <Link
        href="/warroom"
        className="mt-4 inline-flex text-sm font-medium text-primary-text hover:underline"
      >
        Start with The Leaking Dashboard
      </Link>
    </Card>
  );
}

function PatternCard({ pattern }: { pattern: Pattern }) {
  return (
    <div
      id={pattern.id}
      className="rounded-xl border border-border-default bg-surface p-5 transition-colors hover:border-border-strong"
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {pattern.tech.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className={`rounded-full border px-2 py-0.5 text-xs ${getTechStyle(tag)}`}
          >
            {tag}
          </span>
        ))}
      </div>

      <h3 className="font-display text-lg text-text-primary">{pattern.name}</h3>

      <div className="prose-custom mt-3 text-sm text-text-secondary">
        <Markdown>{pattern.description}</Markdown>
      </div>

      <div className="mt-4 border-t border-border-default pt-3">
        <p className="text-xs text-text-tertiary">
          From:{" "}
          <Link
            href={`/warroom/${pattern.sourceIncident.slug}`}
            className="text-primary-text hover:underline"
          >
            {pattern.sourceIncident.title}
          </Link>
        </p>
      </div>
    </div>
  );
}
