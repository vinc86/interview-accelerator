import Link from "next/link";
import { Badge, Card, LockBadge } from "@/components";
import { createClient } from "@/lib/supabase/server";
import { getUserEntitlements } from "@/lib/auth";
import { isDevMode } from "@/lib/dev-auth";

export const metadata = {
  title: "Labs — Interview Accelerator",
  description: "Hands-on debugging in real codebases with DevTools",
};

interface Lab {
  id: string;
  title: string;
  description: string;
  difficulty: "mid" | "senior" | "staff";
  estimatedMinutes: number;
  tags: string[];
  free: boolean;
  status: "available" | "coming_soon";
  repoUrl?: string;
  tools: string[];
}

const LABS: Lab[] = [
  {
    id: "memory-leak-profiler",
    title: "Memory Leak Profiler Lab",
    description:
      "Clone a React app with a memory leak. Use Chrome DevTools Memory panel to identify the leak, take heap snapshots, and verify your fix. Hands-on debugging.",
    difficulty: "senior",
    estimatedMinutes: 60,
    tags: ["React", "Memory", "Chrome DevTools", "Heap Snapshots"],
    free: false,
    status: "available",
    repoUrl: "https://github.com/become-dev/lab-memory-leak",
    tools: ["Chrome DevTools", "Memory Panel", "Performance Monitor"],
  },
  {
    id: "perf-react-profiler",
    title: "React Performance Lab",
    description:
      "Profile a slow React app. Use React DevTools Profiler to find unnecessary re-renders, identify bottlenecks, and implement optimizations. Measure before/after.",
    difficulty: "senior",
    estimatedMinutes: 45,
    tags: ["React", "Performance", "React DevTools", "Profiler"],
    free: false,
    status: "coming_soon",
    tools: ["React DevTools", "Profiler", "Performance Panel"],
  },
  {
    id: "network-waterfall",
    title: "Network Waterfall Lab",
    description:
      "Debug a page with poor loading performance. Analyze the network waterfall, identify blocking resources, implement lazy loading and resource hints.",
    difficulty: "mid",
    estimatedMinutes: 40,
    tags: ["Performance", "Network", "Loading", "Lighthouse"],
    free: false,
    status: "coming_soon",
    tools: ["Network Panel", "Lighthouse", "Coverage"],
  },
];

export default async function LabsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };
  const hasAccess = entitlements.hasAccelerator;

  const availableLabs = LABS.filter((l) => l.status === "available");
  const comingSoonLabs = LABS.filter((l) => l.status === "coming_soon");

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-12">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-3xl text-text-primary">Labs</h1>
          {isDevMode() && (
            <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
              DEV MODE
            </span>
          )}
        </div>
        <p className="mt-2 max-w-2xl text-text-secondary">
          Hands-on debugging in real codebases. Clone the repo, open DevTools,
          and fix real bugs. Each lab teaches a specific debugging skill
          interviewers expect seniors to have.
        </p>
      </header>

      {/* How it works */}
      <Card className="mb-12">
        <h2 className="mb-4 font-display text-lg text-text-primary">
          How Labs Work
        </h2>
        <ol className="space-y-3">
          <li className="flex items-start gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs text-primary-text">
              1
            </span>
            <span className="text-text-secondary">
              Clone the lab repository to your machine
            </span>
          </li>
          <li className="flex items-start gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs text-primary-text">
              2
            </span>
            <span className="text-text-secondary">
              Follow the setup instructions and run the app locally
            </span>
          </li>
          <li className="flex items-start gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs text-primary-text">
              3
            </span>
            <span className="text-text-secondary">
              Use Chrome/React DevTools to investigate the bug
            </span>
          </li>
          <li className="flex items-start gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs text-primary-text">
              4
            </span>
            <span className="text-text-secondary">
              Implement and verify your fix, then check the solution branch
            </span>
          </li>
        </ol>
      </Card>

      {availableLabs.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 font-display text-xl text-text-primary">
            Available
          </h2>
          <div className="space-y-4">
            {availableLabs.map((lab) => (
              <LabCard
                key={lab.id}
                lab={lab}
                hasAccess={hasAccess || lab.free}
              />
            ))}
          </div>
        </section>
      )}

      {comingSoonLabs.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl text-text-primary">
            Coming Soon
          </h2>
          <div className="space-y-4">
            {comingSoonLabs.map((lab) => (
              <LabCard key={lab.id} lab={lab} hasAccess={false} comingSoon />
            ))}
          </div>
        </section>
      )}

      {!hasAccess && (
        <Card className="mt-12 border-lock-purchase text-center">
          <h2 className="font-display text-xl text-text-primary">
            Unlock all labs
          </h2>
          <p className="mt-2 text-text-secondary">
            Get full access to every lab and its solution branch.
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

function LabCard({
  lab,
  hasAccess,
  comingSoon = false,
}: {
  lab: Lab;
  hasAccess: boolean;
  comingSoon?: boolean;
}) {
  return (
    <div
      className={`
        rounded-lg border bg-surface p-6 transition-colors
        ${comingSoon ? "border-dashed border-border-default opacity-60" : "border-border-default"}
      `}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-info-soft font-mono text-xs text-info">
              L
            </span>
            <h3 className="font-display text-lg text-text-primary">
              {lab.title}
            </h3>
            {comingSoon && (
              <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-text-tertiary">
                Coming soon
              </span>
            )}
          </div>
          <p className="mb-4 text-sm text-text-secondary">{lab.description}</p>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge>{lab.difficulty}</Badge>
            <span className="text-xs text-text-tertiary">
              ~{lab.estimatedMinutes} min
            </span>
            <span className="text-text-tertiary">·</span>
            {lab.tags.map((tag) => (
              <span
                key={tag}
                className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-text-secondary"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Tools needed */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-tertiary">Tools:</span>
            {lab.tools.map((tool) => (
              <span
                key={tool}
                className="rounded border border-border-default bg-surface px-2 py-0.5 text-xs text-text-secondary"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>

        <div className="shrink-0">
          {!hasAccess && !comingSoon && (
            <LockBadge type="purchase" label="Early Access" />
          )}
          {hasAccess && !comingSoon && lab.repoUrl && (
            <a
              href={lab.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-surface-muted px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-border-default"
            >
              <svg
                className="h-4 w-4"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              Clone repo
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
