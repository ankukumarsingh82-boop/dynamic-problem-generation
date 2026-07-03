import type {
  GenerationMode,
  KbQuestionEnriched,
  PaperQuestionType,
  ProblemRequest,
  QuestionTypeFilter,
  TeacherGenerateForm,
  UploadedReference,
} from "@/generation/types";
import {
  buildProblemRequestFromForm,
  inferGenerationMode,
} from "@/generation/request/problem-request-builder";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";

const PAPER_TYPE_MAP: Record<string, PaperQuestionType> = {
  mcq: "mcq",
  short_answer: "problem_solving",
  long_answer: "problem_solving",
  case_study: "problem_set",
  proof: "proof",
  fill_blank: "fill_blank",
};

const FILTER_FROM_UPLOAD: Record<string, QuestionTypeFilter> = {
  mcq: "mcq",
  short_answer: "short_answer",
  long_answer: "long_answer",
  case_study: "case_study",
};

function difficultyToPaper(d: string): "easy" | "medium" | "hard" {
  const u = d.toUpperCase();
  if (u === "EASY") return "easy";
  if (u === "HARD") return "hard";
  return "medium";
}

function getActiveUploadProfiles(
  form: TeacherGenerateForm,
  references: KbQuestionEnriched[]
): UploadedReference[] {
  const uploads = form.uploadedReferences ?? [];
  if (!uploads.length) return [];

  const pinned = (form.pinnedReferenceIds ?? []).filter((id) =>
    id.startsWith(UPLOAD_REFERENCE_PREFIX)
  );
  if (pinned.length) {
    return uploads.filter((u) => pinned.includes(u.id));
  }

  const usedUploadIds = new Set(
    references
      .map((r) => r.question_id)
      .filter((id): id is string => Boolean(id?.startsWith(UPLOAD_REFERENCE_PREFIX)))
  );
  if (usedUploadIds.size) {
    return uploads.filter((u) => usedUploadIds.has(u.id));
  }

  return uploads;
}

function dominantType(profiles: UploadedReference[]): PaperQuestionType {
  const counts = new Map<string, number>();
  for (const p of profiles) {
    const t = p.question_type ?? "short_answer";
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  let best = "short_answer";
  let max = 0;
  for (const [t, c] of counts) {
    if (c > max) {
      max = c;
      best = t;
    }
  }
  return PAPER_TYPE_MAP[best] ?? "problem_solving";
}

function dominantDifficulty(profiles: UploadedReference[]): "easy" | "medium" | "hard" {
  const order = { HARD: 3, MEDIUM: 2, EASY: 1 };
  let best: "easy" | "medium" | "hard" = "medium";
  let max = 0;
  for (const p of profiles) {
    const d = (p.difficulty ?? "MEDIUM").toUpperCase();
    const score = order[d as keyof typeof order] ?? 2;
    if (score > max) {
      max = score;
      best = difficultyToPaper(d);
    }
  }
  return best;
}

function collectKnowledgePoints(
  profiles: UploadedReference[],
  fallback: string[]
): string[] {
  const fromUploads = profiles.flatMap((p) => p.concepts ?? []).filter(Boolean);
  const unique = [...new Set(fromUploads)];
  if (unique.length) return unique.slice(0, 3);
  return fallback.slice(0, 3);
}

function buildInstruction(
  question_type: PaperQuestionType,
  knowledge_points: string[],
  difficulty: string,
  profiles: UploadedReference[]
): string {
  const move = profiles.find((p) => p.cognitive_move)?.cognitive_move;
  const structure = profiles.find((p) => p.cognitive_structure)?.cognitive_structure;
  const mcqNote =
    question_type === "mcq"
      ? " Output MUST be a 4-option MCQ (A–D) with one correct_option and plausible distractors grounded in common misconceptions."
      : "";

  const parts = [
    `Please generate a math problem with question type: ${question_type},`,
    `covering knowledge points: ${knowledge_points.join(", ") || "exemplar topics"},`,
    `and difficulty level: ${difficulty},`,
    "grounded in the provided exemplar questions.",
  ];

  if (structure) parts.push(`Use cognitive structure: ${structure}.`);
  if (move) parts.push(`Follow a similar solving approach: ${move}.`);
  parts.push(
    "Provide step-by-step reasoning and express the final answer enclosed in \\boxed{}.",
    mcqNote
  );

  return parts.join(" ");
}

/** Build ProblemRequest — upload exemplars override form when present (Wan §2.3.1). */
export function buildProblemRequestFromExemplars(opts: {
  form: TeacherGenerateForm;
  knowledgePoints: string[];
  references: KbQuestionEnriched[];
}): ProblemRequest {
  const profiles = getActiveUploadProfiles(opts.form, opts.references);

  if (!profiles.length) {
    return buildProblemRequestFromForm(opts.form, opts.knowledgePoints);
  }

  const question_type = dominantType(profiles);
  const difficulty = dominantDifficulty(profiles);
  const knowledge_points = collectKnowledgePoints(profiles, opts.knowledgePoints);
  const bloom_level = profiles.find((p) => p.bloom_level)?.bloom_level ?? "apply";

  const mode: GenerationMode =
    profiles.find((p) => p.generation_mode_hint)?.generation_mode_hint ??
    (question_type === "mcq" ? "MISCONCEPTION_PROBE" : inferGenerationMode(opts.form));

  return {
    question_type,
    knowledge_points,
    difficulty,
    bloom_level,
    generation_mode: mode,
    instruction: buildInstruction(question_type, knowledge_points, difficulty, profiles),
  };
}

/** Suggested UI question-type filter from upload profiles (for display hints). */
export function inferQuestionTypeFromUploads(
  uploads: UploadedReference[]
): QuestionTypeFilter | null {
  if (!uploads.length) return null;
  const type = uploads[0].question_type ?? "short_answer";
  return FILTER_FROM_UPLOAD[type] ?? null;
}

export function violatesMcqContract(
  draft: {
    body?: string;
    question_type?: string;
    options?: unknown[];
    correct_option?: string | null;
  },
  request: ProblemRequest
): boolean {
  const needsMcqFormat =
    request.question_type === "mcq" ||
    draft.question_type === "mcq" ||
    looksLikeMcqStem(draft.body ?? "");

  if (!needsMcqFormat) return false;

  return (
    draft.question_type !== "mcq" ||
    !draft.options ||
    draft.options.length < 4 ||
    !draft.correct_option
  );
}

/** Stem phrasing that implies MCQ even when request type was not set to mcq. */
export function looksLikeMcqStem(body: string): boolean {
  const patterns = [
    /\bwhich of the following\b/i,
    /\bwhich one of the following\b/i,
    /\bwhich among the following\b/i,
    /\bwhich (option|statement|pair|pairs)\b/i,
    /\bstatements? (is|are) (true|correct|wrong)\b/i,
    /\bcorrect (option|choice|statement)\b/i,
    /\bselect the correct\b/i,
  ];
  return patterns.some((re) => re.test(body));
}
