import Link from "next/link";

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-border-default">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
          <Link href="/" className="font-display text-lg text-text-primary">
            become.dev
          </Link>
          <Link
            href="/"
            className="text-sm text-text-secondary hover:text-text-primary"
          >
            ← Back to home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-12">
        <article className="prose prose-invert max-w-none prose-headings:font-display prose-headings:font-medium prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-p:text-text-secondary prose-a:text-primary-text prose-strong:text-text-primary prose-ul:text-text-secondary prose-li:marker:text-text-tertiary">
          {children}
        </article>
      </main>
    </div>
  );
}
