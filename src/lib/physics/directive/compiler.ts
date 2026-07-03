import type { GenerationMode, ProblemRequest } from "@/generation/types";
import type {
  PhysicsDifficulty,
  TeacherGenerationDirective,
  TeacherDirectivePreset,
} from "@/physics/types";

const MAX_CUSTOM_PROMPT = 500;

export function sanitizeTeacherDirective(
  raw?: TeacherGenerationDirective | null
): TeacherGenerationDirective | undefined {
  if (!raw) return undefined;

  const preset = raw.preset ?? null;
  const validPresets: TeacherDirectivePreset[] = [
    "easier",
    "harder",
    "narrative",
    "jee_advanced_fusion",
    "exam_mimic",
  ];
  const safePreset = preset && validPresets.includes(preset) ? preset : null;

  const customPrompt = raw.customPrompt?.trim().slice(0, MAX_CUSTOM_PROMPT) || null;
  const secondaryConcepts = (raw.secondaryConcepts ?? [])
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 5);

  const surfaceStyle =
    raw.surfaceStyle === "narrative" || raw.surfaceStyle === "multi_part"
      ? raw.surfaceStyle
      : raw.surfaceStyle === "compact"
        ? "compact"
        : null;

  const diagramPreference =
    raw.diagramPreference === "text_only" || raw.diagramPreference === "prefer_diagram"
      ? raw.diagramPreference
      : raw.diagramPreference === "auto"
        ? "auto"
        : null;

  const hasContent =
    safePreset ||
    customPrompt ||
    secondaryConcepts.length ||
    surfaceStyle ||
    (diagramPreference && diagramPreference !== "auto");

  if (!hasContent) return undefined;

  return {
    preset: safePreset,
    customPrompt,
    secondaryConcepts: secondaryConcepts.length ? secondaryConcepts : undefined,
    surfaceStyle,
    diagramPreference: diagramPreference ?? "auto",
  };
}

function presetMode(preset: TeacherDirectivePreset | null | undefined): GenerationMode | null {
  switch (preset) {
    case "easier":
    case "harder":
      return "DIFFICULTY_SHIFT";
    case "jee_advanced_fusion":
      return "NOVEL_COMPOSITION";
    case "exam_mimic":
    case "narrative":
      return "ISOMORPHIC_VARIANT";
    default:
      return null;
  }
}

function presetDifficulty(
  preset: TeacherDirectivePreset | null | undefined,
  base: PhysicsDifficulty
): PhysicsDifficulty {
  if (preset === "easier") return "easy";
  if (preset === "harder") return "hard";
  return base;
}

function surfaceStyleBlock(
  directive: TeacherGenerationDirective,
  preset: TeacherDirectivePreset | null | undefined
): string | null {
  const style = directive.surfaceStyle ?? (preset === "narrative" ? "narrative" : null);
  switch (style) {
    case "narrative":
      return [
        "SURFACE STYLE: Write the problem as a single long passage (80–150 words) describing a realistic scenario,",
        "then state the actual question in one or two sentences at the end.",
        "Do not use bullet lists in the problem body.",
      ].join(" ");
    case "multi_part":
      return [
        "SURFACE STYLE: Use a short context paragraph followed by parts (a), (b), (c) that build on each other.",
        "Each part must be solvable with the information given up to that point.",
      ].join(" ");
    case "compact":
      return "SURFACE STYLE: Keep the stem compact — direct physics setup without story padding.";
    default:
      return null;
  }
}

function diagramBlock(directive: TeacherGenerationDirective): string | null {
  switch (directive.diagramPreference) {
    case "text_only":
      return [
        "DIAGRAM: No image will be attached. If a figure is needed, describe it clearly in words",
        '(e.g. "In the setup described below: a block on a rough incline at angle θ...").',
        "Never write \"as shown in the figure\" without describing the figure.",
      ].join(" ");
    case "prefer_diagram":
      return [
        "DIAGRAM: Include optional field diagram_spec in JSON:",
        '{ "type": "fbd|circuit|geometry|graph|other", "description": "...", "labels": ["..."] }.',
        "Also describe the setup in words so the question is solvable without the image.",
      ].join(" ");
    default:
      return null;
  }
}

