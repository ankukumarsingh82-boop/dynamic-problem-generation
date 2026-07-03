import { chatCompletion } from "@/lib/ai/chat";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";

const EXPERT_PROMPT = `You evaluate a generated JEE/NCERT mathematics problem and solution.
Check if it meets the problem request and if solution steps/answer are mathematically correct.
If errors found output [[Y]] followed by brief improvement suggestions.
If no errors output only [[N]].

Problem request: {request}
Generated problem and solution:
Q: {body}
Steps: {steps}
Answer: {answer}`;

export async function mathMultiAgentCheck(
  draft: GeneratedQuestionDraft,
  problemRequest: ProblemRequest
): Promise<{ L: 0 | 1; E: string | null }> {
  const curriculumUser = EXPERT_PROMPT.replace("{request}", JSON.stringify(problemRequest))
    .replace("{body}", draft.body)
    .replace("{steps}", draft.solution_steps.join("\n"))
    .replace("{answer}", draft.answer);

  const pedagogyUser = `As a math pedagogy expert, evaluate whether difficulty (${draft.difficulty}) and question type (${draft.question_type}) fit the requested problem.
Requested difficulty: ${problemRequest.difficulty}, requested type: ${problemRequest.question_type}.
Problem: ${draft.body}
${draft.options?.length ? `Options: ${draft.options.map((o) => `${o.key}) ${o.text}`).join("; ")}` : ""}
Output [[N]] if appropriate for the requested level, else [[Y]] with suggestions.`;

  const [a1, a2] = await Promise.all([
    chatCompletion({
      system: "You are a curriculum expert for JEE Advanced and NCERT mathematics.",
      user: curriculumUser,
      temperature: 0,
      maxTokens: 500,
    }),
    chatCompletion({
      system: "You are a mathematics pedagogy expert for Indian competitive exams.",
      user: pedagogyUser,
      temperature: 0,
      maxTokens: 400,
    }),
  ]);

  const fail1 = /\[\[Y\]\]/i.test(a1);
  const fail2 = /\[\[Y\]\]/i.test(a2);
  if (fail1 || fail2) {
    const parts = [fail1 ? a1.replace(/\[\[Y\]\]/i, "").trim() : "", fail2 ? a2.replace(/\[\[Y\]\]/i, "").trim() : ""]
      .filter(Boolean)
      .join(" ");
    return { L: 0, E: parts || "Expert review flagged issues." };
  }
  return { L: 1, E: null };
}
