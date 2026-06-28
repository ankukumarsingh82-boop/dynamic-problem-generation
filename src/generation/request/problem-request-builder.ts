import type {
  BlueprintSlot,
  GenerationMode,
  ProblemRequest,
  TeacherGenerateForm,
} from "@/generation/types";

const TYPE_MAP: Record<string, ProblemRequest["question_type"]> = {
  mcq: "mcq",
  short_answer: "problem_solving",
  long_answer: "problem_solving",
  case_study: "problem_set",
  all: "problem_solving",
};

function difficultyLabel(d: string): "easy" | "medium" | "hard" {
  const u = d.toUpperCase();
  if (u === "EASY") return "easy";
  if (u === "HARD") return "hard";
  return "medium";
}

export function inferGenerationMode(form: TeacherGenerateForm): GenerationMode {
  if (form.questionType === "mcq") return "MISCONCEPTION_PROBE";
  if (form.difficulty === "HARD") return "DIFFICULTY_SHIFT";
  if (form.difficulty === "EASY") return "DIFFICULTY_SHIFT";
  return "ISOMORPHIC_VARIANT";
}

export function buildProblemRequestFromForm(
  form: TeacherGenerateForm,
  knowledgePoints: string[]
): ProblemRequest {
  const question_type = TYPE_MAP[form.questionType] ?? "problem_solving";
  const difficulty =
    form.difficulty === "MIXED" ? "medium" : difficultyLabel(form.difficulty);
  const mode = inferGenerationMode(form);

  const instruction = [
    `Please generate a math problem with question type: ${question_type},`,
    `covering knowledge points: ${knowledgePoints.slice(0, 3).join(", ") || "chapter topics"},`,
    `and difficulty level: ${difficulty},`,
    "grounded in the provided NCERT/Ganita Prakash textbook context and exemplar questions.",
    "Provide step-by-step reasoning and express the final answer enclosed in \\boxed{}.",
  ].join(" ");

  return {
    question_type,
    knowledge_points: knowledgePoints.slice(0, 3),
    difficulty,
    bloom_level: "apply",
    generation_mode: mode,
    instruction,
  };
}

export function buildProblemRequestFromSlot(
  slot: BlueprintSlot,
  documentId: string,
  chapterNumber: number
): ProblemRequest {
  const question_type =
    slot.questionType && TYPE_MAP[slot.questionType]
      ? TYPE_MAP[slot.questionType]
      : "problem_solving";

  const instruction = [
    `Please generate a math problem with question type: ${question_type},`,
    `covering knowledge points: ${slot.concept},`,
    `and difficulty level: ${difficultyLabel(slot.difficulty)},`,
    `purpose: ${slot.purpose}.`,
    "Provide step-by-step reasoning and express the final answer enclosed in \\boxed{}.",
  ].join(" ");

  return {
    question_type,
    knowledge_points: [slot.concept],
    difficulty: difficultyLabel(slot.difficulty),
    bloom_level: slot.bloom,
    misconception_target: slot.misconceptionId,
    generation_mode: slot.purpose.includes("weak")
      ? "MISCONCEPTION_PROBE"
      : "ISOMORPHIC_VARIANT",
    instruction,
  };
}

export function buildProblemRequest(
  opts:
    | { form: TeacherGenerateForm; knowledgePoints: string[] }
    | { slot: BlueprintSlot; documentId: string; chapterNumber: number }
): ProblemRequest {
  if ("form" in opts) {
    return buildProblemRequestFromForm(opts.form, opts.knowledgePoints);
  }
  return buildProblemRequestFromSlot(opts.slot, opts.documentId, opts.chapterNumber);
}
