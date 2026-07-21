import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listScenarios } from "@/lib/content";
import { getUserEntitlements } from "@/lib/auth";
import { Badge, LockBadge } from "@/components";

export const metadata = {
  title: "Scenarios — Interview Accelerator",
};

const FAMILY_LABELS: Record<string, string> = {
  diagnosis: "Diagnosis",
  judgment: "Judgment",
  articulation: "Articulation",
};

const FAMILIES = ["diagnosis", "judgment", "articulation"] as const;

export default async function ScenariosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const entitlements = user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };

  const scenarios = await listScenarios(entitlements.hasAccelerator);

  const groupedByFamily = {
    diagnosis: scenarios.filter((s) => s.family === "diagnosis"),
    judgment: scenarios.filter((s) => s.family === "judgment"),
    articulation: scenarios.filter((s) => s.family === "articulation"),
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
          {FAMILIES.map((family) => {
            const familyScenarios = groupedByFamily[family];
            if (familyScenarios.length === 0) return null;

            return (
              <section key={family}>
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="font-display text-xl text-text-primary">
                    {FAMILY_LABELS[family]}
                  </h2>
                </div>

                <div className="grid gap-4">
                  {familyScenarios.map((scenario) => (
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
