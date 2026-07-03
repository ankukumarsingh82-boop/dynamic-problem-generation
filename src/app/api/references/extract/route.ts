import { NextRequest, NextResponse } from "next/server";
import {
  extractQuestionsFromUpload,
  MAX_BYTES,
  type ExtractSubject,
} from "@/lib/references/extract-questions";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (err) {
      console.error("formData parse failed:", err);
      return NextResponse.json(
        {
          error:
            "Upload body too large or unreadable. Use a photo under 3.5 MB or a PDF under 10 MB.",
        },
        { status: 413 }
      );
    }

    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "file is required" }, { status: 400 });
    }

    const subjectRaw = formData.get("subject");
    const subject: ExtractSubject =
      subjectRaw === "physics" ? "physics" : "math";

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > MAX_BYTES) {
      return NextResponse.json(
        {
          error: `File too large (${(buffer.length / 1024 / 1024).toFixed(1)} MB). Maximum is ${Math.round(MAX_BYTES / 1024 / 1024)} MB.`,
        },
        { status: 413 }
      );
    }

    const mimeType = file.type || inferMime(file.name);
    const references = await extractQuestionsFromUpload(buffer, mimeType, file.name, {
      subject,
    });

    return NextResponse.json({
      references,
      source_file: file.name,
      count: references.length,
    });
  } catch (err) {
    console.error("POST /api/references/extract failed:", err);
    const message = err instanceof Error ? err.message : "Extraction failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

function inferMime(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".heic") || lower.endsWith(".heif")) return "image/heic";
  return "application/octet-stream";
}
