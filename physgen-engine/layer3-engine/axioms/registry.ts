/**
 * Registry of physics axiom references used by templates and verification.
 * Python implementations live in physgen-engine/python/physgen/axioms/
 */

export interface AxiomDefinition {
  id: string;
  name: string;
  domain: string;
  description: string;
  /** Python module path for symbolic implementation */
  python_ref: string;
  variables: string[];
}

export const MECHANICS_AXIOMS: AxiomDefinition[] = [
  {
    id: "newton_second",
    name: "Newton's Second Law",
    domain: "mechanics",
    description: "Sum of forces equals mass times acceleration",
    python_ref: "physgen.axioms.mechanics.newton_second",
    variables: ["F", "m", "a"],
  },
  {
    id: "coulomb_friction",
    name: "Coulomb Friction",
    domain: "mechanics",
    description: "Friction magnitude f = mu * N",
    python_ref: "physgen.axioms.mechanics.coulomb_friction",
    variables: ["f", "mu", "N"],
  },
  {
    id: "vector_decomposition",
    name: "Vector Decomposition",
    domain: "mechanics",
    description: "Resolve vectors into components",
    python_ref: "physgen.axioms.mechanics.vector_decomposition",
    variables: [],
  },
  {
    id: "energy_conservation",
    name: "Mechanical Energy Conservation",
    domain: "mechanics",
    description: "Delta E_mech = 0 for conservative systems",
    python_ref: "physgen.axioms.mechanics.energy_conservation",
    variables: ["E_k", "E_p"],
  },
  {
    id: "kinematics_suvat",
    name: "SUVAT Kinematics",
    domain: "mechanics",
    description: "Constant acceleration kinematic relations",
    python_ref: "physgen.axioms.mechanics.kinematics_suvat",
    variables: ["u", "v", "a", "t", "s"],
  },
];

export const AXIOM_REGISTRY: Record<string, AxiomDefinition> = Object.fromEntries(
  [...MECHANICS_AXIOMS].map((a) => [a.id, a])
);

export function getAxiom(id: string): AxiomDefinition | undefined {
  return AXIOM_REGISTRY[id];
}
