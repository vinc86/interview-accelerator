#!/usr/bin/env npx tsx
/**
 * Content Validator — deterministic gate for all generated/authored content
 * Run: npx tsx scripts/validate-content.ts [path]
 * If path is omitted, validates all content in content/
 */

import { readFile, readdir, stat } from "fs/promises";
import { join, basename } from "path";

const CONTENT_DIR = join(process.cwd(), "content");

type ValidationResult = {
  file: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
};

const VALID_TYPES = ["interview-scenario", "calibration-item", "calibration-ladder", "lesson", "quiz", "warroom-incident"];
const VALID_FAMILIES = ["diagnosis", "judgment", "articulation"];
const VALID_DIFFICULTIES = ["junior", "mid", "senior", "staff"];
const VALID_CONTENT_LEVELS = ["mid", "senior", "staff"];
const VALID_SEVERITIES = ["low", "medium", "high", "critical"];
const VALID_EXERCISE_TYPES = [
  "ORDER",
  "PREDICT",
  "IDENTIFY",
  "CLASSIFY",
  "FIX",
  "SCENARIO",
  "VERBAL",
];

const VALID_TECH_TAGS = [
  "html",
  "css",
  "javascript",
  "typescript",
  "react",
  "nextjs",
  "state-management",
  "data-fetching",
  "performance",
  "memory",
  "rendering",
  "accessibility",
  "browser-apis",
  "network",
  "caching",
  "ssr-hydration",
  "forms",
  "animation",
  "security",
  "testing",
  "build-tooling",
  "git",
  "ci-cd",
  "workflows",
  "architecture",
  "design-systems",
  "observability",
  "error-handling",
  "i18n",
];

// Mechanism tags that telegraph the fix — blocklist applies to tech array too
const MECHANISM_TAG_BLOCKLIST = [
  "useEffect",
  "cleanup",
  "closure",
  "unsubscribe",
  "memo",
  "useMemo",
  "useCallback",
  "AbortController",
  "removeEventListener",
  "race-condition",
  "memory-leak",
  "stale-closure",
  "teardown",
  "subscription",
  "event-listener",
  "debounce",
  "throttle",
];

function validateScenario(data: unknown, errors: string[], warnings: string[]) {
  const scenario = data as Record<string, unknown>;

  if (!scenario.id || typeof scenario.id !== "string") {
    errors.push("Missing or invalid 'id'");
  }

  if (!scenario.type || scenario.type !== "interview-scenario") {
    errors.push("Type must be 'interview-scenario'");
  }

  if (!scenario.title || typeof scenario.title !== "string") {
    errors.push("Missing or invalid 'title'");
  }

  if (!scenario.family || !VALID_FAMILIES.includes(scenario.family as string)) {
    errors.push(`Invalid 'family': must be one of ${VALID_FAMILIES.join(", ")}`);
  }

  if (
    !scenario.difficulty ||
    !VALID_DIFFICULTIES.includes(scenario.difficulty as string)
  ) {
    errors.push(
      `Invalid 'difficulty': must be one of ${VALID_DIFFICULTIES.join(", ")}`
    );
  }

  if (!scenario.briefing || typeof scenario.briefing !== "string") {
    errors.push("Missing or invalid 'briefing'");
  } else if ((scenario.briefing as string).length < 100) {
    warnings.push("Briefing seems too short (< 100 chars)");
  }

  if (!Array.isArray(scenario.exercises)) {
    errors.push("Missing or invalid 'exercises' array");
  } else {
    (scenario.exercises as unknown[]).forEach((ex, i) => {
      validateExercise(ex, i, errors, warnings);
    });
  }

  if (!scenario.estimatedMinutes || typeof scenario.estimatedMinutes !== "number") {
    warnings.push("Missing 'estimatedMinutes'");
  }

  if (scenario.family === "articulation" && !scenario.rubric) {
    warnings.push("Articulation scenarios should have a rubric for verbal answers");
  }

  if (scenario.family === "diagnosis" && !scenario.postMortem) {
    warnings.push("Diagnosis scenarios should have a postMortem");
  }
}

