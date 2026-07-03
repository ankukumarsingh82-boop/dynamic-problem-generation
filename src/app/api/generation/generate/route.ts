import { NextRequest, NextResponse } from "next/server";
import { generateFromTeacherForm } from "@/generation/orchestrator";
import type { TeacherGenerateForm, UploadedReference } from "@/generation/types";
import { sanitizeRgdConfig } from "@/lib/math/rgd";
import { sanitizeMathTeacherDirective } from "@/lib/math/directive/compiler";
import { listBooksWithChapters } from "@/lib/kb/client";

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
    const uploadedReferences = sanitizeUploadedReferences(body.uploadedReferences);
    const hasUploads = Boolean(uploadedReferences?.length);

    let documentId = body.documentId?.trim() ?? "";
    let chapterNumber =
      body.chapterNumber != null ? Number(body.chapterNumber) : null;

    if (hasUploads && (!documentId || chapterNumber == null || Number.isNaN(chapterNumber))) {
      try {
        const books = await listBooksWithChapters();
        const book = books.find((b) => b.document_id === documentId) ?? books[0];
        if (book) {
          documentId = book.document_id;
          chapterNumber =
            chapterNumber ??
            book.chapters[0]?.chapter_number ??
            1;
        } else {
          documentId = "upload";
          chapterNumber = chapterNumber ?? 1;
        }
      } catch {
        documentId = "upload";
        chapterNumber = chapterNumber ?? 1;
      }
    }

    if (!hasUploads && (!documentId || chapterNumber == null || Number.isNaN(chapterNumber))) {
      return NextResponse.json(
        { error: "documentId and chapterNumber are required" },
        { status: 400 }
      );
    }

    const count = Math.min(20, Math.max(1, body.count ?? 1));

    const form: TeacherGenerateForm = {
      documentId,
      chapterNumber: Number(chapterNumber),
      difficulty: body.difficulty ?? "MEDIUM",
      questionType: body.questionType ?? "all",
      count,
      pinnedReferenceIds: body.pinnedReferenceIds?.slice(0, 3),
      uploadedReferences,
      rgd: sanitizeRgdConfig(body.rgd),
      directive: sanitizeMathTeacherDirective(body.directive),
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
