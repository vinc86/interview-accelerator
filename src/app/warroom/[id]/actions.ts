"use server";

import { getIncident, getIncidentPhaseData } from "@/lib/content";
import { getDevEntitlements } from "@/lib/dev-auth";
import type { WarRoomIncident } from "@/types/content";

export async function getSolutionData(slug: string) {
  const devEntitlements = getDevEntitlements();
  const hasAccess = devEntitlements?.hasAccelerator ?? false;

  const data = await getIncidentPhaseData(slug, "solution", hasAccess);
  if (!data) return null;

  return {
    solution: (data as Partial<WarRoomIncident>).solution,
    postMortem: (data as Partial<WarRoomIncident>).postMortem,
  };
}
