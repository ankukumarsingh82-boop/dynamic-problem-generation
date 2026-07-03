export interface SolveResult {
  ok: boolean;
  values: Record<string, number>;
  error?: string;
  answerText?: string;
}
