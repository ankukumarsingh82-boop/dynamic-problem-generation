import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import {
  detectMcqOptionsFromBody,
  inferDifficultyFromMath,
  isMcqStructure,
  parseSourceLabel,
  resolveMcqOptions,
} from "@/lib/references/normalize-mcq";
import type {
  GenerationMode,
  QuestionOption,
  UploadedReference,
} from "@/generation/types";

export type UploadProfileSubject = "math" | "physics";

const PROFILE_SYSTEM_MATH = `You analyze math questions and produce structured metadata for problem generation (first-principles profiling).
Return ONLY a JSON array with one object per input question, same order.
Each object:
{
  "question_type": "mcq|short_answer|long_answer|case_study|proof|fill_blank",
  "difficulty": "EASY|MEDIUM|HARD",
  "bloom_level": "remember|understand|apply|analyze|evaluate",
  "knowledge_points": ["concept1", "concept2"],
  "options": [{"key":"A","text":"..."}, ...],
  "correct_option": "A or null",
  "cognitive_structure": "compute|prove|always_sometimes_never|construct|explore|case_study",
  "cognitive_move": "short phrase describing the solving approach (e.g. apply Vieta formulas to trigonometric roots)"
}
Rules:
- Base difficulty on mathematical complexity (operations, reasoning depth), NOT exam name or source
- If input has 4 options or (A)(B)(C)(D) pattern → question_type MUST be mcq — never downgrade to short_answer
- knowledge_points: 1–3 specific math topics from the question content
- cognitive_move: describe HOW to solve, not where the question came from
- Do NOT infer exam or competition labels`;

const PROFILE_SYSTEM_PHYSICS = `You analyze physics questions (mechanics, JEE, INPhO, NCERT) and produce structured metadata for problem generation (first-principles profiling).
Return ONLY a JSON array with one object per input question, same order.
Each object:
{
  "question_type": "mcq|short_answer|long_answer|case_study|proof|fill_blank",
  "difficulty": "EASY|MEDIUM|HARD",
  "bloom_level": "remember|understand|apply|analyze|evaluate",
  "knowledge_points": ["concept1", "concept2"],
  "options": [{"key":"A","text":"..."}, ...],
  "correct_option": "A or null",
  "cognitive_structure": "compute|prove|always_sometimes_never|construct|explore|case_study",
  "cognitive_move": "short phrase describing the solving approach (e.g. resolve forces on incline and apply Newton's second law)",
  "generation_mode_hint": "ISOMORPHIC_VARIANT|MISCONCEPTION_PROBE"
}
Rules:
- Base difficulty on physics reasoning depth (steps, coupling of concepts), NOT exam name or source
- If input has 4 options or (A)(B)(C)(D) pattern → question_type MUST be mcq — never downgrade to short_answer
- knowledge_points: 1–3 specific physics topics (e.g. friction, circular motion, energy)
- cognitive_move: describe HOW to solve using physics laws, not where the question came from
- MCQ → generation_mode_hint MISCONCEPTION_PROBE; numeric/short → ISOMORPHIC_VARIANT
- Do NOT infer exam or competition labels`;

const PROFILE_SYSTEM_BY_SUBJECT: Record<UploadProfileSubject, string> = {
  math: PROFILE_SYSTEM_MATH,
  physics: PROFILE_SYSTEM_PHYSICS,
};

type RawProfile = {
  question_type?: string;
  difficulty?: string;
  bloom_level?: string;
  knowledge_points?: string[];
  options?: QuestionOption[];
  correct_option?: string | null;
  cognitive_structure?: UploadedReference["cognitive_structure"];
  cognitive_move?: string;
  generation_mode_hint?: GenerationMode;
};

function heuristicProfile(ref: UploadedReference): Partial<UploadedReference> {
  const mcq = isMcqStructure(ref);
  const options = mcq ? resolveMcqOptions(ref) : (ref.options ?? []);
  const mathDifficulty = inferDifficultyFromMath(ref.body);

  return {
    question_type: mcq ? "mcq" : ref.question_type ?? "short_answer",
    difficulty: ref.difficulty ?? mathDifficulty,
    bloom_level:
      ref.bloom_level ??
      (mathDifficulty === "HARD" ? "analyze" : mathDifficulty === "EASY" ? "understand" : "apply"),
    options: mcq && options.length >= 4 ? options : ref.options,
    concepts: ref.concepts,
    source_label: ref.source_label ?? parseSourceLabel(ref.source_file),
    generation_mode_hint: mcq ? "MISCONCEPTION_PROBE" : "ISOMORPHIC_VARIANT",
    cognitive_structure: ref.cognitive_structure ?? "compute",
  };
}

