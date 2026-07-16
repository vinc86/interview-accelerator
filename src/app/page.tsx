import Link from "next/link";

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 font-mono text-xs tracking-wide text-primary-text">
      {children}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-xs uppercase tracking-widest text-text-tertiary">
      {children}
    </span>
  );
}

function FeatureCard({
  tag,
  title,
  description,
  free,
}: {
  tag: string;
  title: string;
  description: string;
  free?: boolean;
}) {
  return (
    <div className="group relative rounded-lg border border-border-default bg-surface p-6 transition-colors hover:border-border-strong">
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-text-tertiary">
          {tag}
        </span>
        {free && (
          <span className="rounded-full bg-success-soft px-2 py-0.5 font-mono text-xs text-success">
            Free
          </span>
        )}
      </div>
      <h3 className="mb-2 font-display text-lg text-text-primary">{title}</h3>
      <p className="text-sm leading-relaxed text-text-secondary">{description}</p>
    </div>
  );
}

function BlockCard({
  letter,
  title,
  description,
}: {
  letter: string;
  title: string;
  description: string;
}) {
  return (
    <div className="relative">
      <div className="absolute -left-4 top-0 font-mono text-6xl font-medium text-border-default opacity-50 select-none">
        {letter}
      </div>
      <div className="relative pt-8 pl-8">
        <h3 className="mb-2 font-display text-xl text-text-primary">{title}</h3>
        <p className="text-sm leading-relaxed text-text-secondary">{description}</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* Subtle grain texture */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Header */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-display text-lg text-text-primary">become.dev</span>
        </Link>
        <nav className="flex items-center gap-6">
          <Link
            href="/login"
            className="text-sm text-text-secondary transition-colors hover:text-text-primary"
          >
            Sign in
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24 pt-16 md:pt-24">
        <div className="grid gap-12 md:grid-cols-2 md:items-center md:gap-16">
          <div>
            <Badge>Early Access</Badge>
            <h1 className="mt-6 font-display text-4xl leading-tight text-text-primary md:text-5xl">
              Senior frontend interviews,{" "}
              <span className="text-primary-text">systematically prepared</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-text-secondary">
              Stop guessing what they will ask. The Interview Accelerator drills the three
              skills that separate mid-level from senior: diagnosing production issues,
              making sound tradeoffs, and articulating technical decisions under pressure.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-6 font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Lock your early-access price
              </Link>
              <span className="text-sm text-text-tertiary">
                Price rises as the catalog grows
              </span>
            </div>
          </div>

          {/* Hero visual - abstract representation of the framework */}
          <div className="relative hidden md:block">
            <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-primary-accent opacity-5 blur-3xl" />
            <div className="relative grid grid-cols-3 gap-3">
              {["A", "B", "C"].map((letter, i) => (
                <div
                  key={letter}
                  className="flex aspect-square flex-col items-center justify-center rounded-lg border border-border-default bg-surface p-4"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <span className="font-mono text-2xl text-primary-text">{letter}</span>
                  <span className="mt-1 text-xs text-text-tertiary">
                    {["Diagnosis", "Judgment", "Articulation"][i]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* The Framework */}
      <section className="relative z-10 border-t border-border-default bg-surface-muted py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionLabel>The Framework</SectionLabel>
          <h2 className="mt-4 max-w-2xl font-display text-2xl text-text-primary md:text-3xl">
            Three skills that separate senior from mid-level
          </h2>

          <div className="mt-16 grid gap-16 md:grid-cols-3 md:gap-12">
            <BlockCard
              letter="A"
              title="Diagnosis"
              description="War Room-style incidents. Read the briefing, investigate the system, write the post-mortem. Real production debugging under pressure."
            />
            <BlockCard
              letter="B"
              title="Judgment"
              description="Scenario-based tradeoffs with plausible options. No trick questions — every choice has merit. Defend your reasoning."
            />
            <BlockCard
              letter="C"
              title="Articulation"
              description="Timed verbal answers with rubrics. Explain complex topics clearly, structure your thoughts, speak like a senior."
            />
          </div>
        </div>
      </section>

      {/* What You Get */}
      <section className="relative z-10 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <SectionLabel>What You Get</SectionLabel>
          <h2 className="mt-4 max-w-2xl font-display text-2xl text-text-primary md:text-3xl">
            Everything you need to show up prepared
          </h2>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              tag="assessment"
              title="Calibration Ladder"
              description="Find your starting point. 5 escalating challenges that reveal where to focus your prep."
              free
            />
            <FeatureCard
              tag="questions"
              title="Scenario Bank"
              description="Tradeoff decisions and verbal drills. Real interview patterns, not LeetCode."
            />
            <FeatureCard
              tag="warroom"
              title="War Room"
              description="Production incidents to diagnose. Briefings, investigation, post-mortems."
            />
            <FeatureCard
              tag="labs"
              title="Deep-Dive Labs"
              description="Hands-on debugging in realistic codebases. Memory leaks, race conditions, performance."
            />
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-dashed border-border-default p-6">
              <span className="font-mono text-xs uppercase tracking-wider text-text-tertiary">
                behavioral
              </span>
              <p className="mt-3 text-sm text-text-tertiary">
                Coming soon. Technical behavioral questions, not "tell me your weakness."
              </p>
            </div>
            <div className="rounded-lg border border-dashed border-border-default p-6">
              <span className="font-mono text-xs uppercase tracking-wider text-text-tertiary">
                companies
              </span>
              <p className="mt-3 text-sm text-text-tertiary">
                Coming with the simulator. JD-driven prep for your specific target company.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="relative z-10 border-t border-border-default bg-surface-muted py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <SectionLabel>Early Access Pricing</SectionLabel>
            <h2 className="mt-4 font-display text-2xl text-text-primary md:text-3xl">
              The price rises as the catalog grows
            </h2>
            <p className="mt-4 text-text-secondary">
              Lock in today's price forever. You keep your tier as we add scenarios weekly.
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-md">
            <div className="relative overflow-hidden rounded-lg border border-border-strong bg-surface p-8">
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary-accent opacity-10 blur-2xl" />

              <div className="relative">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-4xl text-text-primary">€49</span>
                  <span className="text-text-tertiary">one-time</span>
                </div>
                <p className="mt-1 text-sm text-text-secondary">
                  Current tier: Founding Members
                </p>

                <ul className="mt-8 space-y-3">
                  {[
                    "Full access to all current scenarios",
                    "Every new scenario we add",
                    "War Room incidents + Labs",
                    "Calibration ladder (free preview)",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm">
                      <svg
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span className="text-text-secondary">{item}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/signup"
                  className="mt-8 flex h-12 w-full items-center justify-center rounded-md border border-border-strong text-sm font-medium text-text-primary transition-colors hover:border-text-tertiary hover:bg-surface-muted"
                >
                  Get started
                </Link>
                <p className="mt-4 text-center text-xs text-text-tertiary">
                  14-day right of withdrawal. No questions asked.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Placeholder */}
      <section className="relative z-10 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="rounded-lg border border-dashed border-border-default p-12 text-center">
            <p className="font-mono text-sm text-text-tertiary">
              Testimonials and social proof will appear here as early access users share
              their results.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border-default py-12">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm text-text-secondary">become.dev</span>
            </div>
            <nav className="flex items-center gap-6">
              <Link
                href="/impressum"
                className="text-sm text-text-tertiary transition-colors hover:text-text-secondary"
              >
                Impressum
              </Link>
              <Link
                href="/privacy"
                className="text-sm text-text-tertiary transition-colors hover:text-text-secondary"
              >
                Privacy
              </Link>
              <Link
                href="/terms"
                className="text-sm text-text-tertiary transition-colors hover:text-text-secondary"
              >
                Terms
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
