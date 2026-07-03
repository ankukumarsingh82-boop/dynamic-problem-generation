import type { PathAGenerationResult } from "@physgen/layer3-engine/path-a/index";
import type { PhysicsMpgScores, PhysicsProblemRequest } from "@/physics/types";

export function scorePhysicsMpg(opts: {
  candidate: PathAGenerationResult;
  problemRequest: PhysicsProblemRequest;
  C: 0 | 1;
  L: 0 | 1;
}): PhysicsMpgScores {
  const { candidate, C, L } = opts;
  const body = candidate.question_text;
  const steps = candidate.solution_steps;

  const LF = body.length > 40 && body.length < 2000 ? 9 : 7;
  const LC = steps.length >= 2 && C === 1 ? 9 : C === 1 ? 8 : 5;
  const CC = steps.some((s) => s.length > 10) ? 8 : 6;
  const AC = steps.length >= 3 ? 8 : 7;
  const AA = C === 1 ? 10 : 3;
  const KR = opts.problemRequest.knowledge_points.length ? 8 : 6;
  const DA = 8;
  const TA =
    opts.problemRequest.question_format === "mcq"
      ? /\(a\)[\s\S]*\(d\)/i.test(body)
        ? 9
        : 6
      : 8;

  const base = { LF, LC, CC, AC, AA, KR, DA, TA };
  if (L === 0) {
    return { ...base, LC: Math.min(base.LC, 5), AA: Math.min(base.AA, 6) };
  }
  return base;
}

export function mpgAverage(scores: PhysicsMpgScores): number {
  return Object.values(scores).reduce((a, b) => a + b, 0) / Object.values(scores).length;
}

export function shouldAutoApprovePhysics(scores: PhysicsMpgScores): boolean {
  const threshold = parseFloat(process.env.PHYSICS_AUTO_APPROVE_THRESHOLD ?? "8.5");
  return mpgAverage(scores) >= threshold;
}
