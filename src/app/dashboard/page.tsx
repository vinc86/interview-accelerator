import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listScenarios } from "@/lib/content";
import { getUserEntitlements } from "@/lib/auth";
import { isDevMode } from "@/lib/dev-auth";
import { Badge, Card } from "@/components";

export const metadata = {
  title: "Your Progress — Interview Accelerator",
};

const BLOCK_LABELS = {
  A: "Diagnosis",
  B: "Judgment",
  C: "Articulation",
} as const;

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user && !isDevMode()) {
    redirect("/login?next=/dashboard");
  }

  const entitlements = data.user
    ? await getUserEntitlements(data.user.id)
    : { hasAccelerator: false, tier: null, purchasedAt: null };

  const scenarios = await listScenarios(entitlements.hasAccelerator);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-3xl text-text-primary">Your Progress</h1>
          {isDevMode() && (
            <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
              DEV MODE
            </span>
          )}
        </div>
        <p className="mt-2 text-text-secondary">
          Pick up where you left off or start something new.
        </p>
      </header>

      {!entitlements?.hasAccelerator && (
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

          <Link href="/concepts">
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
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="font-medium text-text-primary">Concepts</h3>
                  <p className="text-xs text-text-secondary">Discover & learn</p>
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
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-muted font-mono text-sm text-primary-text">
                    {scenario.block}
                  </span>
                  <div>
                    <h3 className="font-medium text-text-primary">
                      {scenario.title}
                    </h3>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge>{BLOCK_LABELS[scenario.block]}</Badge>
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

      <footer className="mt-12 border-t border-border-default pt-8">
        <form
          action={async () => {
            "use server";
            const supabase = await createClient();
            await supabase.auth.signOut();
            redirect("/");
          }}
        >
          <button
            type="submit"
            className="text-sm text-text-tertiary hover:text-text-secondary"
          >
            Sign out
          </button>
        </form>
      </footer>
    </div>
  );
}
