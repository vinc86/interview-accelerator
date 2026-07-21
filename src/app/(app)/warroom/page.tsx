import Link from "next/link";
import { Card, LockBadge } from "@/components";
import { createClient } from "@/lib/supabase/server";
import { getUserEntitlements } from "@/lib/auth";
import { isDevMode } from "@/lib/dev-auth";
import { listIncidents } from "@/lib/content";
import { getTechCategory, type TechCategory } from "@/lib/tech-category";
import { getCompletedIncidents, type IncidentCompletion } from "@/lib/incident-progress";
import type { WarRoomIncidentPreview, ContentLevel, TechTag } from "@/types/content";
import WarRoomLayout from "./layout";

const CATEGORY_STYLES: Record<TechCategory, string> = {
  lang: "bg-[var(--cat-lang-bg)] text-[var(--cat-lang-text)] border-[var(--cat-lang-line)]",
  data: "bg-[var(--cat-data-bg)] text-[var(--cat-data-text)] border-[var(--cat-data-line)]",
  runtime: "bg-[var(--cat-runtime-bg)] text-[var(--cat-runtime-text)] border-[var(--cat-runtime-line)]",
  process: "bg-[var(--cat-process-bg)] text-[var(--cat-process-text)] border-[var(--cat-process-line)]",
};

function getTechStyle(tag: TechTag): string {
  return CATEGORY_STYLES[getTechCategory(tag)];
}

export const metadata = {
  title: "War Room — become.dev",
  description: "Production incidents to diagnose. Briefings, investigation, post-mortems.",
};

const VALID_LEVELS: ContentLevel[] = ["mid", "senior", "staff"];
const VALID_TECH: TechTag[] = [
  "html", "css", "javascript", "typescript", "react", "nextjs",
  "state-management", "data-fetching", "performance", "memory", "rendering",
  "accessibility", "browser-apis", "network", "caching", "ssr-hydration",
  "forms", "animation", "security", "testing", "build-tooling", "git",
  "ci-cd", "workflows", "architecture", "design-systems", "observability",
  "error-handling", "i18n",
];

interface FilterParams {
  level?: ContentLevel;
  tech?: TechTag;
  free?: boolean;
}

function parseFilters(searchParams: Record<string, string | string[] | undefined>): FilterParams {
  const levelParam = typeof searchParams.level === "string" ? searchParams.level : undefined;
  const techParam = typeof searchParams.tech === "string" ? searchParams.tech : undefined;
  const freeParam = typeof searchParams.free === "string" ? searchParams.free : undefined;

  return {
    level: levelParam && VALID_LEVELS.includes(levelParam as ContentLevel)
      ? (levelParam as ContentLevel)
      : undefined,
    tech: techParam && VALID_TECH.includes(techParam as TechTag)
      ? (techParam as TechTag)
      : undefined,
    free: freeParam === "true" ? true : freeParam === "false" ? false : undefined,
  };
}

function filterIncidents(
  incidents: WarRoomIncidentPreview[],
  filters: FilterParams
): WarRoomIncidentPreview[] {
  return incidents.filter((i) => {
    if (filters.level && i.level !== filters.level) return false;
    if (filters.tech && !i.tech.includes(filters.tech)) return false;
    if (filters.free !== undefined && i.free !== filters.free) return false;
    return true;
  });
}

function buildFilterUrl(
  current: FilterParams,
  key: keyof FilterParams,
  value: string | boolean | undefined
): string {
  const params = new URLSearchParams();
  const next = { ...current, [key]: value };

  if (next.level) params.set("level", next.level);
  if (next.tech) params.set("tech", next.tech);
  if (next.free !== undefined) params.set("free", String(next.free));

  const qs = params.toString();
  return qs ? `/warroom?${qs}` : "/warroom";
}