function validateWarRoomIncident(
  data: unknown,
  errors: string[],
  warnings: string[]
) {
  const incident = data as Record<string, unknown>;

  // Basic fields
  if (!incident.id || typeof incident.id !== "string") {
    errors.push("Missing or invalid 'id'");
  }
  if (!incident.slug || typeof incident.slug !== "string") {
    errors.push("Missing or invalid 'slug'");
  }
  if (!incident.title || typeof incident.title !== "string") {
    errors.push("Missing or invalid 'title'");
  }
  if (!incident.summary || typeof incident.summary !== "string") {
    errors.push("Missing or invalid 'summary'");
  }
  if (!incident.level || !VALID_CONTENT_LEVELS.includes(incident.level as string)) {
    errors.push(`Invalid 'level': must be one of ${VALID_CONTENT_LEVELS.join(", ")}`);
  }
  if (typeof incident.durationMin !== "number" || incident.durationMin < 5) {
    errors.push("'durationMin' must be a number >= 5");
  }
  if (typeof incident.free !== "boolean") {
    errors.push("'free' must be a boolean");
  }

  // patternId — required for pattern deck derivation
  if (!incident.patternId || typeof incident.patternId !== "string") {
    errors.push("Missing 'patternId' — required for pattern card derivation (e.g. 'subscription-without-teardown')");
  } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(incident.patternId as string)) {
    errors.push("'patternId' must be a kebab-case slug (e.g. 'subscription-without-teardown')");
  }

  // Tech tags — validate enum, count, and blocklist
  if (!Array.isArray(incident.tech)) {
    errors.push("Missing or invalid 'tech' array");
  } else {
    const techTags = incident.tech as string[];
    if (techTags.length < 1 || techTags.length > 4) {
      errors.push(`'tech' must have 1-4 elements (found ${techTags.length})`);
    }
    const invalidTags = techTags.filter((t) => !VALID_TECH_TAGS.includes(t));
    if (invalidTags.length > 0) {
      errors.push(
        `Invalid tech tags: ${invalidTags.join(", ")}. Must be from enum: ${VALID_TECH_TAGS.join(", ")}`
      );
    }
    const blockedTags = techTags.filter((t) =>
      MECHANISM_TAG_BLOCKLIST.some((b) => t.toLowerCase() === b.toLowerCase())
    );
    if (blockedTags.length > 0) {
      errors.push(
        `Tech tags contain mechanism hints (blocklisted): ${blockedTags.join(", ")}. Tags must describe domain, not fix.`
      );
    }
  }

  // Briefing
  const briefing = incident.briefing as Record<string, unknown> | undefined;
  if (!briefing || typeof briefing !== "object") {
    errors.push("Missing or invalid 'briefing'");
  } else {
    if (!VALID_SEVERITIES.includes(briefing.severity as string)) {
      errors.push(`Invalid briefing.severity: must be one of ${VALID_SEVERITIES.join(", ")}`);
    }
    if (!briefing.reportedBy || typeof briefing.reportedBy !== "string") {
      errors.push("Missing briefing.reportedBy");
    }
    if (!briefing.summary || typeof briefing.summary !== "string") {
      errors.push("Missing briefing.summary");
    }
    if (!Array.isArray(briefing.customerReports) || briefing.customerReports.length === 0) {
      errors.push("briefing.customerReports must be a non-empty array");
    }
    if (!Array.isArray(briefing.whatWeKnow) || briefing.whatWeKnow.length === 0) {
      errors.push("briefing.whatWeKnow must be a non-empty array");
    }
    if (!Array.isArray(briefing.mission) || briefing.mission.length === 0) {
      errors.push("briefing.mission must be a non-empty array");
    }
  }

  // Hypothesis (FIX 7)
  const hypothesis = incident.hypothesis as Record<string, unknown> | undefined;
  if (!hypothesis || typeof hypothesis !== "object") {
    errors.push("Missing 'hypothesis'");
  } else {
    if (!hypothesis.question || typeof hypothesis.question !== "string") {
      errors.push("Missing hypothesis.question");
    }
    const hypOptions = hypothesis.options as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(hypOptions) || hypOptions.length < 3) {
      errors.push("hypothesis.options must have at least 3 options");
    } else {
      hypOptions.forEach((opt, i) => {
        if (!opt.id || typeof opt.id !== "string") {
          errors.push(`hypothesis.options[${i}]: missing id`);
        }
        if (!opt.text || typeof opt.text !== "string") {
          errors.push(`hypothesis.options[${i}]: missing text`);
        }
        if (!opt.hypothesisDebrief || typeof opt.hypothesisDebrief !== "string") {
          errors.push(`hypothesis.options[${i}]: missing hypothesisDebrief`);
        }
      });
    }
  }

  // Files
  const files = incident.files as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(files) || files.length === 0) {
    errors.push("'files' must be a non-empty array");
  }

  // Find the Bug — validate zones exist in file content
  const findTheBug = incident.findTheBug as Record<string, unknown> | undefined;
  if (!findTheBug || typeof findTheBug !== "object") {
    errors.push("Missing 'findTheBug'");
  } else {
    const zones = findTheBug.zones as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(zones) || zones.length === 0) {
      errors.push("findTheBug.zones must be a non-empty array");
    } else if (Array.isArray(files)) {
      const validProblemTypes = ["wrong-code", "missing-code"];
      zones.forEach((zone, i) => {
        if (!zone.id || typeof zone.id !== "string") {
          errors.push(`findTheBug.zones[${i}]: missing id`);
        }
        const filePath = zone.file as string;
        const startLine = zone.startLine as number;
        const endLine = zone.endLine as number;
        const problemType = zone.problemType as string;

        if (!filePath || typeof filePath !== "string") {
          errors.push(`findTheBug.zones[${i}]: missing file`);
        }
        if (typeof startLine !== "number" || startLine < 1) {
          errors.push(`findTheBug.zones[${i}]: invalid startLine`);
        }
        if (typeof endLine !== "number" || endLine < startLine) {
          errors.push(`findTheBug.zones[${i}]: invalid endLine (must be >= startLine)`);
        }
        if (!validProblemTypes.includes(problemType)) {
          errors.push(`findTheBug.zones[${i}]: problemType must be "wrong-code" or "missing-code"`);
        }

        const matchingFile = files.find((f) => f.path === filePath);
        if (matchingFile) {
          const content = matchingFile.content as string;
          const lineCount = content.split("\n").length;
          if (startLine > lineCount || endLine > lineCount) {
            errors.push(
              `findTheBug.zones[${i}]: lines ${startLine}-${endLine} out of range (file has ${lineCount} lines)`
            );
          }
        } else if (filePath) {
          errors.push(`findTheBug.zones[${i}]: file "${filePath}" not found in files`);
        }
      });
    }

    const scoring = findTheBug.scoring as Record<string, unknown> | undefined;
    if (!scoring || typeof scoring !== "object") {
      errors.push("Missing findTheBug.scoring");
    } else {
      if (typeof scoring.pointsPerZone !== "number") {
        errors.push("findTheBug.scoring.pointsPerZone must be a number");
      }
      if (typeof scoring.pointsForType !== "number") {
        errors.push("findTheBug.scoring.pointsForType must be a number");
      }
      if (typeof scoring.bonusAllFound !== "number") {
        errors.push("findTheBug.scoring.bonusAllFound must be a number");
      }
    }
  }

  // Investigation Zones — generalized localization
  const VALID_LOCATE_MODES = ["code", "dom", "style", "network", "timeline", "commit", "dependency"];
  const VALID_ZONE_KINDS = ["wrong", "missing"];
  const investigationZones = incident.investigationZones as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(investigationZones) || investigationZones.length === 0) {
    errors.push("'investigationZones' must be a non-empty array");
  } else {
    let hasMissingZone = false;
    investigationZones.forEach((zone, i) => {
      if (!zone.id || typeof zone.id !== "string") {
        errors.push(`investigationZones[${i}]: missing id`);
      }
      const mode = zone.mode as string;
      const kind = zone.kind as string;
      if (!VALID_LOCATE_MODES.includes(mode)) {
        errors.push(`investigationZones[${i}]: invalid mode "${mode}". Must be one of: ${VALID_LOCATE_MODES.join(", ")}`);
      }
      if (!VALID_ZONE_KINDS.includes(kind)) {
        errors.push(`investigationZones[${i}]: invalid kind "${kind}". Must be "wrong" or "missing"`);
      }
      if (kind === "missing") {
        hasMissingZone = true;
      }

      // Validate target based on mode
      const target = zone.target as Record<string, unknown> | undefined;
      if (!target || typeof target !== "object") {
        errors.push(`investigationZones[${i}]: missing target`);
      } else {
        const targetMode = target.mode as string;
        if (targetMode !== mode) {
          errors.push(`investigationZones[${i}]: target.mode "${targetMode}" does not match zone.mode "${mode}"`);
        }

        switch (mode) {
          case "code": {
            const startLine = target.startLine as number;
            const endLine = target.endLine as number;
            if (typeof startLine !== "number" || startLine < 1) {
              errors.push(`investigationZones[${i}]: code target missing valid startLine`);
            }
            if (typeof endLine !== "number" || endLine < 1) {
              errors.push(`investigationZones[${i}]: code target missing valid endLine`);
            }
            // For "missing" kind, endLine must be startLine + 1 (the junction)
            if (kind === "missing" && typeof startLine === "number" && typeof endLine === "number") {
              if (endLine !== startLine + 1) {
                errors.push(`investigationZones[${i}]: for kind "missing", code target must have endLine === startLine + 1 (the junction before/after the gap)`);
              }
            }
            // Validate file is required for code mode
            if (!zone.file || typeof zone.file !== "string") {
              errors.push(`investigationZones[${i}]: 'file' is required for mode "code"`);
            } else if (Array.isArray(files)) {
              const matchingFile = files.find((f) => f.path === zone.file);
              if (matchingFile) {
                const content = matchingFile.content as string;
                const lineCount = content.split("\n").length;
                if (startLine > lineCount || endLine > lineCount) {
                  errors.push(`investigationZones[${i}]: lines ${startLine}-${endLine} out of range (file has ${lineCount} lines)`);
                }
              } else {
                errors.push(`investigationZones[${i}]: file "${zone.file}" not found in files`);
              }
            }
            break;
          }
          case "dom":
            if (!target.selector || typeof target.selector !== "string") {
              errors.push(`investigationZones[${i}]: dom target missing selector`);
            }
            break;
          case "style":
            if (!target.selector || typeof target.selector !== "string") {
              errors.push(`investigationZones[${i}]: style target missing selector`);
            }
            if (!target.declaration || typeof target.declaration !== "string") {
              errors.push(`investigationZones[${i}]: style target missing declaration`);
            }
            break;
          case "network":
            if (!target.requestId || typeof target.requestId !== "string") {
              errors.push(`investigationZones[${i}]: network target missing requestId`);
            }
            break;
          case "timeline":
            if (!target.entryId || typeof target.entryId !== "string") {
              errors.push(`investigationZones[${i}]: timeline target missing entryId`);
            }
            break;
          case "commit":
            if (!target.hash || typeof target.hash !== "string") {
              errors.push(`investigationZones[${i}]: commit target missing hash`);
            }
            break;
          case "dependency":
            if (!target.from || typeof target.from !== "string") {
              errors.push(`investigationZones[${i}]: dependency target missing 'from'`);
            }
            if (!target.to || typeof target.to !== "string") {
              errors.push(`investigationZones[${i}]: dependency target missing 'to'`);
            }
            break;
        }
      }
    });

    // Require at least one "missing" zone OR zonesRationale
    if (!hasMissingZone) {
      const zonesRationale = incident.zonesRationale as string | undefined;
      if (!zonesRationale || typeof zonesRationale !== "string" || zonesRationale.trim().length < 20) {
        errors.push("No zone has kind 'missing'. Either add a missing-code zone or provide 'zonesRationale' (>= 20 chars) explaining why this incident is entirely wrong-code.");
      }
    }
  }

  // maxFlags — must equal zones.length + 1
  const maxFlags = incident.maxFlags as number | undefined;
  if (typeof maxFlags !== "number" || maxFlags < 1) {
    errors.push("'maxFlags' must be a positive number");
  } else if (Array.isArray(investigationZones)) {
    const expectedMaxFlags = investigationZones.length + 1;
    if (maxFlags !== expectedMaxFlags) {
      errors.push(`'maxFlags' must equal investigationZones.length + 1. Expected ${expectedMaxFlags}, got ${maxFlags}`);
    }
  }

  // Evidence Questions — 2-3 required, derived answers
  const evidenceQuestions = incident.evidenceQuestions as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(evidenceQuestions)) {
    errors.push("'evidenceQuestions' must be an array");
  } else {
    if (evidenceQuestions.length < 2 || evidenceQuestions.length > 3) {
      errors.push(`'evidenceQuestions' must have 2-3 elements (found ${evidenceQuestions.length})`);
    }
    evidenceQuestions.forEach((eq, i) => {
      if (!eq.id || typeof eq.id !== "string") {
        errors.push(`evidenceQuestions[${i}]: missing id`);
      }
      if (!eq.question || typeof eq.question !== "string") {
        errors.push(`evidenceQuestions[${i}]: missing question`);
      }
      if (!eq.answer || typeof eq.answer !== "string" || (eq.answer as string).trim().length === 0) {
        errors.push(`evidenceQuestions[${i}]: missing or empty answer`);
      }
      if (!eq.explanation || typeof eq.explanation !== "string") {
        errors.push(`evidenceQuestions[${i}]: missing explanation`);
      }
      // acceptedForms is optional, but if present must be array of strings
      if (eq.acceptedForms !== undefined) {
        if (!Array.isArray(eq.acceptedForms) || !eq.acceptedForms.every((f: unknown) => typeof f === "string")) {
          errors.push(`evidenceQuestions[${i}]: acceptedForms must be an array of strings`);
        }
      }
    });
  }

  // Causal Chain — OPTIONAL, but if present: 3-4 links, >= 2 distractors
  const causalChain = incident.causalChain as Record<string, unknown> | undefined;
  if (causalChain !== undefined) {
    if (typeof causalChain !== "object" || causalChain === null) {
      errors.push("'causalChain' must be an object if present");
    } else {
      const links = causalChain.links as string[] | undefined;
      const distractors = causalChain.distractors as string[] | undefined;
      if (!Array.isArray(links)) {
        errors.push("causalChain.links must be an array");
      } else if (links.length < 3 || links.length > 4) {
        errors.push(`causalChain.links must have 3-4 elements (found ${links.length})`);
      }
      if (!Array.isArray(distractors)) {
        errors.push("causalChain.distractors must be an array");
      } else if (distractors.length < 2) {
        errors.push(`causalChain.distractors must have at least 2 elements (found ${distractors.length})`);
      }
    }
  }

  // Root Cause
  const rootCause = incident.rootCause as Record<string, unknown> | undefined;
  if (!rootCause || typeof rootCause !== "object") {
    errors.push("Missing 'rootCause'");
  } else {
    if (!rootCause.question || typeof rootCause.question !== "string") {
      errors.push("Missing rootCause.question");
    }
    const options = rootCause.options as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(options) || options.length < 2) {
      errors.push("rootCause.options must have at least 2 options");
    }
    const correctIndex = rootCause.correctIndex as number;
    if (typeof correctIndex !== "number") {
      errors.push("Missing rootCause.correctIndex");
    } else if (Array.isArray(options) && (correctIndex < 0 || correctIndex >= options.length)) {
      errors.push(
        `rootCause.correctIndex ${correctIndex} out of range (${options.length} options)`
      );
    }
  }

  // Fix Choice
  const fixChoice = incident.fixChoice as Record<string, unknown> | undefined;
  if (!fixChoice || typeof fixChoice !== "object") {
    errors.push("Missing 'fixChoice'");
  } else {
    if (!fixChoice.question || typeof fixChoice.question !== "string") {
      errors.push("Missing fixChoice.question");
    }
    const options = fixChoice.options as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(options) || options.length < 2) {
      errors.push("fixChoice.options must have at least 2 options");
    } else {
      const correctCount = options.filter((o) => o.correct === true).length;
      if (correctCount !== 1) {
        errors.push(`fixChoice must have exactly 1 correct option (found ${correctCount})`);
      }

      // Validate diff format
      options.forEach((opt, i) => {
        const diff = opt.diff as string;
        if (!diff || typeof diff !== "string") {
          errors.push(`fixChoice.options[${i}]: missing diff`);
        } else {
          const lines = diff.split("\n");
          const hasDiffLines = lines.some(
            (l) => l.startsWith("+") || l.startsWith("-") || l.startsWith(" ")
          );
          if (!hasDiffLines) {
            warnings.push(
              `fixChoice.options[${i}]: diff doesn't appear to be valid diff format`
            );
          }
        }
      });
    }
  }

  // Solution
  const solution = incident.solution as Record<string, unknown> | undefined;
  if (!solution || typeof solution !== "object") {
    errors.push("Missing 'solution'");
  } else {
    if (!solution.rootCause || typeof solution.rootCause !== "string") {
      errors.push("Missing solution.rootCause");
    }
    if (!solution.explanation || typeof solution.explanation !== "string") {
      errors.push("Missing solution.explanation");
    }
    if (!solution.before || typeof solution.before !== "string") {
      errors.push("Missing solution.before");
    }
    if (!solution.after || typeof solution.after !== "string") {
      errors.push("Missing solution.after");
    }
  }

  // Post-Mortem — the three didactic sections are REQUIRED
  const postMortem = incident.postMortem as Record<string, unknown> | undefined;
  if (!postMortem || typeof postMortem !== "object") {
    errors.push("Missing 'postMortem'");
  } else {
    if (!postMortem.incidentSummary || typeof postMortem.incidentSummary !== "string") {
      errors.push("Missing postMortem.incidentSummary");
    }
    if (!Array.isArray(postMortem.timeline) || postMortem.timeline.length === 0) {
      errors.push("postMortem.timeline must be a non-empty array");
    }
    if (!postMortem.rootCause || typeof postMortem.rootCause !== "string") {
      errors.push("Missing postMortem.rootCause");
    }

    // Required didactic sections
    const pattern = postMortem.pattern as string;
    if (!pattern || typeof pattern !== "string" || pattern.length < 50) {
      errors.push("postMortem.pattern is required and must be substantial (>= 50 chars)");
    }

    const whatYouCouldHaveNoticed = postMortem.whatYouCouldHaveNoticed as string[];
    if (!Array.isArray(whatYouCouldHaveNoticed) || whatYouCouldHaveNoticed.length === 0) {
      errors.push("postMortem.whatYouCouldHaveNoticed is required and must be non-empty");
    }

    const whyPlausibleFixesFail = postMortem.whyPlausibleFixesFail as Array<Record<string, unknown>>;
    if (!Array.isArray(whyPlausibleFixesFail) || whyPlausibleFixesFail.length === 0) {
      errors.push("postMortem.whyPlausibleFixesFail is required and must be non-empty");
    } else {
      whyPlausibleFixesFail.forEach((fix, i) => {
        if (!fix.option || typeof fix.option !== "string") {
          errors.push(`postMortem.whyPlausibleFixesFail[${i}]: missing option`);
        }
        if (!fix.reason || typeof fix.reason !== "string") {
          errors.push(`postMortem.whyPlausibleFixesFail[${i}]: missing reason`);
        }
      });

      // Check that all distractors are refuted (warning, not error — content may use different naming)
      const refutedOptions = whyPlausibleFixesFail.map((f) => (f.option as string).toLowerCase());

      // Count wrong MCQ options (all except correctIndex)
      const rootCauseData = incident.rootCause as Record<string, unknown>;
      const mcqOptions = rootCauseData?.options as Array<Record<string, unknown>> | undefined;
      const correctIdx = rootCauseData?.correctIndex as number;
      const wrongMcqCount = mcqOptions ? mcqOptions.length - 1 : 0;

      // Count wrong fix-choice options
      const fixChoiceData = incident.fixChoice as Record<string, unknown>;
      const fixOptions = fixChoiceData?.options as Array<Record<string, unknown>> | undefined;
      const wrongFixCount = fixOptions ? fixOptions.filter((o) => o.correct !== true).length : 0;

      const expectedRefutations = wrongMcqCount + wrongFixCount;
      if (whyPlausibleFixesFail.length < expectedRefutations) {
        warnings.push(
          `postMortem.whyPlausibleFixesFail has ${whyPlausibleFixesFail.length} entries but there are ${expectedRefutations} distractors (${wrongMcqCount} MCQ + ${wrongFixCount} fix-choice) — all should be refuted`
        );
      }
    }

    // Transfer Check (FIX 9)
    const transferCheck = postMortem.transferCheck as Record<string, unknown> | undefined;
    if (!transferCheck || typeof transferCheck !== "object") {
      errors.push("Missing postMortem.transferCheck");
    } else {
      if (!transferCheck.code || typeof transferCheck.code !== "string" || (transferCheck.code as string).trim().length === 0) {
        errors.push("postMortem.transferCheck.code must be a non-empty string");
      }
      if (!transferCheck.language || typeof transferCheck.language !== "string") {
        errors.push("Missing postMortem.transferCheck.language");
      }
      if (!transferCheck.question || typeof transferCheck.question !== "string") {
        errors.push("Missing postMortem.transferCheck.question");
      }
      const tcOptions = transferCheck.options as string[] | undefined;
      if (!Array.isArray(tcOptions) || tcOptions.length < 2) {
        errors.push("postMortem.transferCheck.options must have at least 2 options");
      }
      const tcCorrectIndex = transferCheck.correctIndex as number;
      if (typeof tcCorrectIndex !== "number") {
        errors.push("Missing postMortem.transferCheck.correctIndex");
      } else if (Array.isArray(tcOptions) && (tcCorrectIndex < 0 || tcCorrectIndex >= tcOptions.length)) {
        errors.push(`postMortem.transferCheck.correctIndex ${tcCorrectIndex} out of range (${tcOptions.length} options)`);
      }
      if (!transferCheck.explanation || typeof transferCheck.explanation !== "string") {
        errors.push("Missing postMortem.transferCheck.explanation");
      }
    }

    // Interview Questions (FIX 10)
    const interviewQuestions = postMortem.interviewQuestions as string[] | undefined;
    if (!Array.isArray(interviewQuestions) || interviewQuestions.length < 2) {
      errors.push("postMortem.interviewQuestions must have at least 2 questions");
    }

    // Telling the Story (FIX 10)
    const tellingTheStory = postMortem.tellingTheStory as string | undefined;
    if (!tellingTheStory || typeof tellingTheStory !== "string") {
      errors.push("Missing postMortem.tellingTheStory");
    } else if (tellingTheStory.length < 300) {
      errors.push("postMortem.tellingTheStory must be substantial (>= 300 chars for 60-90s of spoken content)");
    }
  }
}

