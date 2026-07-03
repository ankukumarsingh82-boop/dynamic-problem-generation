import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import { looksLikeMcqStem } from "@/generation/request/problem-request-from-exemplars";
import { prepareSolutionAnswer, normalizeSolutionSteps } from "@/lib/math/normalize-solution";
import type {
  GeneratedQuestionDraft,
  GenerationContext,
  GenerationMode,
  ProblemRequest,
  QuestionPattern,
} from "@/generation/types";

const PROMPT_VERSION = "wan2025-physics-v3";

const SYSTEM_STANDARD = `You are a JEE/INPhO physics teacher. Generate ONE new problem AND its complete solution as strict JSON only.
Rules:
- Output problem Q AND solution_steps R1 together
- Final answer MUST appear in the answer field with correct SI units where applicable
- solution_steps: write clear logical steps WITHOUT leading numbers or "Step 1" prefixes (the UI numbers them)
- Wrap ALL mathematical expressions in $...$ inline delimiters (e.g. $n_1\sin i = n_2\sin r$, $v=c/n$)
- answer field: use $\\boxed{...}$ for the final result; use \\text{} inside boxed for word answers
- Ground every step in PROVIDED EXEMPLARS — preserve the same physics concept and reasoning chain
- Do NOT copy exemplar numbers verbatim; create a fresh instance (isomorphic variant)
- Match the ProblemRequest type, knowledge_points, and difficulty
- For mcq: exactly 4 options (keys A-D), one correct_option; distractors must reflect common physics errors
- NEVER combine contradictory idealizations (e.g. smooth/frictionless surface + rolling without slipping; frictionless hinge + torque through hinge; massless object + its inertia effects)
- If teacher directive requests narrative/passage style, keep physics constraints physically consistent
- If a figure is implied, describe it in words OR include diagram_spec; never say "as shown" without description
Return JSON matching this schema:
{
  "body": "string",
  "latex_body": "optional string",
  "question_type": "mcq|short_answer|long_answer|case_study",
  "options": [{"key":"A","text":"..."}],
  "correct_option": "A or null",
  "answer": "string with units",
  "solution_steps": ["step1","step2"],
  "hints": ["hint1"],
  "concepts": ["concept"],
  "bloom_level": "apply",
  "difficulty": "EASY|MEDIUM|HARD",
  "common_error_codes": [],
  "diagram_spec": {"type":"fbd|circuit|geometry|graph|other","description":"...","labels":["..."]}
}`;

const SYSTEM_RGD = `You are a JEE/INPhO physics teacher. Generate ONE new problem AND its complete solution as strict JSON only.
Rules:
- Output problem Q AND solution_steps R1 together
- Final answer MUST appear in the answer field with correct SI units where applicable
- solution_steps: write clear logical steps WITHOUT leading numbers or "Step 1" prefixes (the UI numbers them)
- Wrap ALL mathematical expressions in $...$ inline delimiters
- answer field: use $\\boxed{...}$ for the final result; use \\text{} inside boxed for word answers
- RGD MODE: Preserve the SAME physics concepts as the exemplar but use a DIFFERENT reasoning chain than the reference solution
- Follow the ASSIGNED REASONING TARGET and SUGGESTED PATH in the problem request — do NOT mirror the exemplar step sequence
- Do NOT copy exemplar numbers verbatim; create a fresh instance
- Match the ProblemRequest type, knowledge_points, and difficulty
- For mcq: exactly 4 options (keys A-D), one correct_option; distractors must reflect common physics errors
- NEVER combine contradictory idealizations (e.g. smooth/frictionless surface + rolling without slipping)
- If a figure is implied, describe it in words OR include diagram_spec
Return JSON matching this schema:
{
  "body": "string",
  "latex_body": "optional string",
  "question_type": "mcq|short_answer|long_answer|case_study",
  "options": [{"key":"A","text":"..."}],
  "correct_option": "A or null",
  "answer": "string with units",
  "solution_steps": ["step1","step2"],
  "hints": ["hint1"],
  "concepts": ["concept"],
  "bloom_level": "apply",
  "difficulty": "EASY|MEDIUM|HARD",
  "common_error_codes": [],
  "diagram_spec": {"type":"fbd|circuit|geometry|graph|other","description":"...","labels":["..."]}
}`;

