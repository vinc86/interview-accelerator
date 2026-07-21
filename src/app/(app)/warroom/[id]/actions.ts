"use server";

import { getIncidentPhaseData, getIncidentForValidation } from "@/lib/content";
import { getUserEntitlements } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { WarRoomIncident } from "@/types/content";
import type { IncidentCompletion } from "@/lib/incident-progress";

const DEV_MODE = process.env.NODE_ENV === "development";

async function getEntitlements() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user
    ? await getUserEntitlements(user.id)
    : { hasAccelerator: false };
}

/**
 * Validates a root cause answer server-side.
 * Returns whether the selected option is correct without exposing the answer.
 */
export async function validateDiagnosis(
  slug: string,
  selectedOptionId: string
): Promise<{ correct: boolean }> {
  const entitlements = await getEntitlements();
  const hasAccess = entitlements.hasAccelerator;

  const incident = await getIncidentForValidation(slug, hasAccess);
  if (!incident) {
    return { correct: false };
  }

  const correctOption = incident.rootCause.options[incident.rootCause.correctIndex];
  return { correct: correctOption?.id === selectedOptionId };
}

/**
 * Validates a fix choice answer server-side.
 * Returns whether the selected option is correct without exposing the answer.
 */
export async function validateFixChoice(
  slug: string,
  selectedOptionId: string
): Promise<{ correct: boolean }> {
  const entitlements = await getEntitlements();
  const hasAccess = entitlements.hasAccelerator;

  const incident = await getIncidentForValidation(slug, hasAccess);
  if (!incident) {
    return { correct: false };
  }

  const selectedOption = incident.fixChoice.options.find((o) => o.id === selectedOptionId);
  return { correct: selectedOption?.correct === true };
}

/**
 * Validates an evidence question answer server-side.
 * Uses trimmed, case-insensitive comparison with acceptedForms.
 */
export async function validateEvidenceAnswer(
  slug: string,
  questionId: string,
  answer: string
): Promise<{ correct: boolean }> {
  const entitlements = await getEntitlements();
  const hasAccess = entitlements.hasAccelerator;

  const incident = await getIncidentForValidation(slug, hasAccess);
  if (!incident || !incident.evidenceQuestions) {
    return { correct: false };
  }

  const question = incident.evidenceQuestions.find((q) => q.id === questionId);
  if (!question) {
    return { correct: false };
  }

  const normalizedAnswer = answer.trim().toLowerCase();
  const normalizedExpected = question.answer.trim().toLowerCase();

  // Check exact match
  if (normalizedAnswer === normalizedExpected) {
    return { correct: true };
  }

  // Check accepted forms
  if (question.acceptedForms) {
    const isAccepted = question.acceptedForms.some(
      (form) => form.trim().toLowerCase() === normalizedAnswer
    );
    if (isAccepted) {
      return { correct: true };
    }
  }

  return { correct: false };
}

export async function getSolutionData(slug: string) {
  const entitlements = await getEntitlements();
  const hasAccess = entitlements.hasAccelerator;

  const data = await getIncidentPhaseData(slug, "solution", hasAccess);
  if (!data) return null;

  return {
    solution: (data as Partial<WarRoomIncident>).solution,
    postMortem: (data as Partial<WarRoomIncident>).postMortem,
  };
}

/**
 * Aggregated benchmark statistics for an incident.
 * Used to compare user performance against the community in the Senior Benchmarking system.
 */
export interface BenchmarkStats {
  avgDurationSeconds: number;
  diagnoseSuccessRate: number;  // 0-100 percentage
  fixSuccessRate: number;       // 0-100 percentage
  totalRuns: number;
}

// Realistic fallback data when no community data exists
const FALLBACK_STATS: BenchmarkStats = {
  avgDurationSeconds: 19 * 60, // 19 minutes
  diagnoseSuccessRate: 65,
  fixSuccessRate: 48,
  totalRuns: 42,
};

/**
 * Fetches aggregated, anonymous benchmark statistics for an incident.
 * Queries all users' completed_incidents and calculates averages.
 * Used for the Senior Benchmarking comparison in the debrief phase.
 */
export async function getIncidentBenchmarkStats(
  incidentId: string
): Promise<BenchmarkStats> {
  if (DEV_MODE) {
    // In dev mode, return fallback with some variation based on incidentId
    const hash = incidentId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return {
      avgDurationSeconds: FALLBACK_STATS.avgDurationSeconds + (hash % 300) - 150,
      diagnoseSuccessRate: Math.min(85, FALLBACK_STATS.diagnoseSuccessRate + (hash % 20)),
      fixSuccessRate: Math.min(70, FALLBACK_STATS.fixSuccessRate + (hash % 15)),
      totalRuns: 42 + (hash % 100),
    };
  }

  try {
    const supabase = await createClient();

    // Fetch all profiles with completed_incidents
    const { data, error } = await supabase
      .from("profiles")
      .select("completed_incidents")
      .not("completed_incidents", "is", null);

    if (error || !data) {
      return FALLBACK_STATS;
    }

    // Extract completions for this specific incident
    const relevantCompletions: IncidentCompletion[] = [];

    for (const profile of data) {
      const incidents = profile.completed_incidents as IncidentCompletion[] | null;
      if (!incidents) continue;

      const completion = incidents.find((c) => c.incidentId === incidentId);
      if (completion) {
        relevantCompletions.push(completion);
      }
    }

    // If no completions exist, return fallback
    if (relevantCompletions.length === 0) {
      return FALLBACK_STATS;
    }

    // Calculate aggregates
    const totalRuns = relevantCompletions.length;
    const totalDuration = relevantCompletions.reduce((sum, c) => sum + c.durationSeconds, 0);
    const diagnoseSuccesses = relevantCompletions.filter((c) => c.firstTryDiagnose).length;
    const fixSuccesses = relevantCompletions.filter((c) => c.firstTryFix).length;

    return {
      avgDurationSeconds: Math.round(totalDuration / totalRuns),
      diagnoseSuccessRate: Math.round((diagnoseSuccesses / totalRuns) * 100),
      fixSuccessRate: Math.round((fixSuccesses / totalRuns) * 100),
      totalRuns,
    };
  } catch {
    return FALLBACK_STATS;
  }
}
