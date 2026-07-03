export type NarrativeTopicId =
  | "complex_numbers"
  | "coordinate_geometry"
  | "probability"
  | "sequences"
  | "functions"
  | "matrices_applied"
  | "calculus"
  | "vectors_3d"
  | "general_applied";

export interface NarrativeTopicEntry {
  id: NarrativeTopicId;
  label: string;
  contexts: string[];
  exampleStem: string;
  variableIntro: string;
}

export const NARRATIVE_FORBIDDEN_PATTERNS: RegExp[] = [
  /\bAlice\b/i,
  /\bBob\b/i,
  /\btwo students\b/i,
  /\ba student (observes|notices|studies)\b/i,
  /\bstudents (are|were) studying\b/i,
  /\ba scientist is studying\b/i,
  /\brandomly (walking|chosen)\b/i,
];

export const NARRATIVE_LIBRARY: Record<NarrativeTopicId, NarrativeTopicEntry> = {
  complex_numbers: {
    id: "complex_numbers",
    label: "Complex numbers",
    contexts: [
      "radio transmitters and wireless towers",
      "GPS receivers and navigation beacons",
      "drone navigation and surveying",
      "communication tower triangulation",
    ],
    variableIntro:
      "Introduce complex variables as positions in the plane (tower locations, receiver points, drone coordinates).",
    exampleStem:
      "Two communication towers are located at complex points $z_1$ and $z_2$. A drone adjusts its position so that its distance from the first tower is three times its distance from the second. Determine the area enclosed by the possible positions of the drone.",
  },
  coordinate_geometry: {
    id: "coordinate_geometry",
    label: "Coordinate geometry",
    contexts: [
      "land surveying and boundary mapping",
      "park layout and road planning",
      "navigation charts and map coordinates",
      "urban planning grids",
    ],
    variableIntro:
      "Define points, lines, and curves as objects in a map or survey (vertices, road edges, boundary loci).",
    exampleStem:
      "A rectangular park has corners at surveyed coordinates. A walking path must stay equidistant from two fixed landmarks. Find the equation of the path and the area it bounds within the park.",
  },
  probability: {
    id: "probability",
    label: "Probability",
    contexts: [
      "quality control and manufacturing inspection",
      "reliability testing",
      "card games and dice experiments",
      "clinical trial sampling",
    ],
    variableIntro:
      "Define the sample space from the physical process (defective units, outcomes of draws, test results).",
    exampleStem:
      "A factory inspects items from a production line where each unit is independently defective with a known probability. From a random sample of ten units, find the probability that exactly three are defective.",
  },
  sequences: {
    id: "sequences",
    label: "Sequences & series",
    contexts: [
      "population growth models",
      "investment compounding schedules",
      "production quotas over periods",
      "depreciation schedules",
    ],
    variableIntro:
      "Define sequence terms from the process (population each year, balance each month, output each shift).",
    exampleStem:
      "A town's population grows by a fixed percentage each year, starting from a census count. After how many years will the population exceed a given threshold?",
  },
  functions: {
    id: "functions",
    label: "Functions",
    contexts: [
      "signal encoding and decoding",
      "routing and network flow",
      "machine input–output transformations",
      "temperature or pressure response curves",
    ],
    variableIntro:
      "Define the function as a rule governing the system (encoding map, response curve, transformation).",
    exampleStem:
      "A sensor output voltage $V(t)$ is related to temperature by a given function. Determine when the output crosses a safety threshold and the rate of change at that instant.",
  },
  matrices_applied: {
    id: "matrices_applied",
    label: "Matrices (applied)",
    contexts: [
      "scheduling and assignment problems",
      "network adjacency and transitions",
      "geometric transformations",
      "state transitions in a process",
    ],
    variableIntro:
      "Introduce matrices as encoding transitions, assignments, or transformations in the system.",
    exampleStem:
      "A delivery network records weekly flows between warehouses in a matrix. Given initial stock levels, determine the stock vector after one routing cycle.",
  },
  calculus: {
    id: "calculus",
    label: "Calculus",
    contexts: [
      "motion along a path",
      "growth and decay processes",
      "optimization in engineering",
      "marginal cost and revenue",
    ],
    variableIntro:
      "Define quantities as functions of time or position arising from the physical/economic process.",
    exampleStem:
      "A particle moves along a curve with given velocity components. Find the time when its speed is maximum and the acceleration at that instant.",
  },
  vectors_3d: {
    id: "vectors_3d",
    label: "Vectors & 3D geometry",
    contexts: [
      "aircraft navigation vectors",
      "robotic arm positions",
      "structural engineering supports",
      "satellite line-of-sight",
    ],
    variableIntro:
      "Define vectors as displacements, forces, or positions in a 3D physical setup.",
    exampleStem:
      "Three support cables attach a load at a point in space. Given cable direction vectors and tensions, find the resultant force on the load.",
  },
  general_applied: {
    id: "general_applied",
    label: "Applied mathematics",
    contexts: [
      "engineering design constraints",
      "measurement and instrumentation",
      "optimization under realistic constraints",
    ],
    variableIntro:
      "Every variable must correspond to a measurable quantity in the scenario.",
    exampleStem:
      "A technician calibrates an instrument whose reading must satisfy a given constraint. Determine the allowable range of the control parameter.",
  },
};

