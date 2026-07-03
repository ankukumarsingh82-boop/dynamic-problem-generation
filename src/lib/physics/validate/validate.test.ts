import { describe, it, expect } from "vitest";
import { centralForceReferenceSpec } from "@physgen/layer3-engine/path-a/families/central-force-harmonic";
import { generateFromReferenceSpec } from "@physgen/layer3-engine/path-a/generate";
import { layer1ToReferenceSpec } from "@physgen/layer3-engine/path-a/index";
import { physicsSelfPlayCheck } from "@/lib/physics/validate/self-play";
import { validatePhysicsCandidate } from "@/lib/physics/validate/router";
import { buildPhysicsCognitiveProfile } from "@/lib/physics/cognitive/profile";
import { buildPhysicsProblemRequest } from "@/lib/physics/cognitive/problem-request";

const JEE_CENTRAL = `The potential energy of a particle of mass m at a distance r from a fixed point O is given by U(r) = kr^2/2. This particle is moving in a circular orbit of radius R about O. If v is the speed and L is the magnitude of its angular momentum about O, which of the following statements is (are) true?`;

describe("physics validation pipeline", () => {
  it("symbolic R2 matches R1 for central force", () => {
    const spec = centralForceReferenceSpec("u1", JEE_CENTRAL, "upload", "JEE_ADVANCED");
    const candidate = generateFromReferenceSpec({
      spec,
      reference_id: "u1",
      reference_text: JEE_CENTRAL,
      reference_answer: "B and C",
    });
    expect(candidate).not.toBeNull();
    const { C } = physicsSelfPlayCheck(candidate!, spec);
    expect(C).toBe(1);
  });

  it("full validate accepts central force candidate", async () => {
    const spec = centralForceReferenceSpec("u1", JEE_CENTRAL, "upload", "JEE_ADVANCED");
    const ref = {
      id: "u1",
      label: "upload",
      source: "upload" as const,
      body: JEE_CENTRAL,
    };
    const profile = buildPhysicsCognitiveProfile({
      spec,
      ref,
      form: {
        examTier: "JEE_ADVANCED",
        topicSlug: "incline-friction",
        difficulty: "medium",
        count: 1,
      },
    });
    const problemRequest = buildPhysicsProblemRequest({
      profile,
      form: {
        examTier: "JEE_ADVANCED",
        topicSlug: "incline-friction",
        difficulty: "medium",
        count: 1,
      },
      ref,
    });
    const candidate = generateFromReferenceSpec({
      spec,
      reference_id: "u1",
      reference_text: JEE_CENTRAL,
      reference_answer: "B and C",
    })!;
    const validation = await validatePhysicsCandidate({
      candidate,
      spec,
      profile,
      problemRequest,
      referenceBodies: [JEE_CENTRAL],
      sessionBodies: [],
    });
    expect(validation.route).toBe("ACCEPT");
    expect(validation.C).toBe(1);
    expect(validation.L).toBe(1);
    expect(validation.mpg_scores?.AA).toBe(10);
  });

  it("accepts incline min-angle Path A candidate (no math expert)", async () => {
    const body =
      "Find the minimum angle for a block with μ = 0.3 to start sliding down an incline.";
    const spec = layer1ToReferenceSpec({
      id: "jee-main-2022-q15",
      source: "JEE Main 2022",
      exam_tier: "JEE_MAIN",
      topic: "mechanics",
      subtopic: "inclined_plane_friction",
      body,
      given: { mu: 0.3, g_m_s2: 9.8 },
      official_answer: "16.7°",
      computed_answer: "16.7",
      solution_steps: [],
    });
    const ref = {
      id: "jee-main-2022-q15",
      label: "JEE Main 2022",
      source: "layer1" as const,
      body,
    };
    const form = {
      examTier: "JEE_MAIN" as const,
      topicSlug: "incline-friction",
      difficulty: "medium" as const,
      count: 1,
    };
    const profile = buildPhysicsCognitiveProfile({ spec, ref, form });
    const problemRequest = buildPhysicsProblemRequest({ profile, form, ref });
    const candidate = generateFromReferenceSpec({
      spec,
      reference_id: ref.id,
      reference_text: body,
      reference_answer: "16.7°",
    })!;
    const validation = await validatePhysicsCandidate({
      candidate,
      spec,
      profile,
      problemRequest,
      referenceBodies: [body],
      sessionBodies: [],
    });
    expect(validation.route).toBe("ACCEPT");
    expect(validation.C).toBe(1);
    expect(validation.L).toBe(1);
  });
});