function mergeProfile(
  ref: UploadedReference,
  raw: RawProfile | undefined
): UploadedReference {
  const base = heuristicProfile(ref);
  const structuralMcq = isMcqStructure({
    ...ref,
    options: ref.options ?? base.options,
    question_type: ref.question_type ?? base.question_type,
  });

  const concepts = raw?.knowledge_points?.filter(Boolean) ?? ref.concepts ?? base.concepts ?? [];

  const llmOptions =
    raw?.options?.length && raw.options.length >= 4 ? raw.options : undefined;
  const resolvedOptions = structuralMcq
    ? llmOptions ?? resolveMcqOptions(ref) ?? base.options
    : undefined;

  // Structural MCQ always wins — LLM cannot downgrade
  const question_type = structuralMcq
    ? "mcq"
    : normalizeQuestionType(raw?.question_type ?? base.question_type);

  const difficulty = normalizeDifficulty(
    raw?.difficulty ?? base.difficulty ?? inferDifficultyFromMath(ref.body)
  );

  return {
    ...ref,
    question_type,
    difficulty,
    bloom_level: raw?.bloom_level ?? base.bloom_level ?? "apply",
    concepts: concepts.slice(0, 3),
    options: question_type === "mcq" ? resolvedOptions : undefined,
    correct_option: raw?.correct_option ?? ref.correct_option ?? null,
    cognitive_structure: raw?.cognitive_structure ?? base.cognitive_structure,
    cognitive_move: raw?.cognitive_move ?? ref.cognitive_move,
    source_label: ref.source_label ?? base.source_label ?? parseSourceLabel(ref.source_file),
    generation_mode_hint:
      raw?.generation_mode_hint ??
      base.generation_mode_hint ??
      (question_type === "mcq" ? "MISCONCEPTION_PROBE" : "ISOMORPHIC_VARIANT"),
  };
}

function normalizeQuestionType(t?: string): string {
  const u = (t ?? "short_answer").toLowerCase().replace(/\s+/g, "_");
  if (u === "mcq" || u === "multiple_choice") return "mcq";
  if (u === "case_study" || u === "problem_set") return "case_study";
  if (u === "long_answer") return "long_answer";
  if (u === "proof") return "long_answer";
  if (u === "fill_blank" || u === "fill_in_the_blank") return "short_answer";
  return u;
}

function normalizeDifficulty(d?: string): string {
  const u = (d ?? "MEDIUM").toUpperCase();
  if (u === "EASY" || u === "HARD") return u;
  return "MEDIUM";
}

export async function profileUploadedQuestions(
  refs: UploadedReference[],
  opts?: { subject?: UploadProfileSubject }
): Promise<UploadedReference[]> {
  if (!refs.length) return refs;

  const subject = opts?.subject ?? "math";
  const heuristics = refs.map((r) => mergeProfile(r, undefined));

  try {
    const payload = refs.map((r, i) => ({
      index: i + 1,
      question_number: r.question_number,
      body: r.body.slice(0, 2000),
      options: r.options?.slice(0, 4),
      question_type_hint: isMcqStructure(r) ? "mcq (structural — do not downgrade)" : r.question_type,
    }));

    const raw = await chatCompletion({
      system: PROFILE_SYSTEM_BY_SUBJECT[subject],
      user: `Analyze these questions:\n${JSON.stringify(payload)}`,
      temperature: 0.1,
      maxTokens: 4000,
    });

    const parsed = JSON.parse(stripJsonFences(raw)) as RawProfile[];
    const profiles = Array.isArray(parsed) ? parsed : [];

    return refs.map((ref, i) => mergeProfile(ref, profiles[i]));
  } catch {
    return heuristics;
  }
}

export { detectMcqOptionsFromBody, heuristicProfile };
