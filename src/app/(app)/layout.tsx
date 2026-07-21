import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isDevMode } from "@/lib/dev-auth";
import { AvatarDropdown } from "@/components/avatar-dropdown";
import { AppNav } from "@/components/app-nav";

export default async function AppLayout({
  children,
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return (
    <div className="min-h-dvh">
      <nav className="sticky top-0 z-40 border-b border-border-default bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="font-display text-xl">
              <span className="text-logo-pre">become</span>
              <span className="text-primary-text">.dev</span>
            </Link>
            <AppNav />
          </div>
          <div className="flex items-center gap-3">
            {isDevMode() && (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-xs text-warning">
                DEV MODE
              </span>
            )}
            <AvatarDropdown email={data.user?.email} />
          </div>
        </div>
      </nav>

      {children}
    </div>
  );
}
