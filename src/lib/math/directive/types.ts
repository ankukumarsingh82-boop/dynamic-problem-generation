export type MathDirectivePreset =
  | "easier"
  | "harder"
  | "narrative"
  | "jee_advanced_fusion"
  | "exam_mimic";

export type MathSurfaceStyle = "compact" | "narrative" | "multi_part";

export type MathFigurePreference = "auto" | "text_only" | "prefer_sketch";

export interface MathTeacherDirective {
  preset?: MathDirectivePreset | null;
  customPrompt?: string | null;
  secondaryConcepts?: string[];
  surfaceStyle?: MathSurfaceStyle | null;
  figurePreference?: MathFigurePreference | null;
}

export const MATH_DIRECTIVE_PRESETS: {
  id: MathDirectivePreset;
  label: string;
  description: string;
}[] = [
  {
    id: "easier",
    label: "Easier",
    description: "Fewer steps, simpler numbers, same topic as exemplar",
  },
  {
    id: "harder",
    label: "Harder",
    description: "One extra non-trivial step; same syllabus scope as exemplar",
  },
  {
    id: "narrative",
    label: "Story / passage",
    description: "Embed the math in a realistic scenario — variables arise from the story, not a decorative intro",
  },
  {
    id: "jee_advanced_fusion",
    label: "JEE Adv fusion",
    description: "Blend primary exemplar topic with extra syllabus topics",
  },
  {
    id: "exam_mimic",
    label: "Match exam style",
    description: "Stay close to pinned exemplar structure and MCQ framing",
  },
];

export const MATH_FUSION_CONCEPT_OPTIONS = [
  "Limits & continuity",
  "Differentiation",
  "Definite integrals",
  "Matrices & determinants",
  "Probability",
  "Coordinate geometry",
  "Sequences & series",
  "Complex numbers",
  "Vectors & 3D geometry",
  "Linear algebra",
] as const;
