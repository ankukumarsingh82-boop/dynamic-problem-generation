"use client";

import type { TeacherGenerateForm } from "@/generation/types";
import type { MathGenerateResponse } from "@/math/types";
import { useLiveGeneration } from "@/hooks/useLiveGeneration";

export function useGenerateQuestions() {
  return useLiveGeneration<TeacherGenerateForm, MathGenerateResponse>({
    endpoint: "/api/generation/generate",
  });
}
