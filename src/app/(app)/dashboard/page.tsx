import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listScenarios, listPatterns } from "@/lib/content";
import { getUserEntitlements, isAdmin } from "@/lib/auth";
import { isDevMode } from "@/lib/dev-auth";
import { getCompletedIncidents } from "@/lib/incident-progress";
import { Badge, Card } from "@/components";

export const metadata = {
  title: "Your Progress — Interview Accelerator",
};

const FAMILY_LABELS: Record<string, string> = {
  diagnosis: "Diagnosis",
  judgment: "Judgment",
  articulation: "Articulation",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user && !isDevMode()) {
    redirect("/login?next=/dashboard");
  }

  const entitlements = data.user
    ? await getUserEntitlements(data.user.id)
    : { hasAccelerator: false, tier: null, purchasedAt: null };

  
  const isAdminUser = data.user && await isAdmin(data.user.id);
  const scenarios = await listScenarios(entitlements.hasAccelerator);

  // Load stats
  const completedIncidents = await getCompletedIncidents();
  const completedIds = completedIncidents.map((c) => c.incidentId);
  const patterns = await listPatterns(completedIds);

  const totalIncidents = completedIncidents.length;
  const totalPatterns = patterns.length;
  const totalTime = completedIncidents.reduce((sum, c) => sum + c.durationSeconds, 0);
  const avgAccuracy = totalIncidents > 0
    ? Math.round(
        (completedIncidents.filter((c) => c.firstTryDiagnose && c.firstTryFix).length / totalIncidents) * 100
      )
    : 0;

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8">
        <h1 className="font-display text-3xl text-text-primary">Your Progress</h1>
        <p className="mt-2 text-text-secondary">
          Pick up where you left off or start something new.
        </p>
      </header>

      {!entitlements?.hasAccelerator && !isAdminUser && (
        <Card className="mb-8 border-lock-purchase">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg text-text-primary">
                Unlock full access
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Get all scenarios, War Room incidents, and labs with early access.
              </p>
            </div>
            <Link
              href="/"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              Get Early Access
            </Link>
          </div>
        </Card>
      )}

      {/* Stats */}
      {totalIncidents > 0 && (
        <section className="mb-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">{totalIncidents}</p>
              <p className="mt-1 text-sm text-text-tertiary">Incidents solved</p>
            </div>
            <div className="rounded-xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">{totalPatterns}</p>
              <p className="mt-1 text-sm text-text-tertiary">Patterns unlocked</p>
            </div>
            <div className="rounded-xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">{avgAccuracy}%</p>
              <p className="mt-1 text-sm text-text-tertiary">First-try accuracy</p>
            </div>
            <div className="rounded-xl border border-border-default bg-surface p-4">
              <p className="text-2xl font-semibold text-text-primary">
                {totalTime >= 3600
                  ? `${Math.floor(totalTime / 3600)}h ${Math.floor((totalTime % 3600) / 60)}m`
                  : `${Math.floor(totalTime / 60)}m`}
              </p>
              <p className="mt-1 text-sm text-text-tertiary">Time invested</p>
            </div>
          </div>
        </section>
      )}

      <section className="mb-12">
        <h2 className="mb-4 font-display text-xl text-text-primary">
          Quick Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Link href="/assessment">
            <Card variant="interactive" className="h-full">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-medium text-text-primary">
                    Calibration
                  </h3>
                  <p className="text-xs text-text-secondary">Find your level</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link href="/scenarios">
            <Card variant="interactive" className="h-full">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary-text">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-medium text-text-primary">
                    Questions
                  </h3>
                  <p className="text-xs text-text-secondary">Scenarios B/C</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link href="/labs">
            <Card variant="interactive" className="h-full">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-info-soft text-info">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-medium text-text-primary">
                    Labs
                  </h3>
                  <p className="text-xs text-text-secondary">Debug real code</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link href="/warroom">
            <Card variant="interactive" className="h-full">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-medium text-text-primary">War Room</h3>
                  <p className="text-xs text-text-secondary">Diagnose incidents</p>
                </div>
              </div>
            </Card>
          </Link>

          <Link href="/patterns">
            <Card variant="interactive" className="h-full">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning-soft text-warning">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-medium text-text-primary">Patterns</h3>
                  <p className="text-xs text-text-secondary">Your pattern deck</p>
                </div>
              </div>
            </Card>
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl text-text-primary">
          Scenarios
        </h2>

        {scenarios.length === 0 ? (
          <Card className="text-center">
            <p className="text-text-tertiary">
              Scenarios are being prepared. Check back soon.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {scenarios.map((scenario) => (
              <Link
                key={scenario.id}
                href={`/scenarios/${scenario.id}`}
                className="flex items-center justify-between rounded-lg border border-border-default bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="flex items-center gap-4">
                  <div>
                    <h3 className="font-medium text-text-primary">
                      {scenario.title}
                    </h3>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge>{FAMILY_LABELS[scenario.family]}</Badge>
                      <Badge>{scenario.difficulty}</Badge>
                    </div>
                  </div>
                </div>

                {!scenario.free ? (
                  <span className="text-xs text-lock-purchase">Locked</span>
                ) : (
                  <span className="text-xs text-text-tertiary">→</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
