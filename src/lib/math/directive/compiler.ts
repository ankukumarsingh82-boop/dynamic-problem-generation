import type { GenerationMode, ProblemRequest } from "@/generation/types";
import type { Difficulty } from "@/generation/types";
import type {
  MathDirectivePreset,
  MathTeacherDirective,
} from "@/lib/math/directive/types";
import { coreNarrativeRulesBlock } from "@/lib/math/narrative/library";
import { buildNarrativeInstructionBlocks } from "@/lib/math/narrative/build-blocks";

const MAX_CUSTOM_PROMPT = 500;

export function sanitizeMathTeacherDirective(
  raw?: MathTeacherDirective | null
): MathTeacherDirective | undefined {
  if (!raw) return undefined;

  const validPresets: MathDirectivePreset[] = [
    "easier",
    "harder",
    "narrative",
    "jee_advanced_fusion",
    "exam_mimic",
  ];
  const preset = raw.preset && validPresets.includes(raw.preset) ? raw.preset : null;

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

  const figurePreference =
    raw.figurePreference === "text_only" || raw.figurePreference === "prefer_sketch"
      ? raw.figurePreference
      : raw.figurePreference === "auto"
        ? "auto"
        : null;

  const hasContent =
    preset ||
    customPrompt ||
    secondaryConcepts.length ||
    surfaceStyle ||
    (figurePreference && figurePreference !== "auto");

  if (!hasContent) return undefined;

  return {
    preset,
    customPrompt,
    secondaryConcepts: secondaryConcepts.length ? secondaryConcepts : undefined,
    surfaceStyle,
    figurePreference: figurePreference ?? "auto",
  };
}

function presetMode(preset: MathDirectivePreset | null | undefined): GenerationMode | null {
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

function formDifficultyToPaper(d: Difficulty): "easy" | "medium" | "hard" {
  if (d === "EASY") return "easy";
  if (d === "HARD") return "hard";
  return "medium";
}

function presetDifficulty(
  preset: MathDirectivePreset | null | undefined,
  base: Difficulty
): "easy" | "medium" | "hard" {
  if (preset === "easier") return "easy";
  if (preset === "harder") return "hard";
  return formDifficultyToPaper(base);
}

function surfaceStyleBlock(
  directive: MathTeacherDirective,
  preset: MathDirectivePreset | null | undefined
): string | null {
  const style = directive.surfaceStyle ?? (preset === "narrative" ? "narrative" : null);
  switch (style) {
    case "narrative":
      return [
        "SURFACE STYLE: Embed the mathematics inside a realistic scenario (3–5 sentences max before the ask).",
        "Variables must be introduced by the story — not a decorative prefix on an unchanged equation.",
        "Do not use bullet lists in the problem body.",
      ].join(" ");
    case "multi_part":
      return [
        "SURFACE STYLE: Use a short context paragraph followed by parts (a), (b), (c) that build on each other.",
        "Each part must be solvable with the information given up to that point.",
      ].join(" ");
    case "compact":
      return "SURFACE STYLE: Keep the stem compact — direct mathematical setup without story padding.";
    default:
      return null;
  }
}

function figureBlock(directive: MathTeacherDirective): string | null {
  switch (directive.figurePreference) {
    case "text_only":
      return [
        "FIGURE: No image will be attached. If a graph, diagram, or geometric figure is needed,",
        "describe it clearly in words (e.g. \"Consider the curve y = f(x) shown below in words: it crosses the x-axis at …\").",
        "Never write \"as shown in the figure\" without describing the figure.",
      ].join(" ");
    case "prefer_sketch":
      return [
        "FIGURE: Include optional field diagram_spec in JSON:",
        '{ "type": "graph|geometry|number_line|other", "description": "...", "labels": ["..."] }.',
        "Also describe the setup in words so the question is solvable without the image.",
      ].join(" ");
    default:
      return null;
  }
}

function presetBlock(preset: MathDirectivePreset | null | undefined): string | null {
  switch (preset) {
    case "easier":
      return "TEACHER PRESET (easier): Reduce algebraic load, give clearer intermediate targets, avoid trick framing. Keep the same concept graph as the exemplar.";
    case "harder":
      return "TEACHER PRESET (harder): Add one non-trivial intermediate step or tighter coupling. Do NOT increase matrix order, polynomial degree, or introduce new syllabus topics.";
    case "narrative":
      return `TEACHER PRESET (narrative): ${coreNarrativeRulesBlock()}`;
    case "jee_advanced_fusion":
      return [
        "TEACHER PRESET (JEE Advanced fusion): Primary concept must come from the exemplar.",
        "Each secondary concept listed below must appear non-trivially in the solution (not name-dropped).",
        "Do not expand beyond the exemplar's pedagogical complexity.",
      ].join(" ");
    case "exam_mimic":
      return "TEACHER PRESET (exam mimic): Preserve exemplar structure, option style, and proof technique; change only surface numbers, names, or coefficients.";
    default:
      return null;
  }
}

export function describeMathTeacherDirective(
  directive?: MathTeacherDirective
): string | null {
  const d = sanitizeMathTeacherDirective(directive);
  if (!d) return null;
  const parts: string[] = [];
  if (d.preset) parts.push(d.preset.replace(/_/g, " "));
  if (d.surfaceStyle && d.surfaceStyle !== "compact") parts.push(d.surfaceStyle);
  if (d.secondaryConcepts?.length) parts.push(`+ ${d.secondaryConcepts.join(", ")}`);
  if (d.customPrompt) parts.push("custom note");
  if (d.figurePreference && d.figurePreference !== "auto") {
    parts.push(`figure: ${d.figurePreference}`);
  }
  return parts.length ? parts.join(" · ") : null;
}

export function applyMathTeacherDirective(opts: {
  problemRequest: ProblemRequest;
  directive?: MathTeacherDirective | null;
  formDifficulty: Difficulty;
}): ProblemRequest {
  const directive = sanitizeMathTeacherDirective(opts.directive);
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
    figureBlock(directive),
    directive.customPrompt
      ? `TEACHER NOTE (style only — preserve exemplar topic and pedagogical complexity): ${directive.customPrompt}`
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

/** Per-slot narrative enrichment when base request was built without reference context. */
export function enrichProblemRequestWithNarrative(opts: {
  problemRequest: ProblemRequest;
  directive?: MathTeacherDirective | null;
  referenceBody: string;
  referenceConcepts?: string[];
}): ProblemRequest {
  const directive = sanitizeMathTeacherDirective(opts.directive);
  const narrativeBlocks = buildNarrativeInstructionBlocks({
    directive,
    referenceBody: opts.referenceBody,
    referenceConcepts: opts.referenceConcepts,
    knowledgePoints: opts.problemRequest.knowledge_points,
  });
  if (!narrativeBlocks.length) return opts.problemRequest;

  return {
    ...opts.problemRequest,
    instruction: [opts.problemRequest.instruction, ...narrativeBlocks].join(" "),
  };
}

export function mathDirectiveSnapshot(
  directive?: MathTeacherDirective | null
): ProblemRequest["teacher_directive"] {
  const d = sanitizeMathTeacherDirective(directive);
  if (!d) return undefined;
  return {
    preset: d.preset ?? null,
    custom_prompt: d.customPrompt ?? null,
    secondary_concepts: d.secondaryConcepts,
    surface_style: d.surfaceStyle ?? null,
    diagram_preference: d.figurePreference ?? null,
  };
}
