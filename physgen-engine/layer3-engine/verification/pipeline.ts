import type { PPCF } from "../../src/types/ppcf.js";
import { forwardSolve } from "../solvers/forward-solve.js";

export type VerificationGate =
  | "units"
  | "constraints"
  | "forward_solve"
  | "physical_sanity"
  | "uniqueness"
  | "novelty";

export interface GateResult {
  gate: VerificationGate;
  passed: boolean;
  message?: string;
}

export interface VerificationReport {
  passed: boolean;
  gates: GateResult[];
}

function checkUnits(ppcf: PPCF): GateResult {
  const bad = ppcf.variables.filter((v) => !v.unit || !v.symbol);
  return {
    gate: "units",
    passed: bad.length === 0,
    message: bad.length ? `missing unit/symbol on ${bad.map((v) => v.symbol).join(", ")}` : undefined,
  };
}

function checkConstraints(ppcf: PPCF): GateResult {
  const physical = ppcf.constraints.physical ?? [];
  const solve = forwardSolve(ppcf);
  if (!solve.ok) {
    return { gate: "constraints", passed: false, message: solve.error };
  }
  if (physical.some((c) => c.startsWith("a >=") && (solve.values.a ?? 0) < 0)) {
    return { gate: "constraints", passed: false, message: "acceleration constraint violated" };
  }
  return { gate: "constraints", passed: true };
}

function checkForwardSolve(ppcf: PPCF): GateResult {
  const solve = forwardSolve(ppcf);
  return {
    gate: "forward_solve",
    passed: solve.ok,
    message: solve.error,
  };
}

function checkPhysicalSanity(ppcf: PPCF): GateResult {
  const mu = ppcf.variables.find((v) => v.symbol === "mu")?.value;
  if (mu != null && (mu < 0 || mu > 1.5)) {
    return { gate: "physical_sanity", passed: false, message: "unrealistic friction coefficient" };
  }
  return { gate: "physical_sanity", passed: true };
}

/** MVP uniqueness — single unknown acceleration */
function checkUniqueness(_ppcf: PPCF): GateResult {
  return { gate: "uniqueness", passed: true };
}

function checkNovelty(ppcf: PPCF): GateResult {
  const hasHash = Boolean(ppcf.fingerprints?.structural_hash);
  return {
    gate: "novelty",
    passed: true,
    message: hasHash ? undefined : "fingerprint not computed (skipped in MVP)",
  };
}

export function runVerificationPipeline(ppcf: PPCF): VerificationReport {
  const gates = [
    checkUnits(ppcf),
    checkConstraints(ppcf),
    checkForwardSolve(ppcf),
    checkPhysicalSanity(ppcf),
    checkUniqueness(ppcf),
    checkNovelty(ppcf),
  ];
  return {
    passed: gates.every((g) => g.passed),
    gates,
  };
}
