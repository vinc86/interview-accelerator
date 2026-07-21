import type { UserProfile } from "@/types/users";

const DEV_BYPASS_AUTH = process.env.NODE_ENV === "development";

export function isDevMode() {
  return DEV_BYPASS_AUTH;
}

export function getDevProfile(): UserProfile | null {
  if (DEV_BYPASS_AUTH) {
    return {
      id: "dev-user-001",
      email: "dev@become.dev",
      hasAccelerator: true,
      tier: "founding",
      isAdmin: true,
      createdAt: "2026-07-01T00:00:00Z",
    };
  }
  return null;
}
