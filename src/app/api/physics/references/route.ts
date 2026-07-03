import { NextRequest, NextResponse } from "next/server";
import { listLayer1Questions } from "@/lib/physics/layer1";
import type { PhysicsExamTier } from "@/physics/types";

export async function GET(request: NextRequest) {
  const topicSlug = request.nextUrl.searchParams.get("topicSlug") ?? "incline-friction";
  const examTier = (request.nextUrl.searchParams.get("examTier") ?? "JEE_ADVANCED") as PhysicsExamTier;

  const questions = listLayer1Questions({ topicSlug, examTier });

  return NextResponse.json({
    questions: questions.map((q) => ({
      id: q.id,
      body: q.body,
      source: q.source,
      exam_tier: q.exam_tier,
      difficulty: q.difficulty,
      official_answer: q.official_answer,
      tags: q.tags,
    })),
    count: questions.length,
  });
}
