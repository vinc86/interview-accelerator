import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getScenario } from "@/lib/content";
import { getUserEntitlements } from "@/lib/auth";
import { Badge } from "@/components";
import { ScenarioRunner } from "./scenario-runner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const scenario = await getScenario(id, true);
    return {
      title: `${scenario.title} — Interview Accelerator`,
    };
  } catch {
    return {
      title: "Scenario — Interview Accelerator",
    };
  }
}

const BLOCK_LABELS = {
  A: "Diagnosis",
  B: "Judgment",
  C: "Articulation",
} as const;

export default async function ScenarioPage({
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

  let scenario;
  try {
    scenario = await getScenario(id, entitlements.hasAccelerator);
  } catch {
    notFound();
  }

  const hasFullAccess = scenario.free || entitlements.hasAccelerator;

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <nav className="mb-8">
        <Link
          href="/scenarios"
          className="text-sm text-text-secondary hover:text-text-primary"
        >
          ← Back to scenarios
        </Link>
      </nav>

      <header className="mb-8 border-b border-border-default pb-8">
        <div className="flex items-center gap-3">
          <span className="font-mono text-lg text-primary-text">
            {scenario.block}
          </span>
          <Badge>{BLOCK_LABELS[scenario.block]}</Badge>
          <Badge>{scenario.difficulty}</Badge>
          {scenario.free && <Badge variant="success">Free</Badge>}
        </div>
        <h1 className="mt-4 font-display text-3xl text-text-primary">
          {scenario.title}
        </h1>
        <p className="mt-2 text-text-secondary">{scenario.description}</p>
      </header>

      {!hasFullAccess ? (
        <div className="rounded-lg border border-lock-purchase bg-surface p-8 text-center">
          <h2 className="font-display text-xl text-text-primary">
            This scenario requires Early Access
          </h2>
          <p className="mt-2 text-text-secondary">
            Unlock all scenarios and future content with a one-time purchase.
          </p>
          <div className="mt-4 text-sm text-text-tertiary">
            <strong>Preview:</strong>
          </div>
          <p className="mt-2 text-sm text-text-secondary">{scenario.briefing}</p>
          <Link
            href="/signup"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
          >
            Get Early Access
          </Link>
        </div>
      ) : (
        <ScenarioRunner scenario={scenario} />
      )}
    </div>
  );
}
