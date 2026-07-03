export interface StructuralProfile {
  matrixOrders: number[];
  maxMatrixOrder: number | null;
  polynomialDegree: number | null;
  variableCount: number | null;
  topics: string[];
  solutionStepCount: number;
  isCountingProblem: boolean;
  isProofProblem: boolean;
  hasFiniteDomain: boolean;
}

export interface StructuralProfileSummary {
  maxMatrixOrder: number | null;
  polynomialDegree: number | null;
  topics: string[];
  solutionStepCount: number;
  isCountingProblem: boolean;
}

export interface DifficultyDriftBreakdown {
  matrixOrder: number;
  polynomialDegree: number;
  variableCount: number;
  solutionSteps: number;
  forbiddenConcepts: number;
  problemClass: number;
  total: number;
}

export interface PedagogyValidationResult {
  pass: boolean;
  difficulty_drift: number;
  breakdown: DifficultyDriftBreakdown;
  violations: string[];
  reference: StructuralProfileSummary;
  generated: StructuralProfileSummary;
  feedback: string;
}

export interface PedagogyGateConfig {
  maxDrift: number;
  enabled: boolean;
}

export interface PedagogyValidationSummary {
  pass: boolean;
  difficulty_drift: number;
  violations: string[];
}