const CONCEPT_TO_TOPIC: [NarrativeTopicId, RegExp][] = [
  ["complex_numbers", /\bcomplex(\s+number)?s?\b|\barg\s*\(|\\arg\b|\bmodulus\b|\bconjugate\b/i],
  ["coordinate_geometry", /\bcoordinate\s+geom|\blocus\b|\bcircle\b|\bparabola\b|\bhyperbola\b|\bellipse\b/i],
  ["vectors_3d", /\b3\s*d\b|\bthree[\s-]dim|\bvector\b|\bcross\s+product\b|\bdot\s+product\b/i],
  ["probability", /\bprobability|\bbayes|\bbinomial|\bpermutation|\bcombination\b/i],
  ["sequences", /\bsequence|\bseries|\bAP\b|\bGP\b|\barithmetic|\bgeometric\s+progression/i],
  ["calculus", /\bcalculus|\blimit|\bintegrat|\bderivativ|\bcontinuity\b/i],
  ["functions", /\bfunction|\bdomain|\brange|\bcomposition\b|\binverse\s+function/i],
  ["matrices_applied", /\bmatrix|\bmatrices|\blinear\s+transformation/i],
];

const TOPIC_TAG_TO_NARRATIVE: Record<string, NarrativeTopicId> = {
  integral: "calculus",
  derivative: "calculus",
  probability: "probability",
  permutation: "probability",
  matrices: "matrices_applied",
  determinant: "matrices_applied",
};

export function resolveNarrativeTopic(opts: {
  body: string;
  concepts?: string[];
  knowledgePoints?: string[];
  structuralTopics?: string[];
}): NarrativeTopicId {
  const haystack = [
    opts.body,
    ...(opts.concepts ?? []),
    ...(opts.knowledgePoints ?? []),
    ...(opts.structuralTopics ?? []),
  ].join("\n");

  for (const [id, re] of CONCEPT_TO_TOPIC) {
    if (re.test(haystack)) return id;
  }

  for (const topic of opts.structuralTopics ?? []) {
    const mapped = TOPIC_TAG_TO_NARRATIVE[topic];
    if (mapped) return mapped;
  }

  for (const concept of [...(opts.concepts ?? []), ...(opts.knowledgePoints ?? [])]) {
    for (const [id, re] of CONCEPT_TO_TOPIC) {
      if (re.test(concept)) return id;
    }
  }

  return "general_applied";
}

export function narrativeTopicBlock(topicId: NarrativeTopicId): string {
  const entry = NARRATIVE_LIBRARY[topicId];
  return [
    `NARRATIVE TOPIC (${entry.label}):`,
    `Preferred contexts: ${entry.contexts.join("; ")}.`,
    entry.variableIntro,
    `Quality example (match this embedding style, not this exact numbers): ${entry.exampleStem}`,
  ].join(" ");
}

export function coreNarrativeRulesBlock(): string {
  return [
    "NARRATIVE MODE (presentation transformation only — NOT a concept transformation):",
    "Embed the SAME mathematical model inside a meaningful real-world or engineering scenario.",
    "The equation must arise naturally from the story; variables must be introduced BY the scenario.",
    "Maximum 3–5 sentences of context before the mathematical question begins.",
    "Do NOT change concepts, theorem usage, reasoning structure, syllabus scope, or expected solving time.",
    "Removing the story must recover the original mathematical problem almost exactly.",
    "FORBIDDEN: decorative openers (Alice/Bob, generic students, 'a scientist is studying' without defining variables).",
    "Every sentence must contribute to defining the mathematical model.",
    "Do NOT start with bare 'Let z1 = …' unless the story already established what z1 represents.",
  ].join(" ");
}
