import type { SolveResult } from "./types.js";

export function forwardSolveInclineFriction(params: {
  m: number;
  theta: number;
  mu: number;
  g?: number;
}): SolveResult {
  const g = params.g ?? 9.8;
  const a = g * (Math.sin(params.theta) - params.mu * Math.cos(params.theta));
  if (!Number.isFinite(a)) {
    return { ok: false, values: {}, error: "non-finite acceleration" };
  }
  if (a < 0) {
    return { ok: false, values: {}, error: "negative acceleration — block would not slide down" };
  }
  return { ok: true, values: { a } };
}

export function solveStaticCheck(params: { theta: number; mu_s: number }): SolveResult {
  const tanTheta = Math.tan(params.theta);
  const slides = tanTheta > params.mu_s;
  return {
    ok: true,
    values: { slides: slides ? 1 : 0 },
    answerText: slides ? "Yes, it will slide" : "No, it remains at rest",
  };
}

export function solveCriticalAngle(params: { mu: number }): SolveResult {
  const thetaRad = Math.atan(params.mu);
  const thetaDeg = (thetaRad * 180) / Math.PI;
  return { ok: true, values: { theta_crit_deg: thetaDeg, theta_crit_rad: thetaRad } };
}

export function solveMotionUpHorizontalForce(params: {
  m: number;
  theta: number;
  mu: number;
  F: number;
  g?: number;
}): SolveResult {
  const g = params.g ?? 9.8;
  const { m, theta, mu, F } = params;
  const N = m * g * Math.cos(theta) + F * Math.sin(theta);
  const f = mu * N;
  const a = (F * Math.cos(theta) - m * g * Math.sin(theta) - f) / m;
  if (!Number.isFinite(a)) {
    return { ok: false, values: {}, error: "non-finite acceleration" };
  }
  if (a <= 0) {
    return { ok: false, values: {}, error: "block would not accelerate up the plane" };
  }
  return { ok: true, values: { a } };
}

/** Sample static-check params with ~50% at-rest / ~50% sliding outcomes */
export function sampleStaticCheckParams(): { theta: number; mu_s: number } {
  const mu_s = 0.35 + Math.random() * 0.55;
  const critical = Math.atan(mu_s);
  const atRest = Math.random() < 0.5;
  const theta = atRest
    ? critical * (0.4 + Math.random() * 0.55)
    : critical * (1.02 + Math.random() * 0.35);
  return { theta, mu_s };
}

export function pickQuestionShell(shells: string[], vars: Record<string, string | number>): string {
  const shell = shells[Math.floor(Math.random() * shells.length)] ?? shells[0];
  return shell.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}