export default async function WarRoomPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = await searchParams;
  const filters = parseFilters(resolvedParams);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };
  const hasAccess = entitlements.hasAccelerator;

  const [allIncidents, completedIncidents] = await Promise.all([
    listIncidents(hasAccess),
    getCompletedIncidents(),
  ]);

  const completionMap = new Map(
    completedIncidents.map((c) => [c.incidentId, c])
  );

  // Apply filters
  const incidents = filterIncidents(allIncidents, filters);

  // Compute facet counts from ALL incidents (not filtered)
  const levelCounts = VALID_LEVELS.reduce((acc, lvl) => {
    acc[lvl] = allIncidents.filter((i) => i.level === lvl).length;
    return acc;
  }, {} as Record<ContentLevel, number>);

  const techInUse = [...new Set(allIncidents.flatMap((i) => i.tech))].sort();
  const techCounts = techInUse.reduce((acc, t) => {
    acc[t] = allIncidents.filter((i) => i.tech.includes(t)).length;
    return acc;
  }, {} as Record<string, number>);

  const freeCounts = {
    true: allIncidents.filter((i) => i.free).length,
    false: allIncidents.filter((i) => !i.free).length,
  };

  const totalCompleted = completedIncidents.length;
  const firstTryDiagnoseCount = completedIncidents.filter((c) => c.firstTryDiagnose).length;
  const firstTryFixCount = completedIncidents.filter((c) => c.firstTryFix).length;
  const avgDuration = totalCompleted > 0
    ? Math.round(completedIncidents.reduce((sum, c) => sum + c.durationSeconds, 0) / totalCompleted)
    : 0;

  return (
    <WarRoomLayout>
      <div className="mx-auto max-w-4xl px-6 py-12">
        {/* Header */}
        <header className="mb-10">
          <div className="flex items-center gap-3">
            <span className="inline-flex rounded-full bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-400">
              War Room
            </span>
            {isDevMode() && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-400">
                Dev Mode
              </span>
            )}
          </div>
          <h1 className="mt-4 font-display text-3xl text-text-primary md:text-4xl">
            Production Incidents
          </h1>
          <p className="mt-2 text-lg text-text-secondary">
            Read the briefing. Investigate the system. Diagnose the bug.
          </p>
        </header>

        {/* Stats */}
        {completedIncidents.length > 0 && (
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">{totalCompleted}</p>
              <p className="mt-1 text-sm text-text-tertiary">Completed</p>
            </div>
            <div className="rounded-2xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">
                {Math.floor(avgDuration / 60)}m {avgDuration % 60}s
              </p>
              <p className="mt-1 text-sm text-text-tertiary">Avg Time</p>
            </div>
            <div className="rounded-2xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">
                {totalCompleted > 0 ? Math.round((firstTryDiagnoseCount / totalCompleted) * 100) : 0}%
              </p>
              <p className="mt-1 text-sm text-text-tertiary">Diagnose Accuracy</p>
            </div>
            <div className="rounded-2xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">
                {totalCompleted > 0 ? Math.round((firstTryFixCount / totalCompleted) * 100) : 0}%
              </p>
              <p className="mt-1 text-sm text-text-tertiary">Fix Accuracy</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="mb-8 flex flex-wrap gap-6" role="group" aria-label="Filter incidents">
          {/* Level filter */}
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">Filter by level</legend>
            <span className="text-sm text-text-tertiary">Level:</span>
            <Link
              href={buildFilterUrl(filters, "level", undefined)}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                !filters.level
                  ? "bg-primary-soft text-primary-text"
                  : "bg-surface-muted text-text-secondary hover:bg-surface hover:text-text-primary"
              }`}
              aria-current={!filters.level ? "true" : undefined}
            >
              All
            </Link>
            {VALID_LEVELS.filter((lvl) => levelCounts[lvl] > 0).map((lvl) => (
              <Link
                key={lvl}
                href={buildFilterUrl(filters, "level", filters.level === lvl ? undefined : lvl)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  filters.level === lvl
                    ? "bg-primary-soft text-primary-text"
                    : "bg-surface-muted text-text-secondary hover:bg-surface hover:text-text-primary"
                }`}
                aria-current={filters.level === lvl ? "true" : undefined}
              >
                {lvl} ({levelCounts[lvl]})
              </Link>
            ))}
          </fieldset>

          {/* Tech filter */}
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">Filter by technology</legend>
            <span className="text-sm text-text-tertiary">Tech:</span>
            <Link
              href={buildFilterUrl(filters, "tech", undefined)}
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
                href={buildFilterUrl(filters, "tech", filters.tech === t ? undefined : t)}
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
          </fieldset>

          {/* Free filter */}
          {freeCounts.true > 0 && (
            <fieldset className="flex flex-wrap items-center gap-2">
              <legend className="sr-only">Filter by access</legend>
              <span className="text-sm text-text-tertiary">Access:</span>
              <Link
                href={buildFilterUrl(filters, "free", undefined)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  filters.free === undefined
                    ? "bg-primary-soft text-primary-text"
                    : "bg-surface-muted text-text-secondary hover:bg-surface hover:text-text-primary"
                }`}
                aria-current={filters.free === undefined ? "true" : undefined}
              >
                All
              </Link>
              <Link
                href={buildFilterUrl(filters, "free", filters.free === true ? undefined : true)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  filters.free === true
                    ? "bg-primary-soft text-primary-text"
                    : "bg-surface-muted text-text-secondary hover:bg-surface hover:text-text-primary"
                }`}
                aria-current={filters.free === true ? "true" : undefined}
              >
                Free ({freeCounts.true})
              </Link>
            </fieldset>
          )}
        </div>

        {/* Incidents */}
        {incidents.length > 0 ? (
          <section>
            <div className="flex flex-col gap-5">
              {incidents.map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  hasAccess={hasAccess || incident.free}
                  completion={completionMap.get(incident.id)}
                />
              ))}
            </div>
          </section>
        ) : allIncidents.length > 0 ? (
          <Card className="text-center py-12">
            <p className="text-text-tertiary">No incidents match your filters.</p>
            <Link
              href="/warroom"
              className="mt-4 inline-flex text-sm text-primary-text hover:underline"
            >
              Clear all filters
            </Link>
          </Card>
        ) : (
          <Card className="text-center py-12">
            <p className="text-text-tertiary">No incidents available yet.</p>
          </Card>
        )}

        {/* Upsell */}
        {!hasAccess && (
          <div className="mt-12 rounded-2xl border border-border-default bg-surface p-8 text-center">
            <h2 className="font-display text-xl text-text-primary">
              Unlock all incidents
            </h2>
            <p className="mt-2 text-text-secondary">
              Get full access to every War Room incident, including future releases.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              Get Early Access
            </Link>
          </div>
        )}
      </div>
    </WarRoomLayout>
  );
}

