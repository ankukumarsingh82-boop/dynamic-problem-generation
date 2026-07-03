import type { ReasoningTemplate } from "../../src/types/ppcf.js";

export interface SampledParameters {
  [name: string]: number;
}

/**
 * Sample numeric parameters within template slot ranges.
 * MVP: uniform random. Production: CSP/SMT with uniqueness constraints.
 */
export function sampleParameters(template: ReasoningTemplate): SampledParameters {
  const out: SampledParameters = {};
  for (const slot of template.parameter_slots ?? []) {
    const { min, max } = slot.range;
    out[slot.name] = min + Math.random() * (max - min);
  }
  return out;
}

export function validatePhysicalConstraints(
  params: SampledParameters,
  constraints: string[]
): boolean {
  for (const c of constraints) {
    if (c.includes(">= 0") && c.startsWith("a")) {
      const a = params.a;
      if (a !== undefined && a < 0) return false;
    }
    if (c.includes("mu >= 0") && params.mu !== undefined && params.mu < 0) return false;
  }
  return true;
}
