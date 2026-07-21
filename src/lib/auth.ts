import { createClient } from "./supabase/server";

const ALLOWED_REDIRECTS = [
  "/",
  "/assessment",
  "/questions",
  "/warroom",
  "/labs",
  "/scenarios",
];

export function isValidRedirect(path: string | null): boolean {
  if (!path) return false;
  if (!path.startsWith("/")) return false;
  if (path.startsWith("//")) return false;

  const pathname = path.split("?")[0];
  return ALLOWED_REDIRECTS.some(
    (allowed) => pathname === allowed || pathname.startsWith(allowed + "/")
  );
}

export function getSafeRedirect(next: string | null, fallback = "/"): string {
  if (isValidRedirect(next)) {
    return next!;
  }
  return fallback;
}

export async function getUserEntitlements(userId: string) {
   const supabase = await createClient();

    const { data: profile } = await supabase
    .from("profiles")
    .select("has_accelerator, tier")
    .eq("id", userId)
    .single();

  return {
    hasAccelerator: profile?.has_accelerator ?? false,
    tier: profile?.tier ?? null,
    purchasedAt: null as string | null,
  };
}


export async function isAdmin(userId: string){
  const supabase = await createClient();

  const { data: profile } = await supabase
  .from("profiles")
  .select("is_admin")
  .eq("id", userId)
  .single();

  return profile?.is_admin
}
