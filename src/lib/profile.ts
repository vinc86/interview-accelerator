import { createClient } from "@/lib/supabase/server";
import { isDevMode, getDevProfile } from "@/lib/dev-auth";
import type { UserProfile } from "@/types/users";

export async function getProfile(): Promise<UserProfile | null> {
  if (isDevMode()) {
    return getDevProfile();
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, has_accelerator, tier, is_admin, created_at")
    .eq("id", user.id)
    .single();

  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    hasAccelerator: profile.has_accelerator,
    tier: profile.tier,
    isAdmin: profile.is_admin,
    createdAt: profile.created_at,
  };
}

export async function hasAcceleratorAccess(): Promise<boolean> {
  const profile = await getProfile();
  return profile?.hasAccelerator ?? false;
}
