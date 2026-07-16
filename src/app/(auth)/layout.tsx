import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="font-display text-lg text-text-primary">
          become.dev
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-24">
        {children}
      </main>
    </div>
  );
}
