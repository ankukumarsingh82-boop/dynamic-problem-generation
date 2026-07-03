export type ReasoningNodeTag =
  | "potential"
  | "gradient"
  | "force"
  | "centripetal"
  | "circular_motion"
  | "velocity"
  | "angular_momentum"
  | "energy"
  | "work_energy"
  | "effective_potential"
  | "oscillation"
  | "period"
  | "frequency"
  | "stability"
  | "equilibrium"
  | "friction"
  | "normal_force"
  | "incline"
  | "acceleration"
  | "torque"
  | "constraint"
  | "escape"
  | "ratio"
  | "comparison"
  | "other";

export interface ReasoningGraph {
  nodes: ReasoningNodeTag[];
  /** Ordered unique reasoning steps detected */
  node_order: ReasoningNodeTag[];
  target: string;
  concepts: string[];
  world_hint?: string;
}

export interface RgdMutationFlags {
  target?: boolean;
  world?: boolean;
  constraint?: boolean;
  representation?: boolean;
}

export interface PhysicsRgdConfig {
  enabled: boolean;
  minScore?: number;
  mutations?: RgdMutationFlags;
}

export interface RgdScores {
  rgd: number;
  cps: number;
  wms: number;
  reference_graph: ReasoningGraph;
  generated_graph: ReasoningGraph;
  assigned_target?: string;
  assigned_path?: string[];
}

export interface ReasoningVariant {
  id: string;
  label: string;
  target: string;
  path: ReasoningNodeTag[];
  world_hint?: string;
  instruction: string;
}
