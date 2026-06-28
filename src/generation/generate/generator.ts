import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import type {
  GeneratedQuestionDraft,
  GenerationContext,
  GenerationMode,
  ProblemRequest,
  QuestionPattern,
} from "@/generation/types";

const PROMPT_VERSION = "wan2025-kb-v1";

const SYSTEM = `You are an NCERT/Ganita Prakash math teacher. Generate ONE new problem AND its complete solution as strict JSON only.
Rules:
- Output problem Q AND solution_steps R1 together
- Final answer MUST appear in answer field and use \\boxed{} in the last step
- Ground every step in PROVIDED THEORY and EXEMPLARS only
- Do NOT copy exemplar numbers verbatim; create a fresh instance
- Match the ProblemRequest type, knowledge_points, and difficulty
- For mcq: exactly 4 options (keys A-D), one correct_option
Return JSON matching this schema:
{
  "body": "string",
  "latex_body": "optional string",
  "question_type": "mcq|short_answer|long_answer|case_study",
  "options": [{"key":"A","text":"..."}],
  "correct_option": "A or null",
  "answer": "string with \\\\boxed{}",
  "solution_steps": ["step1","step2"],
  "hints": ["hint1"],
  "concepts": ["concept"],
  "bloom_level": "apply",
  "difficulty": "EASY|MEDIUM|HARD",
  "common_error_codes": []
}`;

function formatExemplar(q: GenerationContext["referenceQuestions"][0], index: number): string {
  const lines = [
    `Exemplar ${index + 1} (Q${q.question_number}, p.${q.page_number}, type=${q.question_type ?? "unknown"}, diff=${q.difficulty ?? "?"})`,
    `Stem: ${q.body.slice(0, 4000)}`,
  ];
  if (q.concepts?.length) {
    lines.push(`Concepts: ${q.concepts.join(", ")}`);
  }
  if (q.cognitive_move) {
    lines.push(`Cognitive move: ${q.cognitive_move}`);
  }
  if (q.cognitive_structure) {
    lines.push(`Structure: ${q.cognitive_structure}`);
  }
  if (q.options?.length) {
    lines.push(
      "Options:",
      ...q.options.map((o) => `  ${o.key}) ${o.text.slice(0, 200)}`)
    );
  }
  return lines.join("\n");
}

function formatContext(ctx: GenerationContext): string {
  const exemplars = ctx.referenceQuestions.map(formatExemplar).join("\n\n");

  const theory = [...ctx.theoryBlocks, ...ctx.linkedTheory]
    .map((t) => t.body ?? t.chunk_text ?? "")
    .filter(Boolean)
    .slice(0, 4)
    .join("\n---\n");

  const chunks = ctx.textbookChunks
    .map((c) => c.chunk_text ?? "")
    .filter(Boolean)
    .slice(0, 3)
    .join("\n---\n");

  return `EXEMPLARS:\n${exemplars}\n\nTHEORY:\n${theory || "(use exemplars)"}\n\nTEXTBOOK CHUNKS:\n${chunks || "(none)"}`;
}

function modeInstructions(mode: GenerationMode): string {
  switch (mode) {
    case "ISOMORPHIC_VARIANT":
      return "MODE: ISOMORPHIC_VARIANT — same structure as exemplar, new numbers/names.";
    case "MISCONCEPTION_PROBE":
      return "MODE: MISCONCEPTION_PROBE — include plausible wrong reasoning in MCQ distractors if mcq.";
    case "DIFFICULTY_SHIFT":
      return "MODE: DIFFICULTY_SHIFT — adjust complexity to match requested difficulty.";
    case "NOVEL_COMPOSITION":
      return "MODE: NOVEL_COMPOSITION — combine chapter concepts using textbook chunks.";
    default:
      return "";
  }
}

export async function generateQuestionDraft(opts: {
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  refineContext?: { R2Summary: string; expertFeedback: string };
}): Promise<GeneratedQuestionDraft> {
  const { ctx, problemRequest, pattern, refineContext } = opts;

  let user = [
    `PROBLEM REQUEST: ${JSON.stringify(problemRequest)}`,
    modeInstructions(problemRequest.generation_mode),
    `PATTERN: ${JSON.stringify(pattern)}`,
    formatContext(ctx),
  ].join("\n\n");

  if (refineContext) {
    user += `\n\nSELF-VERIFY: ${refineContext.R2Summary}\nEXPERT FEEDBACK: ${refineContext.expertFeedback}\nImprove the previous attempt.`;
  }

  if (problemRequest.question_type === "mcq") {
    user +=
      "\n\nCRITICAL: Output MUST be question_type mcq with exactly 4 options (keys A-D) and correct_option set.";
  }

  const raw = await chatCompletion({
    system: SYSTEM,
    user,
    temperature: 0.45,
    maxTokens: 4096,
  });
  const cleaned = stripJsonFences(raw);
  if (!cleaned) {
    throw new Error("Model returned an empty response. Try generating again.");
  }
  let parsed: Partial<GeneratedQuestionDraft>;
  try {
    parsed = JSON.parse(cleaned) as Partial<GeneratedQuestionDraft>;
  } catch {
    throw new Error("Model returned invalid JSON. Try generating again.");
  }

  const requestedMcq = problemRequest.question_type === "mcq";

  let options = parsed.options;
  const correct_option = parsed.correct_option ?? undefined;
  if (requestedMcq && options?.length) {
    const keys = ["A", "B", "C", "D"];
    options = keys
      .map((key) => options!.find((o) => o.key?.toUpperCase() === key))
      .filter((o): o is NonNullable<typeof o> => Boolean(o?.text?.trim()));
  }

  const difficulty =
    (parsed.difficulty as GeneratedQuestionDraft["difficulty"]) ??
    (problemRequest.difficulty === "easy"
      ? "EASY"
      : problemRequest.difficulty === "hard"
        ? "HARD"
        : "MEDIUM");

  return {
    body: parsed.body ?? "Unable to generate question.",
    latex_body: parsed.latex_body,
    question_type: requestedMcq
      ? "mcq"
      : ((parsed.question_type as GeneratedQuestionDraft["question_type"]) ?? "short_answer"),
    options,
    correct_option,
    answer: parsed.answer ?? "",
    solution_steps: parsed.solution_steps ?? [],
    hints: parsed.hints ?? [],
    concepts: parsed.concepts ?? problemRequest.knowledge_points,
    bloom_level: parsed.bloom_level ?? problemRequest.bloom_level,
    difficulty,
    common_error_codes: parsed.common_error_codes ?? [],
    validation: {
      self_play_consistent: null,
      multi_agent_pass: null,
      expert_feedback: null,
      shadow_solution_steps: null,
      mpg_scores: null,
    },
    generation_meta: {
      mode: problemRequest.generation_mode,
      problem_request: problemRequest,
      referenceQuestionIds: ctx.referenceQuestions
        .map((r) => r.question_id)
        .filter((id): id is string => Boolean(id)),
      theoryBlockIds: ctx.theoryBlocks.map((t) => t.theory_id).filter((id): id is string => Boolean(id)),
      promptVersion: PROMPT_VERSION,
    },
  };
}

export { PROMPT_VERSION };
