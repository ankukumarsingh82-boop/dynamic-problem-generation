import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import { chatVisionCompletion } from "@/lib/ai/vision";
import type { UploadedReference } from "@/generation/types";
import { profileUploadedQuestions } from "@/generation/analyze/upload-profiler";
import { normalizeExtractedReferences } from "@/lib/references/normalize-mcq";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";
import { v4 as uuidv4 } from "uuid";

export type ExtractSubject = "math" | "physics";

const EXTRACT_SCHEMA = `{
  "question_number": "37",
  "body": "question stem ONLY (no option lines if listed separately)",
  "page_number": 1,
  "question_type": "mcq|short_answer|long_answer|case_study",
  "difficulty": "EASY|MEDIUM|HARD",
  "options": [{"key":"A","text":"..."},{"key":"B","text":"..."},{"key":"C","text":"..."},{"key":"D","text":"..."}]
}`;

const EXTRACT_SYSTEM_MATH = `You extract individual math questions from worksheets or exam pages.
Return ONLY a JSON array (no markdown). Each item:
${EXTRACT_SCHEMA}
Rules:
- If (A)(B)(C)(D) or A. B. C. D. options exist → question_type MUST be mcq and include all 4 options in the options array
- Put the question stem in body WITHOUT repeating option lines when options are listed separately
- Split numbered items into separate questions
- Preserve LaTeX math notation ($...$)
- Infer difficulty from math complexity, not exam name
- Skip headers and watermarks`;

const EXTRACT_SYSTEM_PHYSICS = `You extract individual physics questions from worksheets or exam pages (JEE, INPhO, NCERT, etc.).
Return ONLY a JSON array (no markdown). Each item:
${EXTRACT_SCHEMA}
Rules:
- Include mechanics, kinematics, forces, friction, inclines, projectiles, circuits, optics, etc.
- Use "body" for the full question stem (required field)
- If (A)(B)(C)(D) options exist → question_type MUST be mcq with all options
- Split numbered items (Q1, Q2, 1., 2., etc.) into separate questions
- Preserve units, symbols, and LaTeX ($...$)
- Infer difficulty from physics reasoning depth, not exam name
- Skip headers, watermarks, and answer keys`;

const MAX_BYTES = parseInt(process.env.REFERENCE_UPLOAD_MAX_BYTES ?? String(4 * 1024 * 1024), 10);
const MAX_PAGES = parseInt(process.env.REFERENCE_UPLOAD_MAX_PAGES ?? "10", 10);
const MAX_QUESTIONS = parseInt(process.env.REFERENCE_UPLOAD_MAX_QUESTIONS ?? "30", 10);

const IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const PDF_MIME = "application/pdf";

type RawExtracted = {
  question_number?: string | number;
  body?: string;
  stem?: string;
  question?: string;
  text?: string;
  page_number?: number;
  question_type?: string;
  difficulty?: string;
  options?: { key: string; text: string }[];
};

function extractSystem(subject: ExtractSubject): string {
  return subject === "physics" ? EXTRACT_SYSTEM_PHYSICS : EXTRACT_SYSTEM_MATH;
}

function extractUserPrompt(subject: ExtractSubject, sourceFile: string, text?: string): string {
  const kind = subject === "physics" ? "physics" : "math";
  if (text) {
    return `Source file: ${sourceFile}\n\nExtract all ${kind} questions from this PDF text:\n\n${text}`;
  }
  return `Extract every ${kind} question from this worksheet image. Return JSON array only.`;
}

function stripFences(raw: string): string {
  return stripJsonFences(raw.trim());
}

function unwrapExtractedArray(json: unknown): RawExtracted[] {
  if (Array.isArray(json)) return json as RawExtracted[];
  if (json && typeof json === "object") {
    const obj = json as Record<string, unknown>;
    for (const key of ["questions", "items", "data", "results"]) {
      if (Array.isArray(obj[key])) return obj[key] as RawExtracted[];
    }
    if (typeof obj.body === "string" || typeof obj.stem === "string" || typeof obj.question === "string") {
      return [obj as RawExtracted];
    }
  }
  return [];
}

function bodyFromItem(item: RawExtracted): string {
  return (item.body ?? item.stem ?? item.question ?? item.text ?? "").trim();
}

