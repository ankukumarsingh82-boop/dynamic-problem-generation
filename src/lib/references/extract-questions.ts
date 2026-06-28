import { chatCompletion, stripJsonFences } from "@/lib/ai/chat";
import { chatVisionCompletion, stripJsonFences as stripVisionFences } from "@/lib/ai/vision";
import type { UploadedReference } from "@/generation/types";
import { profileUploadedQuestions } from "@/generation/analyze/upload-profiler";
import { normalizeExtractedReferences } from "@/lib/references/normalize-mcq";
import { UPLOAD_REFERENCE_PREFIX } from "@/lib/references/uploaded-to-kb";
import { v4 as uuidv4 } from "uuid";

const EXTRACT_SYSTEM = `You extract individual math questions from worksheets or exam pages.
Return ONLY a JSON array (no markdown). Each item:
{
  "question_number": "37",
  "body": "question stem ONLY (no option lines if listed separately)",
  "page_number": 1,
  "question_type": "mcq|short_answer|long_answer|case_study",
  "difficulty": "EASY|MEDIUM|HARD",
  "options": [{"key":"A","text":"..."},{"key":"B","text":"..."},{"key":"C","text":"..."},{"key":"D","text":"..."}]
}
Rules:
- If (A)(B)(C)(D) or A. B. C. D. options exist → question_type MUST be mcq and include all 4 options in the options array
- Put the question stem in body WITHOUT repeating option lines when options are listed separately
- Split numbered items into separate questions
- Preserve LaTeX math notation ($...$)
- Infer difficulty from math complexity, not exam name
- Skip headers and watermarks`;

const MAX_BYTES = parseInt(process.env.REFERENCE_UPLOAD_MAX_BYTES ?? String(10 * 1024 * 1024), 10);
const MAX_PAGES = parseInt(process.env.REFERENCE_UPLOAD_MAX_PAGES ?? "10", 10);
const MAX_QUESTIONS = parseInt(process.env.REFERENCE_UPLOAD_MAX_QUESTIONS ?? "30", 10);

const IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const PDF_MIME = "application/pdf";

type RawExtracted = {
  question_number?: string;
  body?: string;
  page_number?: number;
  question_type?: string;
  difficulty?: string;
  options?: { key: string; text: string }[];
};

function parseExtractedJson(raw: string, sourceFile: string): UploadedReference[] {
  let parsed: RawExtracted[];
  try {
    const json = JSON.parse(stripJsonFences(raw));
    parsed = Array.isArray(json) ? json : [];
  } catch {
    try {
      const json = JSON.parse(stripVisionFences(raw));
      parsed = Array.isArray(json) ? json : [];
    } catch {
      throw new Error("Could not parse extracted questions from the file. Try a clearer image or PDF.");
    }
  }

  return parsed
    .filter((item) => item.body?.trim())
    .slice(0, MAX_QUESTIONS)
    .map((item, index) => ({
      id: `${UPLOAD_REFERENCE_PREFIX}${uuidv4()}`,
      body: item.body!.trim(),
      question_number: String(item.question_number ?? index + 1),
      page_number: item.page_number,
      question_type: item.question_type,
      difficulty: item.difficulty,
      options: item.options,
      source_file: sourceFile,
    }));
}

async function extractFromImage(buffer: Buffer, mimeType: string, sourceFile: string) {
  const base64 = buffer.toString("base64");
  const raw = await chatVisionCompletion({
    system: EXTRACT_SYSTEM,
    userText:
      "Extract every math question from this worksheet image. Return JSON array only.",
    imageBase64: base64,
    mimeType,
  });
  return parseExtractedJson(raw, sourceFile);
}

async function extractFromPdfText(text: string, sourceFile: string) {
  const trimmed = text.trim();
  if (trimmed.length < 20) {
    throw new Error(
      "This PDF has little readable text (it may be scanned). Upload a photo/PNG of the page instead."
    );
  }

  const excerpt = trimmed.slice(0, 12000);
  const raw = await chatCompletion({
    system: EXTRACT_SYSTEM,
    user: `Source file: ${sourceFile}\n\nExtract all math questions from this PDF text:\n\n${excerpt}`,
    temperature: 0.2,
    maxTokens: 4000,
  });
  return parseExtractedJson(raw, sourceFile);
}

async function pdfBufferToText(buffer: Buffer): Promise<string> {
  const pdfParse = (await import("pdf-parse")).default as (
    data: Buffer
  ) => Promise<{ text: string; numpages: number }>;
  const result = await pdfParse(buffer);
  if (result.numpages > MAX_PAGES) {
    throw new Error(`PDF has ${result.numpages} pages. Maximum allowed is ${MAX_PAGES}.`);
  }
  return result.text;
}

export async function extractQuestionsFromUpload(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<UploadedReference[]> {
  if (buffer.length > MAX_BYTES) {
    throw new Error(`File too large. Maximum size is ${Math.round(MAX_BYTES / 1024 / 1024)} MB.`);
  }

  const sourceFile = fileName || "upload";

  if (IMAGE_MIMES.has(mimeType)) {
    const refs = await extractFromImage(buffer, mimeType, sourceFile);
    if (!refs.length) throw new Error("No questions detected in the image.");
    return profileUploadedQuestions(normalizeExtractedReferences(refs));
  }

  if (mimeType === PDF_MIME) {
    const text = await pdfBufferToText(buffer);
    const refs = await extractFromPdfText(text, sourceFile);
    if (!refs.length) throw new Error("No questions detected in the PDF.");
    return profileUploadedQuestions(normalizeExtractedReferences(refs));
  }

  throw new Error("Unsupported file type. Upload PDF, PNG, JPG, or WEBP.");
}

export { MAX_BYTES, MAX_PAGES, MAX_QUESTIONS };
