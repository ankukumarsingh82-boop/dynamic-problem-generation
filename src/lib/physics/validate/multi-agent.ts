import { chatCompletion } from "@/lib/ai/chat";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";

const EXPERT_PROMPT = `You evaluate a generated JEE/INPhO physics problem and solution.
Check if it meets the problem request (topic, format, difficulty) and if solution steps/answer are physically correct.
If errors found output [[Y]] followed by brief improvement suggestions.
If no errors output only [[N]].

Problem request: {request}
Generated problem and solution:
Q: {body}
Steps: {steps}
Answer: {answer}`;

export async function physicsMultiAgentCheck(
  draft: GeneratedQuestionDraft,
  problemRequest: ProblemRequest
): Promise<{ L: 0 | 1; E: string | null }> {
  const curriculumUser = EXPERT_PROMPT.replace("{request}", JSON.stringify(problemRequest))
    .replace("{body}", draft.body)
    .replace("{steps}", draft.solution_steps.join("\n"))
    .replace("{answer}", draft.answer);

  const pedagogyUser = `As a physics pedagogy expert, evaluate whether difficulty (${draft.difficulty}) and question type (${draft.question_type}) fit the requested problem.
Requested difficulty: ${problemRequest.difficulty}, requested type: ${problemRequest.question_type}.
Problem: ${draft.body}
${draft.options?.length ? `Options: ${draft.options.map((o) => `${o.key}) ${o.text}`).join("; ")}` : ""}
Output [[N]] if appropriate for the requested level and format, else [[Y]] with suggestions.`;

  const [a1, a2] = await Promise.all([
    chatCompletion({
      system: "You are a curriculum expert for JEE Advanced and INPhO physics.",
      user: curriculumUser,
      temperature: 0,
      maxTokens: 500,
    }),
    chatCompletion({
      system: "You are a physics pedagogy expert for Indian competitive exams.",
      user: pedagogyUser,
      temperature: 0,
      maxTokens: 500,
    }),
  ]);

  const adjudication = await chatCompletion({
    system: `Synthesize expert reviews. If both agree no issues, output [[N]].
If any issues, output [[Y]] and concise combined feedback.`,
    user: `Expert A (curriculum): ${a1}\nExpert B (pedagogy): ${a2}\nRequest: ${problemRequest.instruction}`,
    temperature: 0,
    maxTokens: 600,
  });

  const fail = adjudication.includes("[[Y]]") || a1.includes("[[Y]]") || a2.includes("[[Y]]");
  const feedback = fail
    ? [a1.replace("[[Y]]", "").replace("[[N]]", ""), a2.replace("[[Y]]", "").replace("[[N]]", ""), adjudication]
        .join(" ")
        .trim() || adjudication
    : null;

  return { L: fail ? 0 : 1, E: feedback };
}
