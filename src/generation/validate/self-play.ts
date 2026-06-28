import { chatCompletion } from "@/lib/ai/chat";
import type { GeneratedQuestionDraft } from "@/generation/types";

const CONSISTENCY_PROMPT = `You receive two solution approaches for the same math problem.
If reasoning and final answers are fundamentally consistent, output only [[N]].
If there are significant differences, output only [[Y]].

Problem: {Q}
Solution A: {R1}
Solution B: {R2}`;

export async function selfPlayCheck(
  draft: GeneratedQuestionDraft
): Promise<{ C: 0 | 1; R2: { steps: string[]; answer: string } }> {
  const Q = draft.body;

  const solveSystem = `Solve this math problem step by step. Return JSON: {"solution_steps":["..."], "answer":"\\\\boxed{...}"}`;
  const solveRaw = await chatCompletion({
    system: solveSystem,
    user: Q,
    temperature: 0,
    maxTokens: 1500,
  });

  let R2: { steps: string[]; answer: string };
  try {
    const parsed = JSON.parse(solveRaw.replace(/```json|```/g, "").trim()) as {
      solution_steps?: string[];
      answer?: string;
    };
    R2 = {
      steps: parsed.solution_steps ?? [solveRaw],
      answer: parsed.answer ?? "",
    };
  } catch {
    R2 = { steps: [solveRaw], answer: solveRaw.slice(-80) };
  }

  const R1Text = [...draft.solution_steps, draft.answer].join("\n");
  const R2Text = [...R2.steps, R2.answer].join("\n");

  const verdict = await chatCompletion({
    system: "You compare math solutions. Output only [[Y]] or [[N]].",
    user: CONSISTENCY_PROMPT.replace("{Q}", Q).replace("{R1}", R1Text).replace("{R2}", R2Text),
    temperature: 0,
    maxTokens: 20,
  });

  const inconsistent = verdict.includes("[[Y]]");
  return { C: inconsistent ? 0 : 1, R2 };
}
