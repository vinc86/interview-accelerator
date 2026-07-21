import { readFile, readdir } from "fs/promises";
import { join } from "path";
import type {
  InterviewScenario,
  CalibrationItem,
  CalibrationLadder,
  ContentIndex,
  ContentFamily,
  WarRoomIncident,
  WarRoomIncidentPreview,
  Pattern,
} from "@/types/content";

const CONTENT_DIR = join(process.cwd(), "content");

export class ContentLoadError extends Error {
  constructor(
    message: string,
    public readonly code: "NOT_FOUND" | "PARSE_ERROR" | "VALIDATION_ERROR"
  ) {
    super(message);
    this.name = "ContentLoadError";
  }
}

async function loadJsonFile<T>(path: string): Promise<T> {
  try {
    const raw = await readFile(path, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      throw new ContentLoadError(`Content not found: ${path}`, "NOT_FOUND");
    }
    throw new ContentLoadError(
      `Failed to parse content: ${path}`,
      "PARSE_ERROR"
    );
  }
}

export async function getScenario(
  id: string,
  hasAccess: boolean
): Promise<InterviewScenario> {
  const scenario = await loadJsonFile<InterviewScenario>(
    join(CONTENT_DIR, "scenarios", `${id}.json`)
  );

  if (!scenario.free && !hasAccess) {
    return {
      ...scenario,
      exercises: [],
      modelAnswer: undefined,
      postMortem: undefined,
      briefing: scenario.briefing.slice(0, 200) + "...",
    };
  }

  return scenario;
}

export async function getCalibrationItem(
  rung: number
): Promise<CalibrationItem> {
  const items = await listCalibrationItems();
  const item = items.find((i) => i.rung === rung);
  if (!item) {
    throw new ContentLoadError(
      `Calibration rung ${rung} not found`,
      "NOT_FOUND"
    );
  }
  return loadJsonFile<CalibrationItem>(
    join(CONTENT_DIR, "calibration", `${item.id}.json`)
  );
}

export async function listScenarios(
  hasAccess: boolean
): Promise<ContentIndex["scenarios"]> {
  const index = await loadContentIndex();

  return index.scenarios.map((s) => ({
    ...s,
    free: s.free || hasAccess,
  }));
}

export async function listCalibrationItems(): Promise<
  ContentIndex["calibration"]
> {
  const index = await loadContentIndex();
  return index.calibration;
}

export async function getCalibrationLadder(): Promise<CalibrationLadder> {
  return loadJsonFile<CalibrationLadder>(
    join(CONTENT_DIR, "calibration", "ladder.json")
  );
}

export async function listScenariosByFamily(
  family: ContentFamily,
  hasAccess: boolean
): Promise<ContentIndex["scenarios"]> {
  const scenarios = await listScenarios(hasAccess);
  return scenarios.filter((s) => s.family === family);
}

// ============================================================================
// War Room Incidents
// ============================================================================

/**
 * Strips sensitive answer data from incident before sending to client.
 * Removes:
 * - correctIndex from rootCause
 * - correct from fixChoice options
 * - answer and acceptedForms from evidenceQuestions
 * - solution and postMortem entirely
 * These are validated server-side via actions.ts.
 */
function stripAnswerData(incident: WarRoomIncident): WarRoomIncident {
  return {
    ...incident,
    rootCause: {
      ...incident.rootCause,
      correctIndex: -1, // Placeholder — validation happens server-side
    },
    fixChoice: {
      ...incident.fixChoice,
      options: incident.fixChoice.options.map((opt) => ({
        ...opt,
        correct: false, // Strip — validation happens server-side
      })),
    },
    // Strip answer data from evidence questions
    evidenceQuestions: incident.evidenceQuestions?.map((eq) => ({
      id: eq.id,
      question: eq.question,
      answer: "", // Strip — validation happens server-side
      explanation: "", // Strip — revealed after correct answer
    })) || [],
    // Also strip solution and postMortem from initial load
    solution: undefined as unknown as WarRoomIncident["solution"],
    postMortem: undefined as unknown as WarRoomIncident["postMortem"],
  };
}