function presetBlock(preset: TeacherDirectivePreset | null | undefined): string | null {
  switch (preset) {
    case "easier":
      return "TEACHER PRESET (easier): Reduce algebraic load, give clearer intermediate targets, avoid trick framing.";
    case "harder":
      return "TEACHER PRESET (harder): Add a non-trivial intermediate step, tighter numerical coupling, or subtle constraint.";
    case "narrative":
      return "TEACHER PRESET (narrative): JEE Advanced passage-style wording — realistic context, then the physics ask.";
    case "jee_advanced_fusion":
      return [
        "TEACHER PRESET (JEE Advanced fusion): Primary concept must come from the exemplar.",
        "Each secondary concept listed below must appear non-trivially in the solution (not name-dropped).",
      ].join(" ");
    case "exam_mimic":
      return "TEACHER PRESET (exam mimic): Preserve exemplar structure, option style, and cognitive move; change only surface numbers/names.";
    default:
      return null;
  }
}

/** Human-readable summary for UI preview. */
export function describeTeacherDirective(directive?: TeacherGenerationDirective): string | null {
  const d = sanitizeTeacherDirective(directive);
  if (!d) return null;
  const parts: string[] = [];
  if (d.preset) {
    parts.push(d.preset.replace(/_/g, " "));
  }
  if (d.surfaceStyle && d.surfaceStyle !== "compact") {
    parts.push(d.surfaceStyle);
  }
  if (d.secondaryConcepts?.length) {
    parts.push(`+ ${d.secondaryConcepts.join(", ")}`);
  }
  if (d.customPrompt) {
    parts.push("custom note");
  }
  if (d.diagramPreference && d.diagramPreference !== "auto") {
    parts.push(`diagram: ${d.diagramPreference}`);
  }
  return parts.length ? parts.join(" · ") : null;
}

/** Apply teacher directive to a base ProblemRequest (exemplar-derived). */
export function applyPhysicsTeacherDirective(opts: {
  problemRequest: ProblemRequest;
  directive?: TeacherGenerationDirective | null;
  formDifficulty: PhysicsDifficulty;
}): ProblemRequest {
  const directive = sanitizeTeacherDirective(opts.directive);
  if (!directive) return opts.problemRequest;

  const preset = directive.preset ?? null;
  const modeOverride = presetMode(preset);
  const difficulty = presetDifficulty(preset, opts.formDifficulty);

  const blocks = [
    opts.problemRequest.instruction,
    presetBlock(preset),
    surfaceStyleBlock(directive, preset),
    directive.secondaryConcepts?.length
      ? `SECONDARY CONCEPTS (must be used in solution): ${directive.secondaryConcepts.join("; ")}.`
      : null,
    diagramBlock(directive),
    directive.customPrompt
      ? `TEACHER NOTE (style only — do not violate physics consistency): ${directive.customPrompt}`
      : null,
  ].filter(Boolean);

  const knowledge_points = [...opts.problemRequest.knowledge_points];
  if (directive.secondaryConcepts?.length) {
    for (const c of directive.secondaryConcepts) {
      if (!knowledge_points.includes(c)) knowledge_points.push(c);
    }
  }

  return {
    ...opts.problemRequest,
    difficulty,
    generation_mode: modeOverride ?? opts.problemRequest.generation_mode,
    knowledge_points: knowledge_points.slice(0, 6),
    instruction: blocks.join(" "),
  };
}

export function directiveSnapshot(
  directive?: TeacherGenerationDirective | null
): ProblemRequest["teacher_directive"] {
  const d = sanitizeTeacherDirective(directive);
  if (!d) return undefined;
  return {
    preset: d.preset ?? null,
    custom_prompt: d.customPrompt ?? null,
    secondary_concepts: d.secondaryConcepts,
    surface_style: d.surfaceStyle ?? null,
    diagram_preference: d.diagramPreference ?? null,
  };
}
