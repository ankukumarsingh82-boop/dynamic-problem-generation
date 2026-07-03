import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import type {
  GeneratedQuestionDraft,
  GenerationContext,
  GenerationMode,
  ProblemRequest,
  QuestionPattern,
} from "@/generation/types";
import { isNarrativeModeActive } from "@/lib/math/narrative/validate-narrative";
import { coreNarrativeRulesBlock } from "@/lib/math/narrative/library";

export const PROMPT_VERSION = "wan2025-math-v1";

const JSON_SCHEMA = `{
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

const SYSTEM_STANDARD = `You are a JEE/NCERT mathematics teacher. Generate ONE new problem AND its complete solution as strict JSON only.
Rules:
- Output problem Q AND solution_steps together (Wan et al. MPG–MR coupling)
- Final answer MUST appear in answer field; use $\\boxed{}$ in the last step
- solution_steps: clear logical steps WITHOUT "Step 1" prefixes (UI numbers them)
- Wrap mathematical expressions in $...$ inline delimiters
- Ground every step in PROVIDED EXEMPLARS only — no external theory
- ISOMORPHIC VARIANT (CBIT/IMPG): preserve structure and cognitive move; change numbers/coefficients/names only
- Do NOT copy exemplar numbers verbatim; create a fresh instance
- Preserve matrix order, polynomial degree, variable count, and syllabus scope of the exemplar
- Do NOT increase dimension (e.g. 3×3 → 4×4), degree, or introduce advanced theory absent from the reference
- For mcq: exactly 4 options (keys A-D), one correct_option; distractors must reflect common student errors (not random values)
- Ensure valid domains, no contradictions, solvable as stated
Return JSON matching this schema:
${JSON_SCHEMA}`;

const SYSTEM_RGD = `You are a JEE/NCERT mathematics teacher. Generate ONE new problem AND its complete solution as strict JSON only.
Rules:
- Output problem Q AND solution_steps together
- Final answer MUST appear in answer field; use $\\boxed{}$ in the last step
- solution_steps WITHOUT "Step 1" prefixes; wrap math in $...$
- RGD MODE: Preserve SAME concepts as exemplar but use a DIFFERENT reasoning chain than the reference solution
- Follow ASSIGNED REASONING TARGET and SUGGESTED PATH — do NOT mirror exemplar step sequence
- Template mutation (only changing numbers) is forbidden
- Preserve pedagogical complexity: same matrix order, polynomial degree, variable count
- For mcq: exactly 4 options (A-D), distractors from anticipated misconceptions
Return JSON matching this schema:
${JSON_SCHEMA}`;

const SYSTEM_NARRATIVE_APPENDIX = `
NARRATIVE OVERRIDE (when teacher directive requests narrative/passage style):
- Presentation may change (realistic scenario); the CORE mathematics must not change.
- CBIT/IMPG applies to the mathematical structure underneath the story, not the prose wrapper.
- Variables must be defined by the scenario before equations appear.
- ${coreNarrativeRulesBlock()}`;

function formatExemplar(q: GenerationContext["referenceQuestions"][0], index: number): string {
  const lines = [
    `Exemplar ${index + 1} (Q${q.question_number}, type=${q.question_type ?? "unknown"}, diff=${q.difficulty ?? "?"})`,
    `Stem: ${q.body.slice(0, 4000)}`,
  ];
  if (q.concepts?.length) lines.push(`Concepts: ${q.concepts.join(", ")}`);
  if (q.cognitive_move) lines.push(`Cognitive move: ${q.cognitive_move}`);
  if (q.cognitive_structure) lines.push(`Structure: ${q.cognitive_structure}`);
  if (q.options?.length) {
    lines.push("Options:", ...q.options.map((o) => `  ${o.key}) ${o.text.slice(0, 200)}`));
  }
  return lines.join("\n");
}

export function formatMathContext(ctx: GenerationContext): string {
  const exemplars = ctx.referenceQuestions.map(formatExemplar).join("\n\n");
  return `SUBJECT: mathematics\nEXAM STYLE: JEE/NCERT\n\nEXEMPLARS:\n${exemplars}`;
}

function modeInstructions(mode: GenerationMode): string {
  switch (mode) {
    case "ISOMORPHIC_VARIANT":
      return "MODE: ISOMORPHIC_VARIANT — same structure as exemplar, new numbers/names.";
    case "MISCONCEPTION_PROBE":
      return "MODE: MISCONCEPTION_PROBE — MCQ distractors must reflect common student errors.";
    case "DIFFICULTY_SHIFT":
      return "MODE: DIFFICULTY_SHIFT — adjust complexity to match requested difficulty without changing topic family.";
    case "NOVEL_COMPOSITION":
      return "MODE: NOVEL_COMPOSITION — blend primary exemplar concept with listed secondary concepts.";
    default:
      return "";
  }
}

function generationMaxTokens(): number {
  const n = parseInt(process.env.GENERATION_MAX_COMPLETION_TOKENS ?? "8192", 10);
  return Number.isFinite(n) && n > 0 ? n : 8192;
}

export async function generateMathQuestionDraft(opts: {
  ctx: GenerationContext;
  problemRequest: ProblemRequest;
  pattern: QuestionPattern;
  rgdMode?: boolean;
  refineContext?: {
    R2Summary: string;
    expertFeedback: string;
    consistencyBlock?: string;
    rgdBlock?: string;
    narrativeBlock?: string;
  };
}): Promise<GeneratedQuestionDraft> {
  const { ctx, problemRequest, pattern, refineContext, rgdMode } = opts;
  let system = rgdMode || problemRequest.rgd?.enabled ? SYSTEM_RGD : SYSTEM_STANDARD;
  if (isNarrativeModeActive(problemRequest)) {
    system += SYSTEM_NARRATIVE_APPENDIX;
  }

  let user = [
    `PROBLEM REQUEST: ${JSON.stringify(problemRequest)}`,
    modeInstructions(problemRequest.generation_mode),
    `PATTERN: ${JSON.stringify(pattern)}`,
    formatMathContext(ctx),
  ].join("\n\n");

  if (refineContext) {
    user += `\n\nSELF-VERIFY: ${refineContext.R2Summary}\nEXPERT FEEDBACK: ${refineContext.expertFeedback}\nImprove the previous attempt.`;
    if (refineContext.consistencyBlock) {
      user += `\n\n${refineContext.consistencyBlock}`;
    }
    if (refineContext.rgdBlock) {
      user += `\n\n${refineContext.rgdBlock}`;
    }
    if (refineContext.narrativeBlock) {
      user += `\n\n${refineContext.narrativeBlock}`;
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
    maxTokens: generationMaxTokens(),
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
    diagram_spec: parsed.diagram_spec,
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

/** @deprecated Use generateMathQuestionDraft */
export const generateQuestionDraft = generateMathQuestionDraft;
