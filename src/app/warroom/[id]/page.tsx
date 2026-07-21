import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getUserEntitlements } from "@/lib/auth";
import { isDevMode } from "@/lib/dev-auth";
import { getIncident } from "@/lib/content";
import { getTechCategory, type TechCategory } from "@/lib/tech-category";
import { IncidentRunner } from "./incident-runner";
import type { WarRoomIncident, WarRoomIncidentPreview, TechTag } from "@/types/content";

function isFullIncident(
  data: WarRoomIncident | WarRoomIncidentPreview
): data is WarRoomIncident {
  return "briefing" in data;
}

const CATEGORY_STYLES: Record<TechCategory, string> = {
  lang: "bg-[var(--cat-lang-bg)] text-[var(--cat-lang-text)] border-[var(--cat-lang-line)]",
  data: "bg-[var(--cat-data-bg)] text-[var(--cat-data-text)] border-[var(--cat-data-line)]",
  runtime: "bg-[var(--cat-runtime-bg)] text-[var(--cat-runtime-text)] border-[var(--cat-runtime-line)]",
  process: "bg-[var(--cat-process-bg)] text-[var(--cat-process-text)] border-[var(--cat-process-line)]",
};

function getTechStyle(tag: TechTag): string {
  const category = getTechCategory(tag);
  return CATEGORY_STYLES[category];
}

const LEVEL_COLORS: Record<string, { bg: string; text: string }> = {
  mid: { bg: "bg-info-soft", text: "text-info" },
  senior: { bg: "bg-warning-soft", text: "text-warning" },
  staff: { bg: "bg-danger-soft", text: "text-danger" },
};

function getLevelStyle(level: string) {
  return LEVEL_COLORS[level.toLowerCase()] || { bg: "bg-surface-muted", text: "text-text-secondary" };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };
  const hasAccess = entitlements.hasAccelerator;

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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };
  const hasAccess = entitlements.hasAccelerator;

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
    investigationZones: incident.investigationZones,
    maxFlags: incident.maxFlags,
    evidenceQuestions: incident.evidenceQuestions,
    causalChain: incident.causalChain,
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
          {(() => {
            const levelStyle = getLevelStyle(incident.level);
            return (
              <span className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${levelStyle.bg} ${levelStyle.text}`}>
                {incident.level}
              </span>
            );
          })()}
          <span className="text-xs text-text-secondary">
            ~{incident.durationMin} min
          </span>
          <span className="text-text-tertiary">·</span>
          {incident.tech.map((tag) => (
            <span
              key={tag}
              className={`rounded border px-2 py-0.5 text-xs font-medium ${getTechStyle(tag as TechTag)}`}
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
