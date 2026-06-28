import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import type { GeneratedQuestionDraft, MpgDimensionScores, ProblemRequest } from "@/generation/types";

const EVAL_PROMPT = `Score the generated math problem 1-10 on each dimension. Return JSON only:
{"LF":n,"LC":n,"CC":n,"AC":n,"AA":n,"KR":n,"DA":n,"TA":n}

Dimensions: language fluency, logical correctness, content completeness, analysis completeness, answer accuracy, knowledge relevance, difficulty appropriateness, type adaptability.

Problem request: {request}
Generated:
Q: {body}
Steps: {steps}
Answer: {answer}`;

export async function scoreMpgDimensions(
  draft: GeneratedQuestionDraft,
  problemRequest: ProblemRequest
): Promise<MpgDimensionScores> {
  try {
    const raw = await chatCompletion({
      system: "You are an impartial math problem quality judge.",
      user: EVAL_PROMPT.replace("{request}", problemRequest.instruction)
        .replace("{body}", draft.body)
        .replace("{steps}", draft.solution_steps.join("\n"))
        .replace("{answer}", draft.answer),
      temperature: 0,
      maxTokens: 200,
    });
    const scores = JSON.parse(stripJsonFences(raw)) as MpgDimensionScores;
    return normalizeScores(scores);
  } catch {
    return { LF: 7, LC: 7, CC: 7, AC: 7, AA: 7, KR: 7, DA: 7, TA: 7 };
  }
}

function normalizeScores(s: Partial<MpgDimensionScores>): MpgDimensionScores {
  const clamp = (n: number | undefined) => Math.min(10, Math.max(1, n ?? 7));
  return {
    LF: clamp(s.LF),
    LC: clamp(s.LC),
    CC: clamp(s.CC),
    AC: clamp(s.AC),
    AA: clamp(s.AA),
    KR: clamp(s.KR),
    DA: clamp(s.DA),
    TA: clamp(s.TA),
  };
}

export function mpgAverage(scores: MpgDimensionScores): number {
  const vals = Object.values(scores);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function shouldAutoApprove(scores: MpgDimensionScores): boolean {
  const threshold = parseFloat(process.env.GENERATION_AUTO_APPROVE_THRESHOLD ?? "8.5");
  return mpgAverage(scores) >= threshold;
}
