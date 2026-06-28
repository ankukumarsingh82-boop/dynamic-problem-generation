import { chatCompletion } from "@/lib/ai/chat";
import {
  displayQuestionContent,
  type WorksheetQuestionSnapshot,
} from "@/types/worksheet";

function hasAiKey(): boolean {
  return Boolean(
    process.env.AZURE_OPENAI_API_KEY ||
      process.env.OPENAI_API_KEY
  );
}

function mockAiEdit(
  current: WorksheetQuestionSnapshot,
  instruction?: string
): { suggested: WorksheetQuestionSnapshot; rationale: string } {
  const variant = current.body.replace(/\d+/g, (n) => String(Number(n) + 1));
  return {
    suggested: {
      ...current,
      body: variant !== current.body ? variant : `${current.body} (revised)`,
    },
    rationale: instruction
      ? `Mock edit applied for: "${instruction}"`
      : "Mock edit — configure OPENAI_API_KEY for real AI edits",
  };
}

export async function suggestAiEdit(opts: {
  current: WorksheetQuestionSnapshot;
  instruction?: string;
  worksheetTitle?: string;
}): Promise<{ suggested: WorksheetQuestionSnapshot; rationale?: string }> {
  const { current, instruction, worksheetTitle } = opts;

  if (!hasAiKey()) {
    return mockAiEdit(current, instruction);
  }

  const system = `You edit a single NCERT/CBSE math worksheet question.
Return ONLY valid JSON matching this shape:
{
  "body": "string with LaTeX inline math using $...$",
  "options": [{"key":"A","text":"..."}] or null,
  "correctOption": "A" or null,
  "answer": "string",
  "solutionSteps": ["step1"],
  "rationale": "one sentence why you changed it"
}
Keep questionType "${current.questionType}" and marks ${current.marks ?? "unchanged"}.
Do not change the fundamental concept unless the teacher asks.`;

  const user = JSON.stringify({
    worksheetTitle,
    instruction: instruction ?? "Improve clarity; keep same difficulty and type.",
    current: {
      body: current.body,
      questionType: current.questionType,
      options: current.options,
      correctOption: current.correctOption,
      answer: current.answer,
      marks: current.marks,
    },
  });

  try {
    const raw = await chatCompletion({ system, user, temperature: 0.5, maxTokens: 1500 });
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");
    const parsed = JSON.parse(jsonMatch[0]) as {
      body: string;
      options?: { key: string; text: string }[];
      correctOption?: string;
      answer?: string;
      solutionSteps?: string[];
      rationale?: string;
    };

    return {
      suggested: {
        ...current,
        body: parsed.body,
        options: parsed.options ?? current.options,
        correctOption: parsed.correctOption ?? current.correctOption,
        answer: parsed.answer ?? current.answer,
        solutionSteps: parsed.solutionSteps ?? current.solutionSteps,
      },
      rationale: parsed.rationale,
    };
  } catch {
    return mockAiEdit(current, instruction);
  }
}

export { displayQuestionContent };
