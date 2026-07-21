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

const VALID_TECH: TechTag[] = [
  "html", "css", "javascript", "typescript", "react", "nextjs",
  "state-management", "data-fetching", "performance", "memory", "rendering",
  "accessibility", "browser-apis", "network", "caching", "ssr-hydration",
  "forms", "animation", "security", "testing", "build-tooling", "git",
  "ci-cd", "workflows", "architecture", "design-systems", "observability",
  "error-handling", "i18n",
];

function getTechStyle(tag: TechTag): string {
  return CATEGORY_STYLES[getTechCategory(tag)];
}

function parseFilters(searchParams: Record<string, string | string[] | undefined>): { tech?: TechTag } {
  const techParam = typeof searchParams.tech === "string" ? searchParams.tech : undefined;
  return {
    tech: techParam && VALID_TECH.includes(techParam as TechTag)
      ? (techParam as TechTag)
      : undefined,
  };
}

function filterPatterns(patterns: Pattern[], filters: { tech?: TechTag }): Pattern[] {
  if (!filters.tech) return patterns;
  return patterns.filter((p) => p.tech.includes(filters.tech!));
}

function buildFilterUrl(current: { tech?: TechTag }, tech: TechTag | undefined): string {
  if (!tech || current.tech === tech) return "/patterns";
  return `/patterns?tech=${tech}`;
}

export default async function PatternsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;
  const filters = parseFilters(resolvedParams);

  const completedIncidents = await getCompletedIncidents();
  const completedIds = completedIncidents.map((c) => c.incidentId);

  const [allPatterns, lockedCount] = await Promise.all([
    listPatterns(completedIds),
    countLockedPatterns(completedIds),
  ]);

  const patterns = filterPatterns(allPatterns, filters);
  const techInUse = [...new Set(allPatterns.flatMap((p) => p.tech))].sort();
  const techCounts = techInUse.reduce((acc, t) => {
    acc[t] = allPatterns.filter((p) => p.tech.includes(t)).length;
    return acc;
  }, {} as Record<string, number>);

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
        {allPatterns.length > 0 && (
          <div className="mt-4">
            <span className="text-sm text-text-tertiary">
              <span className="font-medium text-text-primary">{allPatterns.length}</span>
              {" "}pattern{allPatterns.length !== 1 ? "s" : ""} in your deck
            </span>
          </div>
        )}
      </header>

      {allPatterns.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {techInUse.length > 1 && (
            <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by technology">
              <span className="text-sm text-text-tertiary">Filter:</span>
              <Link
                href="/patterns"
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  !filters.tech
                    ? "bg-primary-soft text-primary-text"
                    : "bg-surface-muted text-text-secondary hover:bg-surface hover:text-text-primary"
                }`}
                aria-current={!filters.tech ? "true" : undefined}
              >
                All
              </Link>
              {techInUse.map((t) => (
                <Link
                  key={t}
                  href={buildFilterUrl(filters, filters.tech === t ? undefined : t)}
                  className={`rounded-full px-3 py-1 text-sm transition-colors ${
                    filters.tech === t
                      ? "bg-primary-soft text-primary-text"
                      : "bg-surface-muted text-text-secondary hover:bg-surface hover:text-text-primary"
                  }`}
                  aria-current={filters.tech === t ? "true" : undefined}
                >
                  {t} ({techCounts[t]})
                </Link>
              ))}
            </div>
          )}

          {patterns.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {patterns.map((pattern) => (
                <PatternCard key={pattern.id} pattern={pattern} />
              ))}
            </div>
          ) : (
            <Card className="py-8 text-center">
              <p className="text-text-tertiary">No patterns match this filter.</p>
              <Link
                href="/patterns"
                className="mt-3 inline-flex text-sm text-primary-text hover:underline"
              >
                Clear filter
              </Link>
            </Card>
          )}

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

function parsePatternContent(description: string): {
  definition: string;
  examples: string[];
  codeReviewQuestion: string | null;
} {
  const examples: string[] = [];
  let codeReviewQuestion: string | null = null;

  // Extract the definition (first sentence, up to the period after the bold pattern name)
  const definitionMatch = description.match(/^[^.]+\./);
  const definition = definitionMatch ? definitionMatch[0] : description.split(".")[0] + ".";

  // Find examples list (text between ":" and the code review question)
  const colonIndex = description.indexOf(":");
  const questionIndex = description.indexOf("The defensive question") || description.indexOf("The test to run") || description.indexOf("The question to ask");

  if (colonIndex > -1) {
    const afterColon = description.slice(colonIndex + 1);
    const examplesEnd = afterColon.search(/The (defensive question|test to run|question to ask)/i);
    const examplesText = examplesEnd > -1 ? afterColon.slice(0, examplesEnd) : afterColon;

    // Split by common separators
    const items = examplesText.split(/[,;](?=\s)/).map(s => s.trim()).filter(s => s.length > 0 && !s.startsWith("and "));

    // Clean up items
    items.forEach(item => {
      const cleaned = item.replace(/^and\s+/i, "").replace(/\.$/, "").trim();
      if (cleaned.length > 5) {
        examples.push(cleaned);
      }
    });
  }

  // Extract code review question
  const questionMatch = description.match(/The (defensive question|test to run|question to ask)[^"]*"([^"]+)"/i);
  if (questionMatch) {
    codeReviewQuestion = questionMatch[2];
  }

  return { definition, examples, codeReviewQuestion };
}

function PatternCard({ pattern }: { pattern: Pattern }) {
  const { definition, examples, codeReviewQuestion } = parsePatternContent(pattern.description);

  return (
    <div
      id={pattern.id}
      className="flex flex-col rounded-xl border border-border-default bg-surface p-5 transition-colors hover:border-border-strong"
    >
      {/* Header: tags + title */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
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

      {/* Definition */}
      <p className="mt-2 text-sm text-text-secondary">
        {definition.replace(/\*\*[^*]+\*\*/g, (match) => match.slice(2, -2))}
      </p>

      {/* Examples list */}
      {examples.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
            Where you'll see it
          </p>
          <ul className="mt-1.5 space-y-1">
            {examples.slice(0, 4).map((example, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-text-secondary">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-text-tertiary" />
                <span>{example}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Interview question this pattern answers */}
      {codeReviewQuestion && (
        <div className="mt-4 rounded-lg bg-surface-muted p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
            This pattern answers
          </p>
          <p className="mt-1 text-sm italic text-text-primary">
            "{codeReviewQuestion}"
          </p>
        </div>
      )}

      {/* Source incident */}
      <div className="mt-auto pt-4">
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
