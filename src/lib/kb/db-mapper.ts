import type {
  KbQuestion,
  KbQuestionOption,
  KbQuestionSubPart,
} from "@/lib/kb/client";

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

function asString(v: unknown, fallback = ""): string {
  if (v == null) return fallback;
  return String(v);
}

function asNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseJsonArray<T>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v) as unknown;
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapOptions(raw: unknown): KbQuestionOption[] | undefined {
  const items = parseJsonArray<{ key?: string; text?: string }>(raw);
  const mapped = items
    .filter((o) => o.key && o.text)
    .map((o) => ({ key: String(o.key), text: String(o.text) }));
  return mapped.length ? mapped : undefined;
}

function mapSubQuestions(raw: unknown): KbQuestionSubPart[] | undefined {
  const items = parseJsonArray<Record<string, unknown>>(raw);
  if (!items.length) return undefined;
  return items.map((sq) => ({
    question_id: sq.question_id ? String(sq.question_id) : undefined,
    question_number: sq.question_number ? String(sq.question_number) : undefined,
    question_type: sq.question_type ? String(sq.question_type) : undefined,
    body: sq.body ? String(sq.body) : undefined,
    latex_body: sq.latex_body != null ? String(sq.latex_body) : null,
    options: mapOptions(sq.options),
    correct_option: sq.correct_option != null ? String(sq.correct_option) : null,
    answer: sq.answer != null ? String(sq.answer) : null,
    marks: sq.marks != null ? asNumber(sq.marks) : null,
  }));
}

/** Map a `questions` table row to the API-shaped KbQuestion. */
export function mapQuestionRow(row: Record<string, unknown>): KbQuestion {
  const concepts = parseJsonArray<string>(row.concepts);
  const solutionSteps = parseJsonArray<string>(row.solution_steps);

  return {
    question_id: asString(row.id ?? row.question_id),
    question_number: asString(row.question_number, "0"),
    page_number: asNumber(row.page_number, 1),
    exercise: asString(row.exercise, ""),
    body: asString(row.body),
    latex_body: row.latex_body != null ? asString(row.latex_body) : null,
    image_url: row.image_url != null ? asString(row.image_url) : null,
    question_type: row.question_type ? asString(row.question_type) : undefined,
    difficulty: row.difficulty ? asString(row.difficulty) : undefined,
    concepts: concepts.length ? concepts : undefined,
    options: mapOptions(row.options),
    correct_option: row.correct_option != null ? asString(row.correct_option) : null,
    answer: row.answer != null ? asString(row.answer) : null,
    solution_steps: solutionSteps.length ? solutionSteps : undefined,
    case_passage: row.case_passage != null ? asString(row.case_passage) : null,
    sub_questions: mapSubQuestions(row.sub_questions),
    source_book: row.source_book != null ? asString(row.source_book) : undefined,
    bloom_level: row.bloom_level != null ? asString(row.bloom_level) : undefined,
  };
}

export function activeQuestionFilter(alias = "q"): string {
  return `(${alias}.status IS NULL OR ${alias}.status NOT IN ('deleted', 'rejected'))`;
}
