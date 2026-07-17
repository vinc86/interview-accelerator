import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components";
import { isDevMode, getDevEntitlements } from "@/lib/dev-auth";
import { getIncident } from "@/lib/content";
import { IncidentRunner } from "./incident-runner";
import type { WarRoomIncident, WarRoomIncidentPreview } from "@/types/content";

function isFullIncident(
  data: WarRoomIncident | WarRoomIncidentPreview
): data is WarRoomIncident {
  return "briefing" in data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const devEntitlements = getDevEntitlements();
  const hasAccess = devEntitlements?.hasAccelerator ?? false;

  try {
    const incident = await getIncident(id, hasAccess);
    return {
      title: `${incident.title} — War Room — Interview Accelerator`,
      description: incident.summary,
    };
  } catch {
    return { title: "Incident Not Found — Interview Accelerator" };
  }
}

export default async function IncidentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const devEntitlements = getDevEntitlements();
  const hasAccess = devEntitlements?.hasAccelerator ?? false;

  let incident: WarRoomIncident | WarRoomIncidentPreview;
  try {
    incident = await getIncident(id, hasAccess);
  } catch {
    notFound();
  }

  // If user doesn't have access, show locked view
  if (!isFullIncident(incident)) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <nav className="mb-8">
          <Link
            href="/warroom"
            className="text-sm text-text-secondary hover:text-text-primary"
          >
            ← Back to War Room
          </Link>
        </nav>

        <div className="rounded-lg border border-lock-purchase bg-surface p-12 text-center">
          <h1 className="font-display text-2xl text-text-primary">
            {incident.title}
          </h1>
          <p className="mt-2 text-text-secondary">{incident.summary}</p>
          <p className="mt-6 text-text-tertiary">
            This incident requires Early Access.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
          >
            Get Early Access
          </Link>
        </div>
      </div>
    );
  }

  // Prepare props for the runner — NO solution or postMortem
  const runnerProps = {
    id: incident.id,
    slug: incident.slug,
    title: incident.title,
    briefing: incident.briefing,
    hypothesis: incident.hypothesis,
    files: incident.files,
    gitHistory: incident.gitHistory,
    findTheBug: incident.findTheBug,
    rootCause: incident.rootCause,
    fixChoice: incident.fixChoice,
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <nav className="mb-8 flex items-center justify-between">
        <Link
          href="/warroom"
          className="text-sm text-text-secondary hover:text-text-primary"
        >
          ← Back to War Room
        </Link>
        {isDevMode() && (
          <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
            DEV MODE
          </span>
        )}
      </nav>

      <header className="mb-8 border-b border-border-default pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded bg-danger-soft font-mono text-xs text-danger">
            A
          </span>
          <Badge>{incident.level}</Badge>
          <span className="text-xs text-text-tertiary">
            ~{incident.durationMin} min
          </span>
          {incident.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-text-secondary"
            >
              {tag}
            </span>
          ))}
        </div>
        <h1 className="mt-4 font-display text-3xl text-text-primary">
          {incident.title}
        </h1>
        <p className="mt-2 text-text-secondary">{incident.summary}</p>
      </header>

      <IncidentRunner incident={runnerProps} />
    </div>
  );
}