function formatExemplar(q: GenerationContext["referenceQuestions"][0], index: number): string {
  const lines = [
    `Exemplar ${index + 1} (Q${q.question_number}, type=${q.question_type ?? "unknown"}, diff=${q.difficulty ?? "?"})`,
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

function formatContext(ctx: GenerationContext, examTier: string): string {
  const exemplars = ctx.referenceQuestions.map(formatExemplar).join("\n\n");
  return `EXAM TIER: ${examTier}\nSUBJECT: physics\n\nEXEMPLARS:\n${exemplars}`;
}

function modeInstructions(mode: GenerationMode): string {
  switch (mode) {
    case "ISOMORPHIC_VARIANT":
      return "MODE: ISOMORPHIC_VARIANT — same physics structure as exemplar, new numbers/context.";
    case "MISCONCEPTION_PROBE":
      return "MODE: MISCONCEPTION_PROBE — MCQ distractors must reflect common formula/sign errors.";
    case "DIFFICULTY_SHIFT":
      return "MODE: DIFFICULTY_SHIFT — adjust complexity to match requested difficulty.";
    case "NOVEL_COMPOSITION":
      return "MODE: NOVEL_COMPOSITION — combine primary exemplar concept with listed secondary concepts; each must be used non-trivially in the solution.";
    default:
      return "";
  }
}

export async function generatePhysicsQuestionDraft(opts: {
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  examTier: string;
  rgdMode?: boolean;
  refineContext?: {
    R2Summary: string;
    expertFeedback: string;
    consistencyBlock?: string;
    rgdBlock?: string;
  };
}): Promise<GeneratedQuestionDraft> {
  const { ctx, problemRequest, pattern, examTier, refineContext, rgdMode } = opts;
  const system = rgdMode || problemRequest.rgd?.enabled ? SYSTEM_RGD : SYSTEM_STANDARD;

  let user = [
    `PROBLEM REQUEST: ${JSON.stringify(problemRequest)}`,
    modeInstructions(problemRequest.generation_mode),
    `PATTERN: ${JSON.stringify(pattern)}`,
    formatContext(ctx, examTier),
  ].join("\n\n");

  if (refineContext) {
    user += `\n\nSELF-VERIFY: ${refineContext.R2Summary}\nEXPERT FEEDBACK: ${refineContext.expertFeedback}\nImprove the previous attempt.`;
    if (refineContext.consistencyBlock) {
      user += `\n\n${refineContext.consistencyBlock}`;
    }
    if (refineContext.rgdBlock) {
      user += `\n\n${refineContext.rgdBlock}`;
    }
  }

  if (problemRequest.question_type === "mcq") {
    user +=
      "\n\nCRITICAL: Output MUST be question_type mcq with exactly 4 options (keys A-D) and correct_option set.";
  }

  const raw = await chatCompletion({
    system,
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

  const requestedMcq =
    problemRequest.question_type === "mcq" || looksLikeMcqStem(parsed.body ?? "");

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
    answer: prepareSolutionAnswer(parsed.answer ?? ""),
    solution_steps: normalizeSolutionSteps(parsed.solution_steps ?? []),
    hints: parsed.hints ?? [],
    concepts: parsed.concepts ?? problemRequest.knowledge_points,
    bloom_level: parsed.bloom_level ?? problemRequest.bloom_level,
    difficulty,
    common_error_codes: parsed.common_error_codes ?? [],
    diagram_spec:
      parsed.diagram_spec &&
      typeof parsed.diagram_spec === "object" &&
      "description" in parsed.diagram_spec
        ? {
            type: String((parsed.diagram_spec as { type?: string }).type ?? "other"),
            description: String(
              (parsed.diagram_spec as { description?: string }).description ?? ""
            ),
            labels: Array.isArray((parsed.diagram_spec as { labels?: string[] }).labels)
              ? (parsed.diagram_spec as { labels: string[] }).labels
              : undefined,
          }
        : undefined,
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
      theoryBlockIds: [],
      promptVersion: PROMPT_VERSION,
    },
  };
}

export { PROMPT_VERSION };
