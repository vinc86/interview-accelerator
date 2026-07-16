const DEV_BYPASS_AUTH = process.env.NODE_ENV === "development";

export function isDevMode() {
  return DEV_BYPASS_AUTH;
}

export function getDevUser() {
  if (DEV_BYPASS_AUTH) {
    return {
      id: "dev-user-001",
      email: "dev@become.dev",
    };
  }
  return null;
}

export function getDevEntitlements() {
  if (DEV_BYPASS_AUTH) {
    return {
      hasAccelerator: true,
      tier: "founding" as string | null,
      purchasedAt: "2026-07-01T00:00:00Z" as string | null,
    };
  }
  return null;
}
