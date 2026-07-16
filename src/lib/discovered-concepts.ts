"use client";

const STORAGE_KEY = "discovered_concepts";

export function getDiscoveredConcepts(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function discoverConcepts(conceptIds: string[]): string[] {
  const current = getDiscoveredConcepts();
  const newlyDiscovered = conceptIds.filter((id) => !current.includes(id));

  if (newlyDiscovered.length > 0) {
    const updated = [...current, ...newlyDiscovered];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  return newlyDiscovered;
}

export function isConceptDiscovered(conceptId: string): boolean {
  return getDiscoveredConcepts().includes(conceptId);
}

export function resetDiscoveredConcepts(): void {
  localStorage.removeItem(STORAGE_KEY);
}
