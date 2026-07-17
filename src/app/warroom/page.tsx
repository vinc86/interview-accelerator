import Link from "next/link";
import { Badge, Card, LockBadge } from "@/components";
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
        <div className="flex items-center gap-3">
          <h1 className="font-display text-3xl text-text-primary">War Room</h1>
          {isDevMode() && (
            <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
              DEV MODE
            </span>
          )}
        </div>
        <p className="mt-2 max-w-2xl text-text-secondary">
          Production incidents to diagnose. Read the briefing, investigate the code,
          identify the root cause, and write a post-mortem. No timer — focus on
          understanding, not speed.
        </p>
      </header>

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

  const content = (
    <div
      className={`
        rounded-lg border bg-surface p-6 transition-colors
        ${isCompleted ? "border-success-border" : "border-border-default"}
        ${hasAccess ? "hover:border-border-strong" : ""}
      `}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-danger-soft font-mono text-xs text-danger">
              A
            </span>
            <h3 className="font-display text-lg text-text-primary">
              {incident.title}
            </h3>
            {isCompleted && (
              <span className="flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Done
              </span>
            )}
          </div>
          <p className="mb-4 text-sm text-text-secondary">{incident.summary}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{incident.level}</Badge>
            <span className="text-xs text-text-tertiary">
              ~{incident.durationMin} min
            </span>
            {isCompleted && completion && (
              <>
                <span className="text-text-tertiary">·</span>
                <span className="flex items-center gap-0.5 text-xs text-warning">
                  {[1, 2, 3].map((star) => (
                    <svg
                      key={star}
                      className={`h-3 w-3 ${star <= completion.stars ? "fill-current" : "fill-none stroke-current"}`}
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                    >
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  ))}
                </span>
                <span className="text-xs text-text-secondary">{completion.score} pts</span>
              </>
            )}
            <span className="text-text-tertiary">·</span>
            {incident.tags.map((tag) => (
              <span
                key={tag}
                className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-text-secondary"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="shrink-0">
          {!hasAccess && (
            <LockBadge type="purchase" label="Early Access" />
          )}
          {hasAccess && !isCompleted && (
            <span className="text-sm text-primary-text">Investigate →</span>
          )}
          {hasAccess && isCompleted && (
            <span className="text-sm text-text-secondary">Review →</span>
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
