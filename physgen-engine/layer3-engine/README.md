# Layer 3 — Reasoning Engine

Generates and verifies new questions from Layer 2 templates. **Teachers never touch this.**

## Modules

| Module | Path | Role |
|--------|------|------|
| Axioms | `axioms/` | Physics laws as callable refs |
| Templates | `templates/` | Load reasoning templates from Layer 2 |
| Constraints | `constraints/` | Parameter sampling + validity |
| Solvers | `solvers/` | Forward solve orchestration |
| Verification | `verification/` | Multi-gate validation pipeline |
| Generation | `generation/` | End-to-end orchestrator |
| Novelty | `novelty/` | Structural + symbolic fingerprints |

## Python symbolic core

Heavy verification runs in `../python/` (SymPy). TypeScript orchestrates; Python proves.

## Flow

```
TeacherIntent → select template → sample parameters → build PPCF
  → symbolic solve → verify gates → render surface (later) → teacher review
```