export async function getIncident(
  slug: string,
  hasAccess: boolean
): Promise<WarRoomIncident | WarRoomIncidentPreview> {
  const incident = await loadJsonFile<WarRoomIncident>(
    join(CONTENT_DIR, "warroom", `${slug}.json`)
  );

  // If user doesn't have access and incident is not free, return preview only
  if (!incident.free && !hasAccess) {
    return {
      id: incident.id,
      slug: incident.slug,
      title: incident.title,
      summary: incident.summary,
      level: incident.level,
      durationMin: incident.durationMin,
      tech: incident.tech,
      free: incident.free,
      patternId: incident.patternId,
    } satisfies WarRoomIncidentPreview;
  }

  // Strip answer data before sending to client
  return stripAnswerData(incident);
}

/**
 * Internal: loads full incident with answer data for server-side validation only.
 * NEVER expose this to the client.
 */
export async function getIncidentForValidation(
  slug: string,
  hasAccess: boolean
): Promise<WarRoomIncident | null> {
  try {
    const incident = await loadJsonFile<WarRoomIncident>(
      join(CONTENT_DIR, "warroom", `${slug}.json`)
    );

    if (!incident.free && !hasAccess) {
      return null;
    }

    return incident;
  } catch {
    return null;
  }
}

export async function getIncidentPhaseData(
  slug: string,
  phase: "hunt" | "diagnose" | "fix" | "solution",
  hasAccess: boolean
): Promise<Partial<WarRoomIncident> | null> {
  if (!hasAccess) return null;

  const incident = await loadJsonFile<WarRoomIncident>(
    join(CONTENT_DIR, "warroom", `${slug}.json`)
  );

  if (!incident.free && !hasAccess) return null;

  // Return only the data needed for the requested phase
  // This prevents solution/postMortem from being in the initial payload
  switch (phase) {
    case "hunt":
      return {
        files: incident.files,
        gitHistory: incident.gitHistory,
        findTheBug: incident.findTheBug,
      };
    case "diagnose":
      return {
        rootCause: incident.rootCause,
      };
    case "fix":
      return {
        fixChoice: incident.fixChoice,
      };
    case "solution":
      return {
        solution: incident.solution,
        postMortem: incident.postMortem,
      };
    default:
      return null;
  }
}

export async function listIncidents(
  hasAccess: boolean
): Promise<WarRoomIncidentPreview[]> {
  const index = await loadContentIndex();

  return (index.warroom || []).map((i) => ({
    ...i,
    free: i.free || hasAccess,
  }));
}

async function loadContentIndex(): Promise<ContentIndex> {
  try {
    return await loadJsonFile<ContentIndex>(
      join(CONTENT_DIR, "index.json")
    );
  } catch {
    return {
      scenarios: [],
      calibration: [],
      warroom: [],
      lastUpdated: new Date().toISOString(),
    };
  }
}

