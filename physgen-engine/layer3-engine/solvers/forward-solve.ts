import type { PPCF } from "../../src/types/ppcf.js";
import {
  forwardSolveInclineFriction,
  solveCriticalAngle,
  solveMotionUpHorizontalForce,
  solveStaticCheck,
} from "./incline-variants.js";
import type { SolveResult } from "./types.js";

export type { SolveResult } from "./types.js";
export {
  forwardSolveInclineFriction,
  solveStaticCheck,
  solveCriticalAngle,
  solveMotionUpHorizontalForce,
  sampleStaticCheckParams,
  pickQuestionShell,
} from "./incline-variants.js";

export function forwardSolve(ppcf: PPCF): SolveResult {
  const get = (sym: string) => ppcf.variables.find((v) => v.symbol === sym)?.value;
  const templateId = ppcf.metadata.template_ids?.[0] ?? "";

  if (templateId.includes("static-check")) {
    const theta = get("theta");
    const mu_s = get("mu_s") ?? get("mu");
    if (theta != null && mu_s != null) return solveStaticCheck({ theta, mu_s });
  }

  if (templateId.includes("critical-angle")) {
    const mu = get("mu");
    if (mu != null) return solveCriticalAngle({ mu });
  }

  if (templateId.includes("motion-up")) {
    const m = get("m");
    const theta = get("theta");
    const mu = get("mu");
    const F = get("F");
    if (m != null && theta != null && mu != null && F != null) {
      return solveMotionUpHorizontalForce({ m, theta, mu, F });
    }
  }

  const m = get("m");
  const theta = get("theta");
  const mu = get("mu");
  const g = get("g");
  if (theta != null && mu != null) {
    return forwardSolveInclineFriction({
      m: m ?? 1,
      theta,
      mu,
      g: g ?? 9.8,
    });
  }

  return { ok: false, values: {}, error: "unsupported PPCF pattern" };
}
