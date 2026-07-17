import Link from "next/link";
import { Card, LockBadge } from "@/components";
import { isDevMode, getDevEntitlements } from "@/lib/dev-auth";
import { listIncidents } from "@/lib/content";
import { getCompletedIncidents, type IncidentCompletion } from "@/lib/incident-progress";
import type { WarRoomIncidentPreview } from "@/types/content";

export const metadata = {
  title: "War Room — Interview Accelerator",
  description: "Production incidents to diagnose. Briefings, investigation, post-mortems.",
};

export default async function WarRoomPage() {
  const devEntitlements = getDevEntitlements();
  const hasAccess = devEntitlements?.hasAccelerator ?? false;

  const [incidents, completedIncidents] = await Promise.all([
    listIncidents(hasAccess),
    getCompletedIncidents(),
  ]);

  const completionMap = new Map(
    completedIncidents.map((c) => [c.incidentId, c])
  );

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-12">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-danger-soft border border-danger/20">
            <svg className="h-7 w-7 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl text-text-primary">
                War Room<span className="text-danger">.</span>
              </h1>
              {isDevMode() && (
                <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
                  DEV MODE
                </span>
              )}
            </div>
            <p className="mt-1 text-text-secondary">
              Production incidents to diagnose
            </p>
          </div>
        </div>
      </header>

      {/* Warning banner */}
      <div className="mb-8 rounded-xl border border-danger/20 bg-danger-soft/50 p-4">
        <div className="flex items-start gap-3">
          <svg className="mt-0.5 h-5 w-5 shrink-0 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <div className="text-sm">
            <p className="font-medium text-danger">Real production patterns</p>
            <p className="mt-0.5 text-text-secondary">
              These incidents mirror real bugs that have taken down production systems.
              Read the briefing carefully, investigate the code, and diagnose the root cause.
            </p>
          </div>
        </div>
      </div>

      {incidents.length > 0 ? (
        <section className="mb-12">
          <h2 className="mb-4 font-display text-xl text-text-primary">
            Available
          </h2>
          <div className="space-y-4">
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

      {!hasAccess && (
        <Card className="mt-12 border-lock-purchase text-center">
          <h2 className="font-display text-xl text-text-primary">
            Unlock all incidents
          </h2>
          <p className="mt-2 text-text-secondary">
            Get full access to every War Room incident, including future releases.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
          >
            Get Early Access
          </Link>
        </Card>
      )}
    </div>
  );
}

const LEVEL_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  junior: { bg: "bg-success/10", text: "text-success", border: "border-success/20" },
  mid: { bg: "bg-info/10", text: "text-info", border: "border-info/20" },
  senior: { bg: "bg-warning/10", text: "text-warning", border: "border-warning/20" },
  staff: { bg: "bg-danger/10", text: "text-danger", border: "border-danger/20" },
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

  const content = (
    <div
      className={`
        rounded-xl border bg-surface p-6 transition-all
        ${isCompleted ? "border-success/30" : "border-border-default"}
        ${hasAccess && !isCompleted ? "hover:border-danger/30" : ""}
        ${hasAccess && isCompleted ? "hover:border-success/50" : ""}
      `}
    >
      <div className="flex items-start gap-4">
        {/* Left icon */}
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isCompleted ? "bg-success/10" : "bg-danger/10"}`}>
          {isCompleted ? (
            <svg className="h-6 w-6 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg className="h-6 w-6 text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className={`rounded border px-1.5 py-0.5 text-xs font-medium ${levelStyle.bg} ${levelStyle.text} ${levelStyle.border}`}>
              {incident.level.toUpperCase()}
            </span>
            <span className="flex h-5 w-5 items-center justify-center rounded bg-danger-soft font-mono text-[10px] font-semibold text-danger">
              A
            </span>
          </div>
          <h3 className="font-display text-lg text-text-primary">
            {incident.title}
          </h3>
          <p className="mt-1 text-sm text-text-secondary line-clamp-2">{incident.summary}</p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-text-secondary">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {incident.durationMin} min
            </span>
            {isCompleted && completion && (
              <>
                <span className="flex items-center gap-1 text-warning">
                  {[1, 2, 3].map((star) => (
                    <svg
                      key={star}
                      className={`h-3.5 w-3.5 ${star <= completion.stars ? "fill-current" : "fill-none stroke-current"}`}
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                    >
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  ))}
                </span>
                <span className="text-text-secondary">{completion.score} pts</span>
              </>
            )}
            <div className="flex flex-wrap gap-1.5">
              {incident.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-surface-muted px-1.5 py-0.5 text-text-tertiary"
                >
                  {tag}
                </span>
              ))}
              {incident.tags.length > 3 && (
                <span className="text-text-tertiary">+{incident.tags.length - 3}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right action */}
        <div className="shrink-0 self-center">
          {!hasAccess && (
            <LockBadge type="purchase" label="Early Access" />
          )}
          {hasAccess && (
            <svg className={`h-5 w-5 ${isCompleted ? "text-text-tertiary" : "text-primary-text"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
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
