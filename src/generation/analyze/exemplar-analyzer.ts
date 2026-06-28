import type { KbQuestionEnriched, QuestionPattern } from "@/generation/types";

const ALWAYS_SOMETIMES =
  /always true|sometimes true|never true|always\s*,\s*sometimes/i;

export function analyzeExemplar(question: KbQuestionEnriched): QuestionPattern {
  const body = question.body.toLowerCase();
  let structure: QuestionPattern["structure"] = "compute";

  if (question.question_type === "mcq" || (question.options?.length ?? 0) >= 4) {
    structure = "compute";
  } else if (question.question_type === "case_study") structure = "case_study";
  else if (ALWAYS_SOMETIMES.test(body)) structure = "always_sometimes_never";
  else if (/prove|show that|justify/i.test(body)) structure = "prove";
  else if (/construct|draw|plot/i.test(body)) structure = "construct";
  else if (/explore|try|investigate|observe/i.test(body)) structure = "explore";

  const variables: string[] = [];
  if (/\d+/.test(body)) variables.push("numeric_values");
  if (/consecutive|pair|two numbers/i.test(body)) variables.push("number_pairs");
  if (/divisible|remainder|factor/i.test(body)) variables.push("divisibility_context");

  return {
    structure,
    cognitiveMove: inferCognitiveMove(body, structure),
    variables,
    constraints: ["preserve_curriculum_concept", "match_question_structure"],
    misconceptionTargets: question.concepts?.slice(0, 2) ?? [],
    requiresDiagram: Boolean(question.body.match(/diagram|figure|draw/i)),
  };
}

function inferCognitiveMove(body: string, structure: QuestionPattern["structure"]): string {
  if (structure === "always_sometimes_never") return "classify_statement_truth";
  if (/without calculating|without dividing/i.test(body)) return "apply_rule_without_full_calculation";
  if (/divisible|remainder/i.test(body)) return "test_divisibility_or_remainder";
  return "apply_concept_in_new_instance";
}

export function analyzeExemplars(questions: KbQuestionEnriched[]): QuestionPattern {
  if (!questions.length) {
    return {
      structure: "compute",
      cognitiveMove: "apply_concept_in_new_instance",
      variables: ["numeric_values"],
      constraints: ["preserve_curriculum_concept"],
      misconceptionTargets: [],
      requiresDiagram: false,
    };
  }
  return analyzeExemplar(questions[0]);
}