export async function rebuildContentIndex(): Promise<ContentIndex> {
  const scenarios: ContentIndex["scenarios"] = [];
  const calibration: ContentIndex["calibration"] = [];
  const warroom: ContentIndex["warroom"] = [];

  try {
    const scenarioFiles = await readdir(join(CONTENT_DIR, "scenarios"));
    for (const file of scenarioFiles) {
      if (!file.endsWith(".json")) continue;
      const scenario = await loadJsonFile<InterviewScenario>(
        join(CONTENT_DIR, "scenarios", file)
      );
      scenarios.push({
        id: scenario.id,
        title: scenario.title,
        family: scenario.family,
        difficulty: scenario.difficulty,
        free: scenario.free ?? false,
      });
    }
  } catch {
    // No scenarios directory yet
  }

  try {
    const calibrationFiles = await readdir(join(CONTENT_DIR, "calibration"));
    for (const file of calibrationFiles) {
      if (!file.endsWith(".json")) continue;
      const item = await loadJsonFile<CalibrationItem>(
        join(CONTENT_DIR, "calibration", file)
      );
      calibration.push({
        id: item.id,
        rung: item.rung,
        title: item.title,
      });
    }
  } catch {
    // No calibration directory yet
  }

  try {
    const warroomFiles = await readdir(join(CONTENT_DIR, "warroom"));
    for (const file of warroomFiles) {
      if (!file.endsWith(".json")) continue;
      const incident = await loadJsonFile<WarRoomIncident>(
        join(CONTENT_DIR, "warroom", file)
      );
      warroom.push({
        id: incident.id,
        slug: incident.slug,
        title: incident.title,
        summary: incident.summary,
        level: incident.level,
        durationMin: incident.durationMin,
        tech: incident.tech,
        free: incident.free,
        patternId: incident.patternId,
      });
    }
  } catch {
    // No warroom directory yet
  }

  calibration.sort((a, b) => a.rung - b.rung);

  return {
    scenarios,
    calibration,
    warroom,
    lastUpdated: new Date().toISOString(),
  };
}

// ============================================================================
// Patterns — derived from completed incidents
// ============================================================================

/**
 * Extracts the pattern name from postMortem.pattern text.
 * Looks for bold text (**name**) first, then falls back to first sentence.
 * Capitalizes each word for display (e.g. "stale response overwrite" → "Stale Response Overwrite").
 */
function extractPatternName(patternText: string): string {
  const boldMatch = patternText.match(/\*\*([^*]+)\*\*/);
  let name: string;
  if (boldMatch) {
    name = boldMatch[1].trim();
  } else {
    const firstSentence = patternText.split(/[.!?]/)[0];
    name = firstSentence.replace(/^This is (a|an) /, "").trim();
  }
  return name
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Lists patterns derived from completed incidents.
 * Returns only patterns for incidents the user has completed.
 */
export async function listPatterns(
  completedIncidentIds: string[]
): Promise<Pattern[]> {
  if (completedIncidentIds.length === 0) return [];

  const patterns: Pattern[] = [];
  const seenPatternIds = new Set<string>();

  try {
    const warroomFiles = await readdir(join(CONTENT_DIR, "warroom"));
    for (const file of warroomFiles) {
      if (!file.endsWith(".json")) continue;

      const incident = await loadJsonFile<WarRoomIncident>(
        join(CONTENT_DIR, "warroom", file)
      );

      if (!completedIncidentIds.includes(incident.id)) continue;
      if (seenPatternIds.has(incident.patternId)) continue;

      seenPatternIds.add(incident.patternId);

      patterns.push({
        id: incident.patternId,
        name: extractPatternName(incident.postMortem.pattern),
        description: incident.postMortem.pattern,
        tech: incident.tech,
        level: incident.level,
        sourceIncident: {
          id: incident.id,
          slug: incident.slug,
          title: incident.title,
        },
      });
    }
  } catch {
    // No warroom directory yet
  }

  return patterns;
}

/**
 * Returns the count of patterns that would unlock from remaining incidents.
 */
export async function countLockedPatterns(
  completedIncidentIds: string[]
): Promise<number> {
  const completedPatternIds = new Set<string>();
  const allPatternIds = new Set<string>();

  try {
    const warroomFiles = await readdir(join(CONTENT_DIR, "warroom"));
    for (const file of warroomFiles) {
      if (!file.endsWith(".json")) continue;

      const incident = await loadJsonFile<WarRoomIncident>(
        join(CONTENT_DIR, "warroom", file)
      );

      allPatternIds.add(incident.patternId);
      if (completedIncidentIds.includes(incident.id)) {
        completedPatternIds.add(incident.patternId);
      }
    }
  } catch {
    // No warroom directory yet
  }

  return allPatternIds.size - completedPatternIds.size;
}
