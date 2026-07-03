import type { PathAGenerationResult } from "@physgen/layer3-engine/path-a/index";
import {
  isNearDuplicate,
  isNearDuplicateSession,
} from "@/generation/validate/duplicate-check";
import { multiAgentCheck } from "@/generation/validate/multi-agent";
import { scoreMpgDimensions } from "@/generation/validate/mpg-scorer";
import type { GeneratedQuestionDraft, ProblemRequest } from "@/generation/types";
import type {
  PhysicsCognitiveProfile,
  PhysicsProblemRequest,
  PhysicsValidationResult,
} from "@/physics/types";
import { pathACandidateToDraft } from "@/lib/physics/convert";
import { physicsExpertCheck } from "@/lib/physics/validate/experts";
import { runDeterministicPhysicsChecks } from "@/lib/physics/validate/physics-consistency";
import { scorePhysicsMpg, shouldAutoApprovePhysics } from "@/lib/physics/validate/mpg-scorer";
import { physicsSelfPlayCheck } from "@/lib/physics/validate/self-play";
import type { ReferenceSpec } from "@physgen/layer3-engine/path-a/index";

export function routePhysicsValidation(C: 0 | 1, L: 0 | 1, duplicate: boolean): PhysicsValidationResult["route"] {
  if (duplicate) return "ABANDON";
  if (C === 1 && L === 1) return "ACCEPT";
  if (C === 0 && L === 0) return "ABANDON";
  return "REMUTATE";
}

export async function validatePhysicsCandidate(opts: {
  candidate: PathAGenerationResult;
  spec: ReferenceSpec;
  profile: PhysicsCognitiveProfile;
  problemRequest: PhysicsProblemRequest;
  referenceBodies: string[];
  sessionBodies: string[];
  mathProblemRequest?: ProblemRequest;
}): Promise<PhysicsValidationResult> {
  const { candidate, spec, profile, problemRequest, referenceBodies, sessionBodies, mathProblemRequest } =
    opts;

  const duplicate_of_reference =
    isNearDuplicate(candidate.question_text, referenceBodies, 0.92) ||
    isNearDuplicateSession(candidate.question_text, sessionBodies, 0.85);

  const { C, R2 } = physicsSelfPlayCheck(candidate, spec);

  let L: 0 | 1 = 1;
  let E: string | null = null;

  if (mathProblemRequest) {
    const draft = pathACandidateToDraft(candidate, mathProblemRequest);
    const expert = await multiAgentCheck(draft, mathProblemRequest);
    L = expert.L;
    E = expert.E;
  } else {
    const expert = physicsExpertCheck({ candidate, profile, problemRequest });
    L = expert.L;
    E = expert.E;
  }

  if (C === 0) {
    E = [E, `R1/R2 inconsistent: R1="${candidate.answer}" R2="${R2.answer}"`]
      .filter(Boolean)
      .join("; ");
  }
  if (duplicate_of_reference) {
    E = [E, "Too similar to reference or prior session output"].filter(Boolean).join("; ");
  }

  const route = routePhysicsValidation(C, L, duplicate_of_reference);

  const consistencyViolations = runDeterministicPhysicsChecks({
    body: candidate.question_text,
    solution_steps: candidate.solution_steps,
    answer: candidate.answer,
  } as GeneratedQuestionDraft);
  const P: 0 | 1 = consistencyViolations.length === 0 ? 1 : 0;
  if (P === 0) {
    E = [E, ...consistencyViolations.map((v) => v.reason)].filter(Boolean).join("; ");
  }

  let mpg_scores = null;
  if (route === "ACCEPT" && P === 1) {
    if (mathProblemRequest) {
      const draft = pathACandidateToDraft(candidate, mathProblemRequest);
      const scored = await scoreMpgDimensions(draft, mathProblemRequest);
      mpg_scores = scored;
    } else {
      mpg_scores = scorePhysicsMpg({ candidate, problemRequest, C, L });
    }
  }

  return {
    C,
    L,
    P,
    E: E || null,
    R2,
    route: P === 0 ? "CONSISTENCY_REJECT" : route,
    mpg_scores,
    novelty_score: candidate.novelty_score,
    duplicate_of_reference,
    physics_consistency:
      P === 0
        ? {
            pass: false,
            fatal_violations: consistencyViolations,
            warnings: [],
            checklist: {
              internally_consistent: false,
              constraints_realizable: false,
              forces_available: true,
              geometry_valid: true,
              wording_clear: true,
              solvable_without_extra_assumptions: true,
              appropriate_difficulty: true,
              pedagogically_sound: true,
            },
            independent_solve_sketch: "",
          }
        : null,
  };
}

export { shouldAutoApprovePhysics };