function parseExtractedJson(raw: string, sourceFile: string): UploadedReference[] {
  if (!raw.trim()) {
    throw new Error("AI returned an empty response. Try a clearer image or PDF.");
  }

  let parsed: RawExtracted[] = [];
  const attempts = [stripFences(raw), raw.trim()];

  for (const attempt of attempts) {
    try {
      parsed = unwrapExtractedArray(JSON.parse(attempt));
      if (parsed.length) break;
    } catch {
      // try next
    }
  }

  if (!parsed.length) {
    const snippet = raw.slice(0, 200).replace(/\s+/g, " ");
    throw new Error(
      `Could not parse extracted questions from the file. Try a clearer image or PDF.${snippet ? ` (AI preview: ${snippet}…)` : ""}`
    );
  }

  return parsed
    .map((item) => ({ ...item, body: bodyFromItem(item) }))
    .filter((item) => item.body.length > 10)
    .slice(0, MAX_QUESTIONS)
    .map((item, index) => ({
      id: `${UPLOAD_REFERENCE_PREFIX}${uuidv4()}`,
      body: item.body,
      question_number: String(item.question_number ?? index + 1),
      page_number: item.page_number,
      question_type: item.question_type ?? "short_answer",
      difficulty: item.difficulty ?? "MEDIUM",
      options: item.options,
      source_file: sourceFile,
    }));
}

async function extractFromImage(
  buffer: Buffer,
  mimeType: string,
  sourceFile: string,
  subject: ExtractSubject
) {
  const base64 = buffer.toString("base64");
  const raw = await chatVisionCompletion({
    system: extractSystem(subject),
    userText: extractUserPrompt(subject, sourceFile),
    imageBase64: base64,
    mimeType,
  });
  return parseExtractedJson(raw, sourceFile);
}

async function extractFromPdfText(text: string, sourceFile: string, subject: ExtractSubject) {
  const trimmed = text.trim();
  if (trimmed.length < 20) {
    throw new Error(
      "This PDF has little readable text (it may be scanned). Upload a photo/PNG of the page instead."
    );
  }

  const excerpt = trimmed.slice(0, 12000);
  const raw = await chatCompletion({
    system: extractSystem(subject),
    user: extractUserPrompt(subject, sourceFile, excerpt),
    temperature: 0.2,
    maxTokens: 4000,
  });
  return parseExtractedJson(raw, sourceFile);
}

async function pdfBufferToText(buffer: Buffer): Promise<string> {
  try {
    const pdfParse = (await import("pdf-parse")).default as (
      data: Buffer
    ) => Promise<{ text: string; numpages: number }>;
    const result = await pdfParse(buffer);
    if (result.numpages > MAX_PAGES) {
      throw new Error(`PDF has ${result.numpages} pages. Maximum allowed is ${MAX_PAGES}.`);
    }
    return result.text;
  } catch (err) {
    if (err instanceof Error && err.message.includes("pages")) throw err;
    const detail = err instanceof Error ? err.message : "unknown error";
    throw new Error(
      `Could not read this PDF (${detail}). Try uploading a PNG/JPG photo of the page instead.`
    );
  }
}

async function finalizeReferences(
  refs: UploadedReference[],
  subject: ExtractSubject
): Promise<UploadedReference[]> {
  const normalized = normalizeExtractedReferences(refs);
  return profileUploadedQuestions(normalized, {
    subject: subject === "physics" ? "physics" : "math",
  });
}

export async function extractQuestionsFromUpload(
  buffer: Buffer,
  mimeType: string,
  fileName: string,
  opts?: { subject?: ExtractSubject }
): Promise<UploadedReference[]> {
  const subject = opts?.subject ?? "math";

  if (buffer.length > MAX_BYTES) {
    throw new Error(`File too large. Maximum size is ${Math.round(MAX_BYTES / 1024 / 1024)} MB.`);
  }

  const sourceFile = fileName || "upload";

  if (IMAGE_MIMES.has(mimeType)) {
    const refs = await extractFromImage(buffer, mimeType, sourceFile, subject);
    if (!refs.length) {
      throw new Error(
        "No questions detected in the image. Use a clear photo with readable question text."
      );
    }
    return finalizeReferences(refs, subject);
  }

  if (mimeType === PDF_MIME) {
    const text = await pdfBufferToText(buffer);
    const refs = await extractFromPdfText(text, sourceFile, subject);
    if (!refs.length) {
      throw new Error("No questions detected in the PDF. The file may be scanned — try a photo instead.");
    }
    return finalizeReferences(refs, subject);
  }

  throw new Error(
    "Unsupported file type. Upload PDF, PNG, JPG, or WEBP (not HEIC — export as JPG from Photos first)."
  );
}

export { MAX_BYTES, MAX_PAGES, MAX_QUESTIONS };
