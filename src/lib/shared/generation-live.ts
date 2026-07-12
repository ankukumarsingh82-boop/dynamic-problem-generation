export type GenerationStepStatus = "pending" | "active" | "done" | "error";

export interface GenerationLiveStep {
  id: string;
  label: string;
  detail: string;
}

export const DEFAULT_GENERATION_STEPS: GenerationLiveStep[] = [
  {
    id: "profile",
    label: "Profile references",
    detail: "Reading selected exemplars and building the request",
  },
  {
    id: "generate",
    label: "Generate draft",
    detail: "Creating question, options, answer, and solution",
  },
  {
    id: "verify",
    label: "Run verification",
    detail: "Checking consistency, self-play, and duplicates",
  },
  {
    id: "review",
    label: "Expert review",
    detail: "Final quality gate and refinement before showing results",
  },
];

export const STEP_ADVANCE_MS = 10_000;

export function initialStepStatuses(stepCount = DEFAULT_GENERATION_STEPS.length): GenerationStepStatus[] {
  return Array.from({ length: stepCount }, (_, i) => (i === 0 ? "active" : "pending"));
}

export function advanceStepStatuses(current: GenerationStepStatus[]): GenerationStepStatus[] {
  const activeIdx = current.findIndex((s) => s === "active");
  if (activeIdx < 0 || activeIdx >= current.length - 1) return current;

  return current.map((status, i) => {
    if (i <= activeIdx) return "done";
    if (i === activeIdx + 1) return "active";
    return status;
  });
}

export function completeStepStatuses(stepCount = DEFAULT_GENERATION_STEPS.length): GenerationStepStatus[] {
  return Array.from({ length: stepCount }, () => "done");
}

export function failStepStatuses(current: GenerationStepStatus[]): GenerationStepStatus[] {
  const activeIdx = current.findIndex((s) => s === "active");
  const errorIdx = activeIdx >= 0 ? activeIdx : current.length - 1;

  return current.map((status, i) => {
    if (i < errorIdx) return "done";
    if (i === errorIdx) return "error";
    return status === "done" ? "done" : "pending";
  });
}
