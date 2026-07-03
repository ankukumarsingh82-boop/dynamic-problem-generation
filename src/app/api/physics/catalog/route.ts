import { NextRequest, NextResponse } from "next/server";
import { PHYSICS_EXAM_TIERS, PHYSICS_TOPICS } from "@/physics/types";

export async function GET() {
  return NextResponse.json({
    topics: PHYSICS_TOPICS,
    examTiers: PHYSICS_EXAM_TIERS,
  });
}
