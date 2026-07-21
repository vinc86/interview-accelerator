import Link from "next/link";
import { Card, LockBadge } from "@/components";
import { createClient } from "@/lib/supabase/server";
import { getUserEntitlements } from "@/lib/auth";
import { isDevMode } from "@/lib/dev-auth";
import { listIncidents } from "@/lib/content";
import { getCompletedIncidents, type IncidentCompletion } from "@/lib/incident-progress";
import type { WarRoomIncidentPreview } from "@/types/content";

export const metadata = {
  title: "War Room — become.dev",
  description: "Production incidents to diagnose. Briefings, investigation, post-mortems.",
};

export default async function WarRoomPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };
  const hasAccess = entitlements.hasAccelerator;

  const [incidents, completedIncidents] = await Promise.all([
    listIncidents(hasAccess),
    getCompletedIncidents(),
  ]);

  const completionMap = new Map(
    completedIncidents.map((c) => [c.incidentId, c])
  );

  const totalCompleted = completedIncidents.length;
  const firstTryDiagnoseCount = completedIncidents.filter((c) => c.firstTryDiagnose).length;
  const firstTryFixCount = completedIncidents.filter((c) => c.firstTryFix).length;
  const avgDuration = totalCompleted > 0
    ? Math.round(completedIncidents.reduce((sum, c) => sum + c.durationSeconds, 0) / totalCompleted)
    : 0;

  return (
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

          {incident.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {incident.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs text-text-tertiary"
                >
                  {tag}
                </span>
              ))}
              {incident.tags.length > 4 && (
                <span className="text-xs text-text-tertiary">+{incident.tags.length - 4}</span>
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