function validateCalibration(
  data: unknown,
  errors: string[],
  warnings: string[]
) {
  const item = data as Record<string, unknown>;

  if (!item.id || typeof item.id !== "string") {
    errors.push("Missing or invalid 'id'");
  }

  if (!item.type || item.type !== "calibration-item") {
    errors.push("Type must be 'calibration-item'");
  }

  if (typeof item.rung !== "number" || item.rung < 1 || item.rung > 5) {
    errors.push("'rung' must be a number between 1 and 5");
  }

  if (!item.exercise) {
    errors.push("Missing 'exercise'");
  } else {
    validateExercise(item.exercise, 0, errors, warnings);
  }
}

function validateCalibrationLadder(
  data: unknown,
  errors: string[],
  warnings: string[]
) {
  const ladder = data as Record<string, unknown>;

  if (!ladder.id || typeof ladder.id !== "string") {
    errors.push("Missing or invalid 'id'");
  }

  if (!ladder.type || ladder.type !== "calibration-ladder") {
    errors.push("Type must be 'calibration-ladder'");
  }

  if (!ladder.title || typeof ladder.title !== "string") {
    errors.push("Missing or invalid 'title'");
  }

  if (typeof ladder.free !== "boolean") {
    errors.push("'free' must be a boolean");
  }

  const rungs = ladder.rungs as Array<Record<string, unknown>> | undefined;
  if (!Array.isArray(rungs) || rungs.length < 1) {
    errors.push("'rungs' must be a non-empty array");
  } else {
    rungs.forEach((rung, i) => {
      if (typeof rung.rung !== "number" || rung.rung < 1 || rung.rung > 5) {
        errors.push(`rungs[${i}]: 'rung' must be a number between 1 and 5`);
      }
      if (!rung.title || typeof rung.title !== "string") {
        errors.push(`rungs[${i}]: Missing or invalid 'title'`);
      }
      if (!rung.prompt || typeof rung.prompt !== "string") {
        errors.push(`rungs[${i}]: Missing or invalid 'prompt'`);
      }
      const options = rung.options as Array<Record<string, unknown>> | undefined;
      if (!Array.isArray(options) || options.length < 2) {
        errors.push(`rungs[${i}]: 'options' must have at least 2 options`);
      } else {
        const correctCount = options.filter((o) => o.isCorrect === true).length;
        if (correctCount !== 1) {
          errors.push(`rungs[${i}]: must have exactly 1 correct option`);
        }
      }
    });
  }
}

