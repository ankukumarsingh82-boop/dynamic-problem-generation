"use client";

import { useState } from "react";
import type { PhysicsGenerateResponse, PhysicsTeacherForm } from "@/physics/types";

export function usePhysicsGenerate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PhysicsGenerateResponse | null>(null);

  const generate = async (form: PhysicsTeacherForm) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/physics/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as PhysicsGenerateResponse & { error?: string };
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
