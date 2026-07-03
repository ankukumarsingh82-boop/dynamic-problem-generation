import { NextRequest, NextResponse } from "next/server";
import { generatePhysicsFromTeacherForm } from "@/lib/physics/orchestrator";
import { sanitizeTeacherDirective } from "@/lib/physics/directive/compiler";
import { sanitizeRgdConfig } from "@/lib/physics/rgd";
import type { PhysicsDifficulty, PhysicsExamTier, PhysicsTeacherForm } from "@/physics/types";
import type { UploadedReference } from "@/generation/types";

function sanitizeUploads(raw: unknown): UploadedReference[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw
    .filter(
      (item): item is UploadedReference =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as UploadedReference).id === "string" &&
        typeof (item as UploadedReference).body === "string"
    )
    .slice(0, 30);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<PhysicsTeacherForm>;

    if (!body.topicSlug) {
      return NextResponse.json({ error: "topicSlug is required" }, { status: 400 });
    }

    const form: PhysicsTeacherForm = {
      examTier: (body.examTier ?? "JEE_ADVANCED") as PhysicsExamTier,
      topicSlug: body.topicSlug,
      difficulty: (body.difficulty ?? "medium") as PhysicsDifficulty,
      count: Math.min(20, Math.max(1, body.count ?? 1)),
      pinnedReferenceIds: body.pinnedReferenceIds?.slice(0, 3),
      uploadedReferences: sanitizeUploads(body.uploadedReferences),
      directive: sanitizeTeacherDirective(body.directive),
      rgd: sanitizeRgdConfig(body.rgd),
    };

    const result = await generatePhysicsFromTeacherForm(form);
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/physics/generate failed:", err);
    const message = err instanceof Error ? err.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