function validateExercise(
  ex: unknown,
  index: number,
  errors: string[],
  warnings: string[]
) {
  const exercise = ex as Record<string, unknown>;
  const prefix = `Exercise[${index}]`;

  if (!exercise.id || typeof exercise.id !== "string") {
    errors.push(`${prefix}: Missing or invalid 'id'`);
  }

  if (
    !exercise.type ||
    !VALID_EXERCISE_TYPES.includes(exercise.type as string)
  ) {
    errors.push(
      `${prefix}: Invalid 'type': must be one of ${VALID_EXERCISE_TYPES.join(", ")}`
    );
  }

  if (!exercise.prompt || typeof exercise.prompt !== "string") {
    errors.push(`${prefix}: Missing or invalid 'prompt'`);
  }

  if (exercise.type === "SCENARIO" || exercise.type === "FIX") {
    if (!Array.isArray(exercise.options) || exercise.options.length < 2) {
      errors.push(`${prefix}: SCENARIO/FIX exercises need at least 2 options`);
    }
  }

  if (exercise.type === "VERBAL" && !exercise.timeLimit) {
    warnings.push(`${prefix}: VERBAL exercises should have a timeLimit`);
  }
}

async function validateFile(filePath: string): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    const raw = await readFile(filePath, "utf-8");
    let data: unknown;

    try {
      data = JSON.parse(raw);
    } catch {
      return {
        file: filePath,
        valid: false,
        errors: ["Invalid JSON"],
        warnings: [],
      };
    }

    const content = data as Record<string, unknown>;
    const type = content.type as string;

    if (!type || !VALID_TYPES.includes(type)) {
      errors.push(`Invalid content type: ${type}`);
    } else if (type === "interview-scenario") {
      validateScenario(data, errors, warnings);
    } else if (type === "calibration-item") {
      validateCalibration(data, errors, warnings);
    } else if (type === "calibration-ladder") {
      validateCalibrationLadder(data, errors, warnings);
    } else if (type === "warroom-incident") {
      validateWarRoomIncident(data, errors, warnings);
    }

    return {
      file: filePath,
      valid: errors.length === 0,
      errors,
      warnings,
    };
  } catch (err) {
    return {
      file: filePath,
      valid: false,
      errors: [`Failed to read file: ${(err as Error).message}`],
      warnings: [],
    };
  }
}

