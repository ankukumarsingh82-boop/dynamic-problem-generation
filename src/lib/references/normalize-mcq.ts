import type { QuestionOption, UploadedReference } from "@/generation/types";

const MCQ_BODY_RE =
  /(?:\([A-D]\)|\b[A-D][.)]\s|^\s*[A-D]\s*[.)])/im;

export function detectMcqOptionsFromBody(body: string): QuestionOption[] {
  const options: QuestionOption[] = [];
  const re = /\(([A-D])\)\s*([^\n(]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    const key = m[1];
    const text = m[2].trim();
    if (!options.some((o) => o.key === key)) {
      options.push({ key, text: text.slice(0, 500) });
    }
  }
  if (options.length >= 4) return options.slice(0, 4);

  const re2 = /\b([A-D])[.)]\s+([^\n]+)/g;
  while ((m = re2.exec(body)) !== null) {
    const key = m[1];
    const text = m[2].trim();
    if (!options.some((o) => o.key === key)) {
      options.push({ key, text: text.slice(0, 500) });
    }
  }
  return options.slice(0, 4);
}

/** True when ref has MCQ structure (4 options or clear A–D pattern). */
export function isMcqStructure(ref: Pick<UploadedReference, "body" | "options" | "question_type">): boolean {
  if (ref.question_type === "mcq") return true;
  const opts = ref.options?.length ? ref.options : detectMcqOptionsFromBody(ref.body);
  return opts.length >= 4 || MCQ_BODY_RE.test(ref.body);
}

export function resolveMcqOptions(ref: UploadedReference): QuestionOption[] {
  if (ref.options?.length && ref.options.length >= 4) return ref.options.slice(0, 4);
  return detectMcqOptionsFromBody(ref.body).slice(0, 4);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** After vision/PDF extract — enforce MCQ typing when options exist. */
export function normalizeExtractedReference(ref: UploadedReference): UploadedReference {
  const options = resolveMcqOptions(ref);
  const mcq = options.length >= 4;

  let body = ref.body.trim();
  if (mcq && options.length >= 4) {
    for (const o of options) {
      const prefix = o.text.slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (prefix.length > 5) {
        body = body.replace(new RegExp(`\\(${o.key}\\)\\s*${prefix}`, "i"), "");
      }
    }
    const stripped = body.replace(/\s*\([A-D]\)[^\n]*/g, "").trim();
    if (stripped.length >= 30) body = stripped;
  }

  return {
    ...ref,
    body,
    question_type: mcq ? "mcq" : ref.question_type ?? "short_answer",
    options: mcq ? options : ref.options,
  };
}

export function normalizeExtractedReferences(refs: UploadedReference[]): UploadedReference[] {
  return refs.map(normalizeExtractedReference);
}

/** Optional UI label parsed from filename — never used for generation. */
export function parseSourceLabel(sourceFile: string): string | undefined {
  const name = sourceFile.replace(/\.[^.]+$/, "");
  const jee = name.match(/jee[\s_-]*(?:advanced|adv)?[\s_-]*(\d{4})?/i);
  if (jee) {
    return jee[1] ? `JEE Advanced ${jee[1]}` : "JEE Advanced";
  }
  const iit = name.match(/iit[\s_-]*(jee)?[\s_-]*(\d{4})?/i);
  if (iit) {
    return iit[2] ? `IIT-JEE ${iit[2]}` : "IIT-JEE";
  }
  const ncert = name.match(/ncert|class[\s_-]*(\d+)/i);
  if (ncert) {
    return ncert[1] ? `NCERT Class ${ncert[1]}` : "NCERT";
  }
  return undefined;
}

/** Infer difficulty from math structure, not exam name. */
export function inferDifficultyFromMath(body: string): "EASY" | "MEDIUM" | "HARD" {
  const hard =
    /\\int|\\lim|matrix|determinant|complex|i\s*\\sqrt|partial|derivative|logarithm|exponential|polynomial.*degree|roots.*of.*unity/i.test(
      body
    );
  if (hard) return "HARD";

  const medium =
    /\\sec|\\tan|\\sin|\\cos|quadratic|identity|theorem|prove|equation.*in/i.test(body);
  if (medium) return "MEDIUM";

  return "EASY";
}
