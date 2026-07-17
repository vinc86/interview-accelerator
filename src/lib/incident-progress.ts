"use server";

import { createClient } from "@/lib/supabase/server";

const DEV_MODE = process.env.NODE_ENV === "development";

export interface IncidentCompletion {
  incidentId: string;
  completedAt: string;
  score: number;
  stars: number;
}

// In-memory fallback for development only — resets on server restart
const devMemoryStore = new Map<string, IncidentCompletion[]>();
const DEV_USER_KEY = "dev-user";

export async function getCompletedIncidents(): Promise<IncidentCompletion[]> {
  if (DEV_MODE) {
    return devMemoryStore.get(DEV_USER_KEY) ?? [];
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    const { data } = await supabase
      .from("profiles")
      .select("completed_incidents")
      .eq("id", user.id)
      .single();

    return (data?.completed_incidents as IncidentCompletion[]) ?? [];
  } catch {
    return [];
  }
}

export async function markIncidentComplete(
  incidentId: string,
  score: number,
  stars: number
): Promise<void> {
  const current = await getCompletedIncidents();

  // Check if already completed — update if better score
  const existingIndex = current.findIndex((c) => c.incidentId === incidentId);
  const completion: IncidentCompletion = {
    incidentId,
    completedAt: new Date().toISOString(),
    score,
    stars,
  };

  let updated: IncidentCompletion[];
  if (existingIndex >= 0) {
    // Only update if new score is better
    if (score > current[existingIndex].score) {
      updated = [...current];
      updated[existingIndex] = completion;
    } else {
      return; // No update needed
    }
  } else {
    updated = [...current, completion];
  }

  if (DEV_MODE) {
    devMemoryStore.set(DEV_USER_KEY, updated);
    return;
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return;

    await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        completed_incidents: updated,
        updated_at: new Date().toISOString(),
      });
  } catch {
    // Silent fail
  }
}

export async function getIncidentCompletion(
  incidentId: string
): Promise<IncidentCompletion | null> {
  const completed = await getCompletedIncidents();
  return completed.find((c) => c.incidentId === incidentId) ?? null;
}

export async function isIncidentCompleted(incidentId: string): Promise<boolean> {
  const completion = await getIncidentCompletion(incidentId);
  return completion !== null;
}