const LEVEL_STYLES: Record<string, { bg: string; text: string }> = {
  junior: { bg: "bg-emerald-500/10", text: "text-emerald-400" },
  mid: { bg: "bg-sky-500/10", text: "text-sky-400" },
  senior: { bg: "bg-amber-500/10", text: "text-amber-400" },
  staff: { bg: "bg-rose-500/10", text: "text-rose-400" },
};

function IncidentCard({
  incident,
  hasAccess,
  completion,
}: {
  incident: WarRoomIncidentPreview;
  hasAccess: boolean;
  completion?: IncidentCompletion;
}) {
  const isCompleted = !!completion;
  const levelStyle = LEVEL_STYLES[incident.level] || LEVEL_STYLES.mid;

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
  };

  const content = (
    <div
      className={`
        rounded-2xl border bg-surface p-6 transition-all
        ${isCompleted ? "border-emerald-500/30" : "border-border-default"}
        ${hasAccess ? "hover:border-border-strong hover:shadow-lg" : ""}
      `}
    >
      <div className="flex items-start gap-4">
        {/* Status indicator */}
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isCompleted ? "bg-emerald-500/10" : "bg-rose-500/10"}`}>
          {isCompleted ? (
            <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          ) : (
            <svg className="h-5 w-5 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${levelStyle.bg} ${levelStyle.text}`}>
              {incident.level}
            </span>
            {incident.free && (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                Free
              </span>
            )}
          </div>
          <h3 className="font-display text-lg text-text-primary">
            {incident.title}
          </h3>
          <p className="mt-1 text-sm text-text-secondary line-clamp-2">{incident.summary}</p>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-text-tertiary">
              {incident.durationMin} min
            </span>
            {isCompleted && completion && (
              <>
                <span className="text-text-tertiary">
                  Your time: {formatDuration(completion.durationSeconds)}
                </span>
                {completion.firstTryDiagnose && (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                    Diagnosed first try
                  </span>
                )}
                {completion.firstTryFix && (
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                    Fixed first try
                  </span>
                )}
              </>
            )}
          </div>

          {incident.tech.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {incident.tech.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${getTechStyle(tag as TechTag)}`}
                >
                  {tag}
                </span>
              ))}
              {incident.tech.length > 4 && (
                <span className="text-xs text-text-tertiary">+{incident.tech.length - 4}</span>
              )}
            </div>
          )}
        </div>

        {/* Action */}
        <div className="shrink-0 self-center">
          {!hasAccess && (
            <LockBadge type="purchase" label="Early Access" />
          )}
          {hasAccess && (
            <svg className="h-5 w-5 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );

  if (hasAccess) {
    return <Link href={`/warroom/${incident.slug}`}>{content}</Link>;
  }

  return content;
}

