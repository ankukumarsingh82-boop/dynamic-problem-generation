"use client";

import { useState } from "react";
import type { TeacherGenerateForm } from "@/generation/types";
import type { MathGenerateResponse } from "@/math/types";

export function useGenerateQuestions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MathGenerateResponse | null>(null);

  const generate = async (form: TeacherGenerateForm) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/generation/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as MathGenerateResponse & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return { generate, loading, error, result };
}