async function validateDirectory(dirPath: string): Promise<ValidationResult[]> {
  const results: ValidationResult[] = [];

  try {
    const entries = await readdir(dirPath);
    for (const entry of entries) {
      const entryPath = join(dirPath, entry);
      const entryStat = await stat(entryPath);

      if (entryStat.isDirectory()) {
        results.push(...(await validateDirectory(entryPath)));
      } else if (entry.endsWith(".json") && entry !== "index.json") {
        results.push(await validateFile(entryPath));
      }
    }
  } catch {
    // Directory doesn't exist
  }

  return results;
}

async function main() {
  const targetPath = process.argv[2] || CONTENT_DIR;
  const targetStat = await stat(targetPath).catch(() => null);

  let results: ValidationResult[];

  if (!targetStat) {
    console.log("No content directory found. Nothing to validate.");
    process.exit(0);
  }

  if (targetStat.isDirectory()) {
    results = await validateDirectory(targetPath);
  } else {
    results = [await validateFile(targetPath)];
  }

  if (results.length === 0) {
    console.log("No content files found to validate.");
    process.exit(0);
  }

  let hasErrors = false;

  for (const result of results) {
    const relPath = result.file.replace(process.cwd() + "/", "");

    if (result.valid && result.warnings.length === 0) {
      console.log(`✓ ${relPath}`);
    } else if (result.valid) {
      console.log(`⚠ ${relPath}`);
      result.warnings.forEach((w) => console.log(`  warning: ${w}`));
    } else {
      console.log(`✗ ${relPath}`);
      result.errors.forEach((e) => console.log(`  error: ${e}`));
      result.warnings.forEach((w) => console.log(`  warning: ${w}`));
      hasErrors = true;
    }
  }

  console.log(
    `\nValidated ${results.length} file(s): ${results.filter((r) => r.valid).length} valid, ${results.filter((r) => !r.valid).length} invalid`
  );

  process.exit(hasErrors ? 1 : 0);
}

main();
