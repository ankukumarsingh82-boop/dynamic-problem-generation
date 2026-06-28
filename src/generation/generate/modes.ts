import type { GenerationMode } from "@/generation/types";

export const GENERATION_MODES: GenerationMode[] = [
  "ISOMORPHIC_VARIANT",
  "MISCONCEPTION_PROBE",
  "DIFFICULTY_SHIFT",
  "NOVEL_COMPOSITION",
];

export function modeLabel(mode: GenerationMode): string {
  return mode.replace(/_/g, " ").toLowerCase();
}
