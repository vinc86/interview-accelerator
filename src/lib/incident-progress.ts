"use server";

import { createClient } from "@/lib/supabase/server";

const DEV_MODE = process.env.NODE_ENV === "development";

/**
 * A single flagged line during the Silent Hunter investigation phase.
 */
export interface FlaggedLine {
  file: string;
  lineNumber: number;
}

/**
 * Incident completion record — Silent Hunter & Detective system.
 * Tracks diagnostic accuracy, time, and the lines the user flagged during investigation.
 * No arcade-style scores or stars.
 */
export interface IncidentCompletion {
  incidentId: string;
  completedAt: string;
  durationSeconds: number;       // Total seconds from Hunt start to Fix submission
  firstTryDiagnose: boolean;     // True if correct root cause on attempt #1
  firstTryFix: boolean;          // True if correct patch on attempt #1
  flaggedLines: FlaggedLine[];   // The exact lines flagged by the user during investigation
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

/**
 * Determines if `newRun` is objectively better than `existingRun`.
 * Priority: accuracy first (both correct > one correct > none correct), then speed.
 */
function isRunBetter(newRun: IncidentCompletion, existingRun: IncidentCompletion): boolean {
  const newAccuracyScore = (newRun.firstTryDiagnose ? 1 : 0) + (newRun.firstTryFix ? 1 : 0);
  const existingAccuracyScore = (existingRun.firstTryDiagnose ? 1 : 0) + (existingRun.firstTryFix ? 1 : 0);

  // Higher accuracy wins
  if (newAccuracyScore > existingAccuracyScore) return true;
  if (newAccuracyScore < existingAccuracyScore) return false;

  // Same accuracy: faster time wins
  return newRun.durationSeconds < existingRun.durationSeconds;
}

export async function saveIncidentCompletion(
  completion: IncidentCompletion
): Promise<void> {
  const current = await getCompletedIncidents();

  // Check if already completed — only overwrite if objectively better
  const existingIndex = current.findIndex((c) => c.incidentId === completion.incidentId);

  let updated: IncidentCompletion[];
  if (existingIndex >= 0) {
    if (isRunBetter(completion, current[existingIndex])) {
      updated = [...current];
      updated[existingIndex] = completion;
    } else {
      return; // Existing run is better or equal, no update needed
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
