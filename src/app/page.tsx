import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="relative min-h-dvh">
      {/* Header */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <Link href="/" className="font-display text-xl">
          <span className="text-logo-pre">become</span>
          <span className="text-primary-text">.dev</span>
        </Link>
        <Link
          href="/login"
          className="text-sm text-text-secondary transition-colors hover:text-text-primary"
        >
          Sign in
        </Link>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 py-24 md:py-32">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full bg-primary-soft px-4 py-1.5 text-sm font-medium text-primary-text">
            Interview prep for frontend engineers
          </span>
          <h1 className="mt-8 font-display text-4xl leading-[1.1] tracking-tight text-text-primary md:text-5xl lg:text-6xl">
            Practice the job,
            <br />
            <span className="text-primary-text">not the quiz.</span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-text-secondary md:text-xl">
            Simulated production incidents and hands-on debugging to help you
            land your next frontend role.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-8 font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Get early access
            </Link>
            <Link
              href="/assessment"
              className="inline-flex h-12 items-center justify-center gap-1.5 text-sm text-text-secondary transition-colors hover:text-text-primary"
            >
              Try free assessment
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* What's inside */}
      <section className="border-t border-border-default bg-surface-muted py-24">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="font-display text-2xl text-text-primary md:text-3xl">
            Prepare like you&apos;re already on the job
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <Link
              href="/warroom"
              className="group relative overflow-hidden rounded-2xl border border-border-default bg-surface p-8 transition-all hover:border-border-strong hover:shadow-lg"
            >
              <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-rose-500/15 blur-3xl transition-opacity group-hover:opacity-100 opacity-50" />
              <div className="relative">
                <span className="inline-flex rounded-full bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-400">
                  War Room
                </span>
                <h3 className="mt-4 font-display text-xl text-text-primary">
                  Production Incidents
                </h3>
                <p className="mt-3 text-text-secondary">
                  Read the briefing. Investigate the system. <br />Diagnose the bug.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary-text transition-transform group-hover:translate-x-1">
                  Enter War Room
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </div>
            </Link>

            <Link
              href="/labs"
              className="group relative overflow-hidden rounded-2xl border border-border-default bg-surface p-8 transition-all hover:border-border-strong hover:shadow-lg"
            >
              <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-cyan-500/15 blur-3xl transition-opacity group-hover:opacity-100 opacity-50" />
              <div className="relative">
                <div className="flex items-center gap-2">
                  <span className="inline-flex rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-400">
                    Labs
                  </span>
                  <span className="inline-flex rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-400">
                    Coming soon
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl text-text-primary">
                  Deep-Dive Debugging
                </h3>
                <p className="mt-3 text-text-secondary">
                  Hands-on in realistic codebases. <br /> Your DevTools, your terminal, your way.
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary-text transition-transform group-hover:translate-x-1">
                  Browse Labs
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Also included */}
      <section className="py-24">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="font-display text-2xl text-text-primary">Also included</h2>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border-default bg-surface p-6">
              <h3 className="font-display text-lg text-text-primary">Question Bank</h3>
              <p className="mt-2 text-sm text-text-secondary">
                200+ questions across JavaScript, React, TypeScript, CSS, and system design.
              </p>
            </div>
            <div className="rounded-2xl border border-border-default bg-surface p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg text-text-primary">Assessment</h3>
                <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">
                  Free
                </span>
              </div>
              <p className="mt-2 text-sm text-text-secondary">
                Discover your gaps before you start preparing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-t border-border-default bg-surface-muted py-24">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="font-display text-2xl text-text-primary md:text-3xl">
              One price. Everything included.
            </h2>
            <p className="mt-4 text-text-secondary">
              Lock in today&rsquo;s price. It rises as the catalog grows.
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-sm">
            <div className="relative overflow-hidden rounded-3xl border border-border-strong bg-surface p-8">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary-accent/10 blur-3xl" />

              <div className="relative">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-5xl text-text-primary">€49</span>
                  <span className="text-text-tertiary">one-time</span>
                </div>
                <p className="mt-2 text-sm text-text-secondary">Founding member pricing</p>

                <ul className="mt-8 space-y-4">
                  {[
                    "War Room incidents",
                    "Deep-Dive Labs",
                    "Scenario Bank",
                    "All future scenarios",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3 text-text-secondary">
                      <svg className="h-5 w-5 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      {item}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/signup"
                  className="mt-8 flex h-12 w-full items-center justify-center rounded-full bg-primary font-medium text-on-primary transition-colors hover:bg-primary-hover"
                >
                  Get started
                </Link>
                <p className="mt-4 text-center text-xs text-text-tertiary">
                  14-day money-back guarantee
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-default py-12">
        <div className="mx-auto max-w-5xl px-6">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <span className="font-display text-sm">
                <span className="text-logo-pre">become</span>
                <span className="text-primary-text">.dev</span>
              </span>
              <p className="mt-1 text-xs text-text-tertiary">Interview prep for frontend engineers</p>
            </div>
            <nav className="flex items-center gap-6 text-sm text-text-tertiary">
              <Link href="/impressum" className="transition-colors hover:text-text-secondary">
                Impressum
              </Link>
              <Link href="/privacy" className="transition-colors hover:text-text-secondary">
                Privacy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-text-secondary">
                Terms
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
