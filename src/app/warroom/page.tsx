import Link from "next/link";
import { Badge, Card, LockBadge } from "@/components";
import { isDevMode, getDevEntitlements } from "@/lib/dev-auth";

export const metadata = {
  title: "War Room — Interview Accelerator",
  description: "Production incidents to diagnose. Briefings, investigation, post-mortems.",
};

interface Incident {
  id: string;
  title: string;
  description: string;
  difficulty: "mid" | "senior" | "staff";
  estimatedMinutes: number;
  tags: string[];
  free: boolean;
  status: "available" | "coming_soon";
}

// Tags describe the domain, never the mechanism of the fix.
const INCIDENTS: Incident[] = [
  {
    id: "memory-leak-react",
    title: "The Leaking Dashboard",
    description:
      "A React dashboard's memory usage grows unbounded over time. Users report the tab crashes after a few hours. Diagnose the leak, explain the root cause, and choose the correct fix.",
    difficulty: "senior",
    estimatedMinutes: 25,
    tags: ["React", "SPA", "production", "memory"],
    free: false,
    status: "available",
  },
  {
    id: "race-condition-api",
    title: "The Flickering Search",
    description:
      "Search results sometimes show stale data. The bug is intermittent and hard to reproduce. Read the code, identify the race condition, explain how to fix it.",
    difficulty: "mid",
    estimatedMinutes: 20,
    tags: ["Async", "Race Conditions", "AbortController"],
    free: false,
    status: "coming_soon",
  },
  {
    id: "hydration-mismatch",
    title: "The Broken Deploy",
    description:
      "After a Friday deploy, users report random UI glitches. The console shows hydration warnings. Find what changed and explain the fix.",
    difficulty: "senior",
    estimatedMinutes: 25,
    tags: ["SSR", "Hydration", "React", "Next.js"],
    free: false,
    status: "coming_soon",
  },
];

export default async function WarRoomPage() {
  const devEntitlements = getDevEntitlements();
  const hasAccess = devEntitlements?.hasAccelerator ?? false;

  const availableIncidents = INCIDENTS.filter((i) => i.status === "available");
  const comingSoonIncidents = INCIDENTS.filter((i) => i.status === "coming_soon");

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

      {availableIncidents.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 font-display text-xl text-text-primary">
            Available
          </h2>
          <div className="space-y-4">
            {availableIncidents.map((incident) => (
              <IncidentCard
                key={incident.id}
                incident={incident}
                hasAccess={hasAccess || incident.free}
              />
            ))}
          </div>
        </section>
      )}

      {comingSoonIncidents.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl text-text-primary">
            Coming Soon
          </h2>
          <div className="space-y-4">
            {comingSoonIncidents.map((incident) => (
              <IncidentCard
                key={incident.id}
                incident={incident}
                hasAccess={false}
                comingSoon
              />
            ))}
          </div>
        </section>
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
  comingSoon = false,
}: {
  incident: Incident;
  hasAccess: boolean;
  comingSoon?: boolean;
}) {
  const content = (
    <div
      className={`
        rounded-lg border bg-surface p-6 transition-colors
        ${comingSoon ? "border-dashed border-border-default opacity-60" : "border-border-default"}
        ${hasAccess && !comingSoon ? "hover:border-border-strong" : ""}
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
            {comingSoon && (
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-text-tertiary">
                Coming soon
              </span>
            )}
          </div>
          <p className="mb-4 text-sm text-text-secondary">{incident.description}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{incident.difficulty}</Badge>
            <span className="text-xs text-text-tertiary">
              ~{incident.estimatedMinutes} min
            </span>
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
          {!hasAccess && !comingSoon && (
            <LockBadge type="purchase" label="Early Access" />
          )}
          {hasAccess && !comingSoon && (
            <span className="text-sm text-primary-text">Investigate →</span>
          )}
        </div>
      </div>
    </div>
  );

  if (hasAccess && !comingSoon) {
    return <Link href={`/warroom/${incident.id}`}>{content}</Link>;
  }

  return content;
}
