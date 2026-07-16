"use server";

import { createClient } from "@/lib/supabase/server";

const DEV_MODE = process.env.NODE_ENV === "development";

// In-memory fallback for development only — resets on server restart
const devMemoryStore = new Map<string, string[]>();
const DEV_USER_KEY = "dev-user";

export async function getDiscoveredConcepts(): Promise<string[]> {
  if (DEV_MODE) {
    return devMemoryStore.get(DEV_USER_KEY) ?? [];
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    const { data } = await supabase
      .from("profiles")
      .select("discovered_concepts")
      .eq("id", user.id)
      .single();

    return (data?.discovered_concepts as string[]) ?? [];
  } catch {
    return [];
  }
}

export async function discoverConcepts(conceptIds: string[]): Promise<string[]> {
  const current = await getDiscoveredConcepts();
  const newlyDiscovered = conceptIds.filter((id) => !current.includes(id));

  if (newlyDiscovered.length === 0) return [];

  const updated = [...current, ...newlyDiscovered];

  if (DEV_MODE) {
    devMemoryStore.set(DEV_USER_KEY, updated);
    return newlyDiscovered;
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        discovered_concepts: updated,
        updated_at: new Date().toISOString(),
      });

    return newlyDiscovered;
  } catch {
    return [];
  }
}

export async function isConceptDiscovered(conceptId: string): Promise<boolean> {
  const discovered = await getDiscoveredConcepts();
  return discovered.includes(conceptId);
}

export async function resetDiscoveredConcepts(): Promise<void> {
  if (DEV_MODE) {
    devMemoryStore.delete(DEV_USER_KEY);
    return;
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    await supabase
      .from("profiles")
      .update({ discovered_concepts: [], updated_at: new Date().toISOString() })
      .eq("id", user.id);
  } catch {
    // Silent fail
  }
}
