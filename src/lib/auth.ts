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
  // TODO: Fetch from Supabase when payment system is ready
  return {
    hasAccelerator: false,
    tier: null as string | null,
    purchasedAt: null as string | null,
  };
}
