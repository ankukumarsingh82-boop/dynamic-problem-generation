import { NextRequest, NextResponse } from "next/server";
import { generateFromTeacherForm } from "@/generation/orchestrator";
import type { TeacherGenerateForm, UploadedReference } from "@/generation/types";

function sanitizeUploadedReferences(raw: unknown): UploadedReference[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .filter(
      (item): item is UploadedReference =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as UploadedReference).id === "string" &&
        typeof (item as UploadedReference).body === "string" &&
        typeof (item as UploadedReference).question_number === "string" &&
        typeof (item as UploadedReference).source_file === "string"
    )
    .slice(0, 30)
    .map((item) => ({
      ...item,
      body: item.body.slice(0, 4000),
    }));
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<TeacherGenerateForm>;

    if (!body.documentId || body.chapterNumber == null) {
      return NextResponse.json(
        { error: "documentId and chapterNumber are required" },
        { status: 400 }
      );
    }

    const count = Math.min(20, Math.max(1, body.count ?? 1));

    const form: TeacherGenerateForm = {
      documentId: body.documentId,
      chapterNumber: Number(body.chapterNumber),
      difficulty: body.difficulty ?? "MEDIUM",
      questionType: body.questionType ?? "all",
      count,
      pinnedReferenceIds: body.pinnedReferenceIds?.slice(0, 3),
      uploadedReferences: sanitizeUploadedReferences(body.uploadedReferences),
    };

    const result = await generateFromTeacherForm(form);
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/generation/generate failed:", err);
    const message =
      err instanceof Error
        ? err.message
        : typeof err === "string"
          ? err
          : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
