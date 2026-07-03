import type { ProblemRequest } from "@/generation/types";
import type { MathRgdConfig, ReasoningVariant } from "@/lib/math/rgd/types";

const DEFAULT_MIN = 3;

export function sanitizeRgdConfig(raw?: MathRgdConfig | null): MathRgdConfig | undefined {
  if (!raw?.enabled) return undefined;

  const minScore =
    typeof raw.minScore === "number" ? Math.min(5, Math.max(1, Math.round(raw.minScore))) : DEFAULT_MIN;

  return {
    enabled: true,
    minScore,
    mutations: {
      target: raw.mutations?.target !== false,
      world: raw.mutations?.world !== false,
      constraint: Boolean(raw.mutations?.constraint),
      representation: Boolean(raw.mutations?.representation),
    },
  };
}

export function effectiveMinRgdScore(config: MathRgdConfig): number {
  return config.minScore ?? DEFAULT_MIN;
}

export function applyRgdToProblemRequest(opts: {
  problemRequest: ProblemRequest;
  variant: ReasoningVariant;
  config: MathRgdConfig;
}): ProblemRequest {
  const { problemRequest, variant, config } = opts;
  const blocks = [
    problemRequest.instruction,
    "RGD MODE (Reasoning Graph Diversity): Preserve the SAME underlying mathematical concepts but use a DIFFERENT reasoning chain than the exemplar.",
    `ASSIGNED REASONING TARGET: ${variant.target}`,
    `SUGGESTED PATH (must differ from exemplar): ${variant.path.join(" → ")}`,
    variant.instruction,
  ];

  if (config.mutations?.world) {
    blocks.push(
      "WORLD MUTATION: Change the mathematical setting (e.g. algebra → coordinate geometry, real → integer constraints) while keeping the same concepts."
    );
  }
  if (config.mutations?.constraint) {
    blocks.push(
      "CONSTRAINT MUTATION: Alter constraints (equality → inequality, continuous → integer, finite → infinite domain) to naturally change the derivation."
    );
  }
  if (config.mutations?.representation) {
    blocks.push(
      "REPRESENTATION MUTATION: Use a different representation (algebraic vs geometric vs analytic, Cartesian vs parametric) where helpful."
    );
  }

  blocks.push(
    "Do NOT copy the exemplar solution step sequence. Template mutation (only changing numbers or variable names) is forbidden."
  );

  return {
    ...problemRequest,
    generation_mode: "NOVEL_COMPOSITION",
    rgd: {
      enabled: true,
      min_score: config.minScore ?? DEFAULT_MIN,
      assigned_target: variant.target,
      assigned_path: variant.path,
    },
    instruction: blocks.join(" "),
  };
}

export function describeRgdConfig(config?: MathRgdConfig): string | null {
  if (!config?.enabled) return null;
  return `RGD mode · min score ${config.minScore ?? DEFAULT_MIN}`;
}
