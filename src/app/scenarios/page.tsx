import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listScenarios } from "@/lib/content";
import { getUserEntitlements } from "@/lib/auth";
import { Badge, LockBadge } from "@/components";

export const metadata = {
  title: "Scenarios — Interview Accelerator",
};

const BLOCK_LABELS = {
  A: "Diagnosis",
  B: "Judgment",
  C: "Articulation",
} as const;

export default async function ScenariosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };

  const scenarios = await listScenarios(entitlements.hasAccelerator);

  const groupedByBlock = {
    A: scenarios.filter((s) => s.block === "A"),
    B: scenarios.filter((s) => s.block === "B"),
    C: scenarios.filter((s) => s.block === "C"),
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-12">
        <h1 className="font-display text-3xl text-text-primary">Scenarios</h1>
        <p className="mt-2 text-text-secondary">
          Practice the three skills that separate senior from mid-level
        </p>
      </header>

      {scenarios.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-default p-12 text-center">
          <p className="text-text-tertiary">
            Scenarios are being prepared. Check back soon.
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {(["A", "B", "C"] as const).map((block) => {
            const blockScenarios = groupedByBlock[block];
            if (blockScenarios.length === 0) return null;

            return (
              <section key={block}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="font-mono text-lg text-primary-text">
                    {block}
                  </span>
                  <h2 className="font-display text-xl text-text-primary">
                    {BLOCK_LABELS[block]}
                  </h2>
                </div>

                <div className="grid gap-4">
                  {blockScenarios.map((scenario) => (
                    <Link
                      key={scenario.id}
                      href={`/scenarios/${scenario.id}`}
                      className="group flex items-center justify-between rounded-lg border border-border-default bg-surface p-5 transition-colors hover:border-border-strong"
                    >
                      <div className="flex items-center gap-4">
                        <div>
                          <h3 className="font-medium text-text-primary group-hover:text-primary-text">
                            {scenario.title}
                          </h3>
                          <div className="mt-1 flex items-center gap-2">
                            <Badge>{scenario.difficulty}</Badge>
                          </div>
                        </div>
                      </div>

                      {!scenario.free && (
                        <LockBadge type="purchase" label="Early Access" />
                      )}
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
