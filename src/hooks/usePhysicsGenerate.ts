"use client";

import type { PhysicsGenerateResponse, PhysicsTeacherForm } from "@/physics/types";
import { useLiveGeneration } from "@/hooks/useLiveGeneration";

export function usePhysicsGenerate() {
  return useLiveGeneration<PhysicsTeacherForm, PhysicsGenerateResponse>({
    endpoint: "/api/physics/generate",
  });
}
