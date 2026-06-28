---
name: KB Dynamic Generation
overview: "KB-grounded dynamic question generation (Wan et al. validation) plus a simple Teacher Generate UI: pick book/chapter, difficulty, question type, count → tap Generate → reference-based questions via KB API (KB_API_KEY in .env)."
todos:
  - id: teacher-gen-ui
    content: "Build Teacher Generate UI: book/chapter pickers, difficulty + question type + count, reference question preview, Generate button, results list with KB citations"
    status: pending
  - id: kb-bff-routes
    content: Add Next.js BFF routes /api/kb/* (library, chapters, questions) and POST /api/generation/generate — all KB calls server-side using .env KB_API_KEY
    status: pending
  - id: kb-client
    content: Port and extend presentation cloud-client to src/lib/kb/ with searchTheory, searchQuestions, searchChunks, getQuestionTheory, embedQuery (1536-dim)
    status: pending
  - id: retrieval-layer
    content: "Implement GenerationContext builder: retrieval orchestration per blueprint slot using KB hybrid search + theory/chunk fallback for Ganita Prakash books"
    status: pending
  - id: problem-request
    content: "Implement ProblemRequest builder (Wan et al. §2.3.1): map Vedora BlueprintSlot → structured request with question_type, knowledge_points, difficulty, boxed-answer requirement"
    status: pending
  - id: exemplar-analyzer
    content: Build ExemplarAnalyzer to extract QuestionPattern (structure, cognitive move, variables, misconception targets) from KB reference questions
    status: pending
  - id: generator-modes
    content: Implement TeacherLikeGenerator with 4 modes; always output query-problem-solution triplet (body + solution_steps + boxed answer) per paper
    status: pending
  - id: self-play-mcm
    content: Implement inference-time Self-Play (shadow solver consistency C) and Multi-Agent Collaboration (A1/A2 evaluate, A3 adjudicate → L,E) per Wan et al. §2.3.2
    status: pending
  - id: self-refine
    content: "Implement Self-Refine loop (paper Fig 10): when C=0 or L=0, regenerate using shadow solution R2 + expert feedback E before accept/reject"
    status: pending
  - id: validation-pipeline
    content: "Build tri-state classifier: ACCEPT (C=1,L=1), REFINE (C=0,L=0), ABANDON (C+L=1); score 8 MPG dimensions (LF,LC,CC,AC,AA,KR,DA,TA) for teacher review"
    status: pending
  - id: teacher-review
    content: Add GeneratedQuestionDraft model + teacher review API/UI (approve/edit/reject/regenerate) before worksheet inclusion
    status: pending
  - id: vedora-integration
    content: "Integrate with Vedora QuestionSelector: fill unfilledSlots, extend ExplainabilityReport with generation provenance and KB citations"
    status: pending
  - id: generation-tests
    content: "Golden tests: Number Play divisibility variant generation, Quadrilaterals misconception MCQ, E2E 12-Q worksheet with mixed KB select + generate"
    status: pending
  - id: write-plan-doc
    content: Write docs/KB_DYNAMIC_GENERATION_PLAN.md in worksheet generator folder (this plan) with env setup pointing to KB_prakhar credentials
    status: pending
isProject: false
---

# KB-Grounded Dynamic Question Generation — Plan

**Relationship to Vedora:** This is a **separate plan** from [Vedora Worksheet Intelligence Engine](vedora_worksheet_engine_1afbb87c.plan.md). Do not modify the Vedora plan. This document defines the **generation layer** that plugs into Vedora at Step 5 (Question Selection) when the local bank or KB retrieval cannot fill blueprint slots.

**Deliverable file (on approval):** `[worksheet generator/docs/KB_DYNAMIC_GENERATION_PLAN.md](worksheet generator/docs/KB_DYNAMIC_GENERATION_PLAN.md)`

---

## Problem and Opportunity

NCERT's new Ganita Prakash curriculum (Middle Stage) creates a **content shortage**: few published exercise banks, but rich textbook passages and a growing ingested KB.


| Current state                                                                 | Gap                                                                         |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| KB has live ingested questions (e.g. Quadrilaterals: 54 Q, Number Play: 63 Q) | Not enough variety for repeated worksheets, all goals, all difficulty mixes |
| KB has theory blocks, chunks, linked question-theory                          | Competitors generate from LLM memory — not curriculum-grounded              |
| Vedora blueprint knows *what* to ask                                          | Needs a system that creates *new* questions like a professor would          |


**Strategic wedge:** Generate questions **from ingested exemplars + curriculum context**, not from blank prompts. Harder to copy than generic "AI worksheet generator."

---

## Research Foundation (Wan et al., EMNLP 2025)

**Source:** `/Users/ankitkumarsingh/Documents/dynamic problem creation for the math.pdf`

**Paper:** *Empowering Math Problem Generation and Reasoning for Large Language Model via Synthetic Data based Continual Learning Framework* (Wan, Shi, Feng et al., CCNU, EMNLP 2025)

**Honest assessment:** The original KB Dynamic Generation plan did **not** use this paper. The revised plan below adapts its core mechanisms for **inference-time production** (worksheet generation on demand), not for training a custom 7B model with SFT/DPO loops.

### What the paper contributes (and we adopt at runtime)


| Paper concept                                       | Paper purpose                                                                       | Vedora + KB adaptation                                                                          |
| --------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Structured Problem Request** (§2.3.1, Appendix B) | `question_type + knowledge_points + difficulty` instruction                         | Vedora `BlueprintSlot` → `ProblemRequest` JSON; KB exemplars replace random sampling            |
| **Query–Problem–Solution triplet** (§2.2)           | Every sample = prompt + problem + step-by-step solution + `\boxed{}` answer         | Mandatory `GeneratedQuestionDraft` fields; no question without verified solution                |
| **Self-Play Mechanism (SPM)** (§2.3.2)              | Generator produces R1; shadow model independently solves → R2; consistency signal C | Inference-time: same LLM (or second call) re-solves generated Q; C=1 only if solutions align    |
| **Multi-Agent Collaboration (MCM)** (§2.3.2)        | A1, A2 evaluate independently; A3 adjudicates → quality L + feedback E              | Map to 3-agent pipeline (reuse tagger pattern): Curriculum Expert, Pedagogy Expert, Adjudicator |
| **Data tri-state classification** (§2.3.2)          | C=1,L=1 → accept; C=0,L=0 → self-refine; C+L=1 → abandon                            | Runtime routing instead of training data buckets                                                |
| **Self-Refine** (Appendix M, Fig 10)                | Regenerate using shadow solution R2 + expert feedback E                             | One refinement pass before teacher review or abandon                                            |
| **MPG ↔ MR mutual promotion** (§1, §4.1)            | Generating with full reasoning improves both generation and solving                 | Always generate + verify solution; use solver consistency as quality gate                       |
| **8 evaluation dimensions** (§3.2, Fig 11)          | LF, LC, CC, KR, DA, TA, AC, AA scored 1–10                                          | Teacher review panel + auto-approve threshold on weighted average                               |


### What the paper does (and we defer to a later phase)


| Paper concept                                                 | Why deferred for v1                                                                 |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| SFT → Data Synthesis → DPO continual learning loop (§2.1–2.5) | Requires GPU training infra, 50K batch synthesis, custom model weights              |
| 50K random problem requests per round (§2.3.1)                | Vedora generates on-demand per worksheet slot, not bulk offline                     |
| Loss-differential replay for catastrophic forgetting (§2.5.1) | Relevant when fine-tuning a dedicated MPG model on approved Vedora drafts (Phase 6) |
| Fine-tuning Qwen2-7B / DeepSeekMath-7B                        | Product uses API LLMs + KB retrieval first; optional dedicated model later          |


### Key insight from the paper for NCERT content shortage

The paper shows that **generation quality comes from dual validation (self-play + multi-agent), not from bigger prompts alone**. Combined with KB grounding, this means:

1. Retrieve real textbook questions as **style anchors** (paper's "reference problems" — we use KB instead of templates)
2. Generate **problem + solution together** (paper's core MPG–MR link)
3. **Verify by re-solving** before a teacher ever sees the question
4. **Refine or discard** using explicit tri-state logic — never ship mixed-signal outputs

---

## Existing Assets (reuse, do not rebuild)

### Curriculum KB API ([KB_prakhar](../KB_prakhar/knowledge-base-production/phase1_foundation/))


| Asset           | Path / endpoint                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API handoff     | `[docs/KB_API_HANDOFF.md](../KB_prakhar/knowledge-base-production/phase1_foundation/docs/KB_API_HANDOFF.md)`                                                                   |
| Curl reference  | `[docs/KB_API_COMMAND_REFERENCE.md](../KB_prakhar/knowledge-base-production/phase1_foundation/docs/KB_API_COMMAND_REFERENCE.md)`                                               |
| Live API        | `https://kb-phase1-api-4378.azurewebsites.net`                                                                                                                                 |
| Auth            | `KB_API_BASE_URL` + `KB_API_KEY` via `X-KB-API-Key` or `Authorization: Bearer`                                                                                                 |
| Question schema | `[pipeline/models/question.py](../KB_prakhar/knowledge-base-production/phase1_foundation/pipeline/models/question.py)` — concepts, bloom, difficulty, solution_steps, diagrams |
| Hybrid search   | `POST /kb/search/questions`, `/theory`, `/chunks` with 1536-dim `text-embedding-3-large` vectors                                                                               |


**Live books (June 2026):**

- `8d026e28-48a5-4543-a446-f357ea8ec874` — Number Play (63 Q; use **chunks** for theory)
- `1c1827fe-379a-4bd0-95ad-a0350180ce02` — Quadrilaterals (54 Q + diagrams)
- `ef51842e-6ee5-4a46-a4b9-5c286384d8ea` — A Story of Numbers (theory-heavy, few exercises)

**Structured lookups (no embedding required):**

- `GET /kb/library`, `/kb/books/{document_id}/chapters`, `/kb/books/{document_id}/chapters/{n}/exercises`
- `GET /kb/questions/list?document_id=&chapter_number=&exercise=&difficulty=`
- `GET /kb/questions/{question_id}` — full question + diagrams
- `GET /kb/questions/{question_id}/theory` — pre-linked theory blocks

### Client code to port

- `[presentation/src/lib/kb/cloud-client.ts](../presentation/src/lib/kb/cloud-client.ts)` — server-side KB client (copy into worksheet generator as `src/lib/kb/client.ts`)
- Extend with `searchTheory`, `searchQuestions`, `searchChunks`, `getQuestionTheory`, `embedQuery`

### Generation patterns to mirror

- `[mathema-app/server/src/modules/content-ingest/llm-draft.service.ts](../mathema-app/server/src/modules/content-ingest/llm-draft.service.ts)` — strict JSON schema, human review before publish, misconception-aware distractors
- `[tagger/](../tagger/)` — multi-agent adjudication + confidence scoring + human review queue (adapt for generated questions)

---

## System Architecture

```mermaid
flowchart TD
    VedoraBlueprint[Vedora_BlueprintSlot] --> ProblemRequest[ProblemRequestBuilder]
    ProblemRequest --> GenOrchestrator[GenerationOrchestrator]
    GenOrchestrator --> Retriever[KB_RetrievalLayer]
    Retriever --> KBAPI[Curriculum_KB_API]
    GenOrchestrator --> Analyzer[ExemplarAnalyzer]
    Analyzer --> Generator[Generator_ProblemPlusSolution_R1]
    Generator --> SPM[SelfPlay_ShadowSolver_R2]
    SPM --> MCM[MultiAgent_A1_A2_A3]
    MCM -->|C1_L1| Accept[AcceptToWorksheet]
    MCM -->|C0_L0| SelfRefine[SelfRefine_with_R2_and_E]
    MCM -->|mixed_signal| Abandon[AbandonAndRetrySlot]
    SelfRefine --> Generator
    Accept --> EightDim[Score_8_MPG_Dimensions]
    EightDim --> VedoraQuestion[Vedora_QuestionRecord]
    Abandon --> GenOrchestrator
    EightDim -->|low_score| TeacherReview[Teacher_Review_UI]
```



**Integration contract with Vedora:**

Vedora's `QuestionSelector` returns `{ selected: Question[], unfilledSlots: BlueprintSlot[] }`. For each unfilled slot, call `GenerationOrchestrator.generate(slot, learningState, goal)`.

Priority order per slot:

1. **Select** from Vedora local bank (if tagged)
2. **Retrieve** exact/similar question from KB (`GET /kb/questions/list` or hybrid search)
3. **Generate variant** from KB exemplars (this plan)
4. **Flag** slot if generation fails validation

---

## Core Pipeline: Retrieve → Request → Generate → Self-Play → Multi-Agent → Refine/Accept

### Stage 0 — Problem Request Builder (`src/generation/request/`)

Maps Vedora blueprint slots to the paper's structured instruction format (Appendix B.2):

```typescript
interface ProblemRequest {
  question_type: "true_false" | "proof" | "problem_set" | "mcq" | "problem_solving" | "fill_blank";
  knowledge_points: string[];     // 1–3 concepts from slot + KB taxonomy
  difficulty: "easy" | "medium" | "hard";  // maps to paper's 0.1–0.3 / 0.4–0.6 / 0.7–0.9
  bloom_level: string;
  misconception_target?: string;
  vedora_goal: WorksheetGoal;
  generation_mode: "ISOMORPHIC_VARIANT" | "MISCONCEPTION_PROBE" | "DIFFICULTY_SHIFT" | "NOVEL_COMPOSITION";
}
```

**Prompt template (adapted from paper Appendix B.2, KB-grounded):**

```
Please generate a math problem with:
- question type: {question_type}
- covering knowledge points: {knowledge_points joined}
- difficulty level: {difficulty}
- grounded in the following NCERT/Ganita Prakash textbook context and exemplar questions
Provide step-by-step reasoning and express the final answer enclosed in \\boxed{}.
```

Unlike the paper's random 50K sampling, **knowledge points and type come from Vedora's Priority/Blueprint engines**, and **context comes from KB retrieval** — this is the product-specific upgrade over raw MPG.

### Stage 1 — KB Retrieval Layer (`src/generation/retrieval/`)

Build a **GenerationContext** per blueprint slot:

```typescript
interface GenerationContext {
  slot: BlueprintSlot;           // concept, bloom, difficulty, purpose, misconceptionId?
  documentId: string;
  classLevel: string;            // e.g. "class_08"
  subject: string;               // "mathematics"
  chapterNumber: number;
  referenceQuestions: KbQuestion[];  // 2–4 exemplars
  theoryBlocks: TheoryBlock[];       // 3–5 blocks
  textbookChunks: Chunk[];           // fallback for Ganita Prakash
  linkedTheory: TheoryBlock[];       // from GET /kb/questions/{id}/theory
}
```

**Retrieval strategy (per slot):**

1. Embed slot query: `"{concept} {bloom} {goalPurpose}"` → 1536-dim vector
2. `POST /kb/search/questions` — filter by `document_id`, `chapter_number`, `difficulty`, `limit=5`
3. For top hit: `GET /kb/questions/{id}/theory`
4. `POST /kb/search/theory` — same filters, `limit=3`
5. If theory thin (Ganita Prakash pattern): `POST /kb/search/chunks` — `limit=5`
6. Dedupe and truncate context (~800–1200 chars per block, ~4000 total)

**Reference:** KB handoff recommended flow in `[KB_API_HANDOFF.md](../KB_prakhar/knowledge-base-production/phase1_foundation/docs/KB_API_HANDOFF.md#recommended-retrieval-flow-for-generation)`

### Stage 2 — Exemplar Analyzer (`src/generation/analyze/`)

Before generation, extract **teacher craft** from reference questions (LLM or rule-based):

```typescript
interface QuestionPattern {
  structure: "compute" | "prove" | "always_sometimes_never" | "construct" | "explore" | "case_study";
  cognitiveMove: string;         // e.g. "test divisibility rule without dividing"
  variables: string[];           // what can be safely changed
  constraints: string[];         // what must stay fixed for curriculum fidelity
  misconceptionTargets: string[];  // from common_error_codes / Vedora M1,M2
  marksRange: [number, number];
  requiresDiagram: boolean;
}
```

This is what separates "paraphrase" from "professor-like" generation: the system understands **what kind of question** the textbook asks, not just its text.

### Stage 3 — Generator: Problem + Solution (R1) (`src/generation/generate/`)

**Paper requirement (§2.3.2):** Initial generation must produce **both** problem statement Q and solution steps R1 in one pass — not question-first-then-answer.

**Four generation modes** mapped to Vedora goals (unchanged intent, paper-aligned output):


| Mode                  | When                       | Teacher behavior emulated                                          |
| --------------------- | -------------------------- | ------------------------------------------------------------------ |
| `ISOMORPHIC_VARIANT`  | Practice, Fix Weaknesses   | Same structure, new numbers/names; preserves difficulty            |
| `MISCONCEPTION_PROBE` | Fix Weaknesses, Diagnose   | MCQ/short with distractors targeting specific error                |
| `DIFFICULTY_SHIFT`    | Introduce, Challenge       | Easier scaffold or harder extension of exemplar                    |
| `NOVEL_COMPOSITION`   | Thin bank / new curriculum | Combine concept + chunk theory into new problem matching slot spec |


**Generation prompt structure (grounded, not open-ended):**

```
SYSTEM: You are an NCERT/Ganita Prakash math teacher creating ONE new question.
Rules:
- Ground every claim in PROVIDED THEORY and EXEMPLARS only
- Do NOT copy exemplar numbers verbatim; create a fresh instance
- Match: concept, bloom, difficulty, question_type
- Include full solution_steps and hints
- For MCQ: 4 options, one correct, distractors map to listed misconceptions
- Output strict JSON only

CONTEXT:
[Theory blocks with citations: source_book, page_number]
[Exemplar 1..N: body, solution_steps, concepts, bloom_level]
[SLOT SPEC: concept, bloom, difficulty, purpose, misconceptionId]

MODE: ISOMORPHIC_VARIANT | ...
```

**Output schema** (align with Vedora `Question` + KB `Question` model):

```typescript
interface GeneratedQuestionDraft {
  body: string;
  latex_body?: string;
  question_type: "mcq" | "short_answer" | "long_answer";
  options?: Option[];
  correct_option?: string;
  answer: string;
  solution_steps: string[];
  hints: string[];
  concepts: string[];
  bloom_level: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  common_error_codes: string[];
  generation_meta: {
    mode: string;
    referenceQuestionIds: string[];
    theoryBlockIds: string[];
    promptVersion: string;
  };
}
```

```
SYSTEM: You are an NCERT/Ganita Prakash math teacher. Generate ONE new problem AND its complete solution.
Rules (Wan et al. + KB grounding):
- Output problem Q AND solution steps R1 together (MPG–MR coupling)
- Final answer MUST appear in \\boxed{}
- Ground every step in PROVIDED THEORY and EXEMPLARS only
- Do NOT copy exemplar numbers verbatim
- Match ProblemRequest: type, knowledge_points, difficulty, bloom
- For MCQ: 4 options, distractors target listed misconceptions
- Output strict JSON only

PROBLEM REQUEST: {ProblemRequest JSON}
CONTEXT: [Theory + exemplars with KB citations]
MODE: {generation_mode}
```

**Output schema** — paper's `(q, a)` pair where `a` = problem + solution:

```typescript
interface GeneratedQuestionDraft {
  body: string;                    // Q
  latex_body?: string;
  question_type: "mcq" | "short_answer" | "long_answer";
  options?: Option[];
  correct_option?: string;
  answer: string;                  // final answer, \\boxed{} content
  solution_steps: string[];      // R1 — required, min 2 steps
  hints: string[];
  concepts: string[];
  bloom_level: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  common_error_codes: string[];
  validation: {
    self_play_consistent: boolean | null;   // C
    multi_agent_pass: boolean | null;       // L
    expert_feedback: string | null;         // E
    shadow_solution_steps: string[] | null; // R2
    mpg_scores: MpgDimensionScores | null;  // 8 dimensions
  };
  generation_meta: {
    mode: string;
    problem_request: ProblemRequest;
    referenceQuestionIds: string[];
    theoryBlockIds: string[];
    promptVersion: string;         // e.g. "wan2025-kb-v1"
  };
}

interface MpgDimensionScores {
  LF: number; LC: number; CC: number; AC: number;
  AA: number; KR: number; DA: number; TA: number; // 1–10 each
}
```

Temperature: **0.3–0.5** for variants; **0.5–0.7** for novel composition.

### Stage 4 — Self-Play Mechanism (SPM) (`src/generation/validate/self-play.ts`)

**Direct implementation of Wan et al. §2.3.2:**

1. Decompose draft into Q (body) and R1 (solution_steps + answer)
2. Pass Q only to **shadow solver** (second LLM call, temperature 0, no access to R1)
3. Shadow produces R2 (independent solution steps + answer)
4. **Adjudicator (A3 role)** compares R1 vs R2 using paper's consistency prompt (Appendix M, Fig 7):
  - Consistent reasoning and answer → **C = 1**
  - Significant divergence → **C = 0**

```typescript
async function selfPlayCheck(Q: string, R1: Solution): Promise<{ C: 0 | 1; R2: Solution }>
```

This replaces naive "math sanity check" with the paper's proven **setter–solver adversarial validation**.

### Stage 5 — Multi-Agent Collaboration (MCM) (`src/generation/validate/multi-agent.ts`)

**Direct implementation of Wan et al. §2.3.2 + Appendix M (Fig 8–9):**


| Agent                      | Role                  | Prompt focus (from paper)                                                              |
| -------------------------- | --------------------- | -------------------------------------------------------------------------------------- |
| **A1 — Curriculum Expert** | Independent evaluator | Does problem meet ProblemRequest? KB curriculum fidelity?                              |
| **A2 — Pedagogy Expert**   | Independent evaluator | Difficulty appropriate? Misconception targets valid? Solution pedagogy sound?          |
| **A3 — Adjudicator**       | Synthesizes A1 + A2   | Output **L = 1** (flawless) or **L = 0** with **feedback E** (improvement suggestions) |


Use paper's expert evaluation prompt structure (Fig 8): check each reasoning step; output `[[N]]` (pass) or `[[Y]]` (fail + suggestions).

**Reuse:** Extend `[tagger/](../tagger/)` adjudication pattern (Agent A/B/C) — same architecture, different prompts grounded in KB context.

### Stage 6 — Tri-State Routing + Self-Refine (`src/generation/validate/router.ts`)

**Paper's data categorization (§2.3.2), applied at inference:**


| C   | L      | Action                                                                             |
| --- | ------ | ---------------------------------------------------------------------------------- |
| 1   | 1      | **ACCEPT** → score 8 dimensions → auto-approve or teacher review                   |
| 0   | 0      | **SELF-REFINE** → regenerate using R2 + E (paper Fig 10 prompt); max 1 refine pass |
| 1   | 0 or 0 | 1                                                                                  |


**Self-Refine prompt (from paper Appendix M, Fig 10):**

```
Refer to your self-verification process and expert suggestions to improve or
regenerate the problem and solution steps. Output improved content only.
Self-verification: {R2 vs R1 comparison summary}
Expert suggestions: {E from A3}
KB context: {unchanged GenerationContext}
```

After refine, re-run SPM + MCM once. If still not C=1,L=1 → route to teacher review or abandon.

### Stage 7 — 8-Dimension MPG Scoring (`src/generation/validate/mpg-scorer.ts`)

For accepted drafts, score using paper's evaluation dimensions (§3.2, Fig 11):

- **LF** — Language fluency (math terminology, LaTeX)
- **LC** — Logical correctness
- **CC** — Content completeness
- **AC** — Analysis completeness (solution depth)
- **AA** — Answer accuracy
- **KR** — Knowledge relevance (vs ProblemRequest + KB)
- **DA** — Difficulty appropriateness
- **TA** — Type adaptability

Use GPT-4o or equivalent as evaluator (paper's approach). Weighted average ≥ 8.5 → auto-approve; else teacher review.

**Additional gates (KB-specific, not in paper):**


| Gate                     | Check                                           | Fail action                |
| ------------------------ | ----------------------------------------------- | -------------------------- |
| **Duplicate detection**  | Embedding similarity vs KB + session set < 0.92 | Abandon                    |
| **Curriculum alignment** | concepts ⊆ slot + KB chapter scope              | Abandon                    |
| **Diagram policy**       | Skip diagram-required slots if no KB image      | Regenerate without diagram |


### Stage 8 — Teacher Review (lightweight MVP)

Before student-facing use, mirror mathema-app's ContentDraft policy:

- Generated questions land in `GeneratedQuestionDraft` table with status `PENDING | APPROVED | REJECTED`
- Teacher sees: generated question, reference exemplars (with KB links), theory citations, "why generated" (slot + Vedora explainability factor)
- Actions: Approve, Edit, Regenerate, Reject
- Approved drafts promote to Vedora `Question` with `source: "kb_generated"` and `kbReferenceIds`

---

## Teacher Generation UI (MVP — build first)

A **simple, Savra-like surface** for teachers to generate questions immediately — without waiting for full Vedora integration. This is the primary entry point for v1.

### User flow

```mermaid
flowchart LR
    SelectBook[Select_Book] --> SelectChapter[Select_Chapter]
    SelectChapter --> LoadRefs[Load_Tagged_Reference_Questions]
    LoadRefs --> SetFilters[Difficulty_Type_Count]
    SetFilters --> TapGenerate[Tap_Generate]
    TapGenerate --> BFF[POST_api_generation_generate]
    BFF --> KB[KB_API_retrieval]
    BFF --> Engine[Generation_Pipeline]
    Engine --> Results[Generated_Questions_List]
```

### Screen layout (`/teacher/generate`)

Single page, top-to-bottom:

```
┌─────────────────────────────────────────────────────────┐
│  Generate Questions                                     │
├─────────────────────────────────────────────────────────┤
│  Book *          [ dropdown — from KB library ]         │
│  Chapter *       [ dropdown — chapters for book ]       │
│                                                         │
│  Difficulty *    ( ) Easy  ( ) Medium  ( ) Hard         │
│                  [ optional: multi-select for mix ]     │
│                                                         │
│  Question type * [ MCQ | Short answer | Long answer |   │
│                    Case study | All ]                   │
│                                                         │
│  Number of       [ 1 – 20 ]  questions to generate      │
│  questions *                                            │
├─────────────────────────────────────────────────────────┤
│  Reference questions (from KB, tagged)                  │
│  ┌───────────────────────────────────────────────────┐  │
│  │ Shows ingested questions matching book+chapter    │  │
│  │ Filtered by selected difficulty + question_type   │  │
│  │ Each row: Q#, type badge, difficulty badge,       │  │
│  │           truncated body, concepts if present     │  │
│  │ Optional: checkbox to pin as exemplar (max 3)     │  │
│  └───────────────────────────────────────────────────┘  │
│  "System will use 2–4 of these as style references"     │
├─────────────────────────────────────────────────────────┤
│              [ Generate Questions ]                     │
│              (disabled until book+chapter+count set)    │
├─────────────────────────────────────────────────────────┤
│  Generated output (after tap)                           │
│  ┌─ Q1 ─────────────────────────────────────────────┐  │
│  │ New question body (LaTeX rendered)               │  │
│  │ Options if MCQ                                   │  │
│  │ ▼ Show solution steps + answer                   │  │
│  │ Ref: Number Play Q7 (KB id …) · page 12          │  │
│  └──────────────────────────────────────────────────┘  │
│  [ Copy all ] [ Export PDF ]  (PDF = later phase)       │
└─────────────────────────────────────────────────────────┘
```

### Form model

```typescript
interface TeacherGenerateForm {
  documentId: string;           // from book dropdown
  chapterNumber: number;        // from chapter dropdown
  difficulty: "EASY" | "MEDIUM" | "HARD" | "MIXED";
  questionType: "mcq" | "short_answer" | "long_answer" | "case_study" | "all";
  count: number;                // 1–20, default 5
  pinnedReferenceIds?: string[]; // optional KB question_ids (max 3)
}
```

**Difficulty mapping to KB:** KB stores `difficulty` as `EASY | MEDIUM | HARD` on ingested questions ([`question.py`](../KB_prakhar/knowledge-base-production/phase1_foundation/pipeline/models/question.py)). Filter reference list client-side or via `POST /kb/search/questions` with `difficulty` param.

**Question type mapping:** KB `question_type`: `mcq`, `short_answer`, `long_answer`, `case_study`.

### API call map (BFF — KB key never in browser)

All external KB calls go through **Next.js Route Handlers** using `KB_API_BASE_URL` + `KB_API_KEY` from `.env`. Pattern copied from [`presentation/src/app/api/kb/cloud/`](../presentation/src/app/api/kb/cloud/).

| UI action | Frontend calls | BFF route | Upstream KB API |
|-----------|----------------|-----------|-----------------|
| Load books | `GET /api/kb/library` | `src/app/api/kb/library/route.ts` | `GET /kb/library?limit=100` |
| Load chapters | `GET /api/kb/chapters?documentId=` | `src/app/api/kb/chapters/route.ts` | `GET /kb/books/{id}/chapters` |
| Load reference questions | `GET /api/kb/questions?documentId=&chapterNumber=&limit=50` | `src/app/api/kb/questions/route.ts` | `GET /kb/questions/list?...` |
| Filter by difficulty/type | Same route; filter in BFF or client on `difficulty`, `question_type` fields | — | — |
| Optional: semantic fallback | `POST /api/kb/search/questions` | new route | `POST /kb/search/questions` + embedding |
| **Generate** | `POST /api/generation/generate` | `src/app/api/generation/generate/route.ts` | KB retrieval + LLM pipeline (no single KB endpoint) |

**Generate request body:**

```typescript
POST /api/generation/generate
{
  "documentId": "8d026e28-...",
  "chapterNumber": 5,
  "difficulty": "MEDIUM",
  "questionType": "mcq",
  "count": 5,
  "pinnedReferenceIds": ["optional-kb-question-id"]
}
```

**Generate response:**

```typescript
{
  "sessionId": "uuid",
  "referencesUsed": [{ "question_id", "body", "source_book", "page_number" }],
  "generated": GeneratedQuestionDraft[],
  "failedCount": 0,
  "elapsedMs": 42000
}
```

### Generate button behavior

On tap:

1. **Validate** form (book, chapter, count ≥ 1)
2. **Fetch references** — if `pinnedReferenceIds` empty, BFF picks 2–4 from `GET /kb/questions/list` matching difficulty + type; else use pinned + fill gaps
3. **For each of `count` questions** — run simplified v1 pipeline:
   - Build `ProblemRequest` from form (not Vedora slot)
   - Retrieve theory/chunks for chapter
   - Generate Q + R1 (reference-grounded)
   - v1: optional lightweight validation (self-play can be Phase 3); show results even if pending review
4. **Stream or batch** — v1: single POST with loading spinner; show progress "Generating 3/5…"
5. **Display** results with reference citations per question

### UI components (worksheet generator)

```
src/app/teacher/generate/page.tsx          # main page
src/components/generate/
  BookSelect.tsx                             # dropdown
  ChapterSelect.tsx                          # depends on book
  DifficultyPicker.tsx                       # radio or chips
  QuestionTypeSelect.tsx
  CountInput.tsx
  ReferenceQuestionList.tsx                  # tagged KB questions preview
  GenerateButton.tsx
  GeneratedQuestionCard.tsx                  # output card + solution toggle
src/hooks/useKbLibrary.ts                  # TanStack Query or fetch wrappers
src/hooks/useGenerateQuestions.ts
```

**Reuse:** Layout patterns from [`presentation/src/app/teacher/kb-picker-test/page.tsx`](../presentation/src/app/teacher/kb-picker-test/page.tsx) (book → chapter → questions cascade, question cards).

### Environment (`.env`)

```bash
# Required — you provide KB_API_KEY here
KB_API_BASE_URL=https://kb-phase1-api-4378.azurewebsites.net
KB_API_KEY=your-secret-key-here

# Required for generation (LLM + optional embeddings)
AZURE_OPENAI_ENDPOINT=...
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_CHAT_DEPLOYMENT=gpt-4o
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-3-large
```

Add `.env.example` with placeholders; **never commit** `.env`. BFF routes read `process.env.KB_API_KEY` only on server (same as [`cloud-client.ts`](../presentation/src/lib/kb/cloud-client.ts)).

---

## Vedora Integration Points


| Vedora module          | This plan's hook                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `BlueprintEngine`      | Emits `BlueprintSlot[]` with concept, bloom, difficulty, purpose, count                                                |
| `QuestionSelector`     | Calls generation for `unfilledSlots`                                                                                   |
| `ExplainabilityReport` | Add bullet: "3 questions generated from Number Play exemplars because bank had no MEDIUM Apply items for divisibility" |
| `MasteryUpdater`       | Tag attempts on generated questions with `generation_meta` for efficacy tracking                                       |


**Explainability extension example:**

```
• 3/12 questions were dynamically generated (not copied from textbook).
• References: Number Play Ex 4.1 Q3, Q7 (KB question_ids: …)
• Grounded in: "Divisibility by 9" theory block (page 15)
• Reason: No existing MEDIUM / Apply questions for "digital root" in bank
```

---

## NCERT New Curriculum Strategy

Ganita Prakash chapters often have **chunks >> theory blocks >> questions**. Generation policy per book profile:


| Book profile                    | Primary context source              | Generation bias                                        |
| ------------------------------- | ----------------------------------- | ------------------------------------------------------ |
| Exercise-rich (Quadrilaterals)  | Reference questions + linked theory | `ISOMORPHIC_VARIANT`, `MISCONCEPTION_PROBE`            |
| Exploration-rich (Number Play)  | Chunks + "Figure it Out" exemplars  | `NOVEL_COMPOSITION`, `always_sometimes_never` patterns |
| Theory-heavy (Story of Numbers) | Theory blocks + chunks              | `DIFFICULTY_SHIFT`, introductory scaffolds             |


As new chapters are ingested into KB, **no code change** — only `GET /kb/library` discovery. Generation quality improves automatically with more exemplars.

---

## Project Structure (within worksheet generator)

```
worksheet generator/
├── docs/
│   ├── VEDORA_PLAN.md                    # unchanged — separate plan
│   └── KB_DYNAMIC_GENERATION_PLAN.md     # this document
├── src/
│   ├── lib/kb/
│   │   ├── client.ts                     # port + extend cloud-client
│   │   └── embed.ts                      # Azure OpenAI 1536-dim embeddings
│   └── generation/
│       ├── orchestrator.ts
│       ├── request/
│       │   └── problem-request-builder.ts   # Wan et al. §2.3.1
│       ├── retrieval/
│       ├── analyze/
│       ├── generate/
│       └── validate/
│           ├── self-play.ts                 # SPM — Wan et al. §2.3.2
│           ├── multi-agent.ts               # MCM — A1/A2/A3
│           ├── router.ts                    # C,L tri-state + self-refine
│           ├── mpg-scorer.ts                # 8 dimensions — §3.2
│           └── duplicate-check.ts
├── src/app/
│   ├── teacher/generate/page.tsx         # Teacher Generation UI (MVP)
│   └── api/
│       ├── kb/
│       │   ├── library/route.ts          # BFF → GET /kb/library
│       │   ├── chapters/route.ts         # BFF → GET /kb/books/{id}/chapters
│       │   └── questions/route.ts        # BFF → GET /kb/questions/list
│       └── generation/
│           ├── generate/route.ts         # POST — main generate action from UI
│           ├── slot/route.ts             # single slot (Vedora later)
│           └── review/route.ts
├── src/components/generate/              # UI components (see above)
├── .env.example                            # KB_API_BASE_URL, KB_API_KEY, Azure OpenAI
└── tests/generation/
    ├── retrieval.test.ts
    ├── golden-number-play.test.ts
    └── validation.test.ts
```

---

## Environment Variables

```bash
# KB (server-side only — never expose to browser)
KB_API_BASE_URL=https://kb-phase1-api-4378.azurewebsites.net
KB_API_KEY=<from .env.kb_cloud in KB_prakhar>

# Embeddings (must match KB ingest contract)
AZURE_OPENAI_ENDPOINT=...
AZURE_OPENAI_API_KEY=...
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-3-large  # 1536 dims

# Generation LLM
AZURE_OPENAI_CHAT_DEPLOYMENT=gpt-4o  # or equivalent
GENERATION_AUTO_APPROVE_THRESHOLD=85
GENERATION_MAX_RETRIES=2
```

Copy key setup from `[KB_prakhar/.../docs/KB_API_COMMAND_REFERENCE.md](../KB_prakhar/knowledge-base-production/phase1_foundation/docs/KB_API_COMMAND_REFERENCE.md)` section 1.

---

## API Endpoints (Generation Layer)


| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/api/kb/library` | Books for dropdown (BFF) |
| `GET` | `/api/kb/chapters?documentId=` | Chapters for dropdown (BFF) |
| `GET` | `/api/kb/questions?documentId=&chapterNumber=` | Tagged reference questions preview (BFF) |
| `POST` | `/api/generation/generate` | **Teacher UI primary action** — batch generate from form |
| `POST` | `/api/generation/slot` | Generate one slot (Vedora integration later) |
| `GET` | `/api/generation/drafts` | Pending generated questions for review |
| `PATCH` | `/api/generation/drafts/:id` | Approve / edit / reject |
| `POST` | `/api/generation/preview-context` | Debug: retrieval context without generating |


---

## Implementation Phases

### Phase 0 — Teacher UI + BFF + minimal generate (ship first)

- Scaffold Next.js app in `worksheet generator/`
- `.env` with `KB_API_BASE_URL` + `KB_API_KEY` (user-provided)
- Port BFF routes from [`presentation/src/app/api/kb/cloud/`](../presentation/src/app/api/kb/cloud/)
- Build `/teacher/generate` UI: book → chapter → difficulty → type → count → reference list → Generate
- `POST /api/generation/generate`: KB reference fetch + single LLM call per question (Q + R1); defer full SPM/MCM to Phase 3
- Manual test: Number Play, MEDIUM, mcq, 3 questions

### Phase 1 — KB Client + Retrieval (foundation)

- Port and extend `cloud-client.ts`
- Implement `embedQuery()` matching KB 1536-dim contract
- `ContextBuilder`: given slot + documentId → `GenerationContext`
- Test against live API with Number Play + Quadrilaterals

### Phase 2 — ProblemRequest + Generator (R1) + ISOMORPHIC_VARIANT

- `ProblemRequestBuilder` from Vedora slots (paper Appendix B)
- Generate Q + R1 together with `\boxed{}` answer requirement
- Golden test: Number Play divisibility exemplar → variant with different numbers

### Phase 3 — Self-Play (SPM) + Multi-Agent (MCM)

- Shadow solver R2 + consistency signal C (paper Fig 7)
- A1/A2/A3 evaluation → L, E (paper Fig 8–9)
- Tri-state router + one Self-Refine pass (paper Fig 10)

### Phase 4 — 8-dimension scoring + Vedora integration + teacher review

- MPG scorer (LF, LC, CC, AC, AA, KR, DA, TA)
- Hook into `QuestionSelector` unfilled slots
- Review UI shows C, L, R2 comparison, expert feedback E, dimension scores

### Phase 5 — Remaining modes + closed-loop efficacy

- MISCONCEPTION_PROBE, DIFFICULTY_SHIFT, NOVEL_COMPOSITION
- Track attempt accuracy on generated vs KB-native questions

### Phase 6 (optional) — Paper's full CL loop on approved drafts

- Export teacher-approved `(ProblemRequest, Q, R1)` triplets as SFT data
- Optional fine-tune dedicated MPG model with SFT → synthesis → DPO (paper §2.1–2.5)
- Loss-differential replay when adding new NCERT chapters (paper §2.5.1)

---

## Testing Strategy


| Test                 | Assertion                                                                          |
| -------------------- | ---------------------------------------------------------------------------------- |
| Retrieval            | Number Play slot "divisibility" returns ≥2 reference questions + chunks            |
| No verbatim copy     | Generated body embedding similarity to exemplar < 0.95                             |
| Curriculum grounding | Every `solution_steps` step traceable to theory or exemplar pattern                |
| Validation reject    | Intentionally bad arithmetic draft is caught                                       |
| Vedora E2E           | 12-Q FIX_WEAKNESSES worksheet with 4 generated + 8 KB-selected fills all slots     |
| Ganita Prakash       | Novel composition works when `GET /kb/questions/list` returns < 3 hits for concept |


---

## Risks and Mitigations


| Risk                                | Mitigation                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| LLM hallucination on new curriculum | Theory-first retrieval; cite-or-refuse prompt rule; math validation gate              |
| Near-duplicate questions            | Embedding dedup vs KB + session cache                                                 |
| Diagram-dependent questions         | `requiresDiagram` flag; skip or use KB `image_url` reference only                     |
| KB API latency                      | Cache `GenerationContext` per (documentId, chapter, concept) for 10 min               |
| Teacher trust                       | Show exemplar links + "why generated"; require review below confidence threshold      |
| Cost                                | Batch retrieval once per worksheet; generate only unfilled slots (not full worksheet) |


---

## Success Metrics

- **Coverage:** ≥95% of blueprint slots filled for pilot chapters (Number Play + Quadrilaterals)
- **Quality:** ≥80% teacher approval rate on first generated draft
- **Fidelity:** 0 curriculum misalignment flags in manual review sample (n=50)
- **Novelty:** Generated questions ≥0.85 embedding distance from nearest KB exemplar
- **Speed:** <8s per generated question (retrieval + generation + validation)

---

## What This Plan Does NOT Cover (v1)

- Full SFT/DPO continual learning training loop (paper §2.1–2.5) — deferred to Phase 6
- Writing back to KB Supabase (KB owner re-ingests approved exports manually)
- Replacing Vedora's priority/blueprint/explainability engine (see separate Vedora plan)
- Diagram generation (use KB diagram URLs only in v1)

---

## Summary

**The original plan did not use Wan et al. (EMNLP 2025). This revision does.**

The paper's core insight — **generate problem + solution together, validate via self-play, quality-gate via multi-agent collaboration** — becomes the validation backbone. KB retrieval replaces the paper's random knowledge-point sampling with **real NCERT/Ganita Prakash exemplars**. Vedora's blueprint replaces blind generation with **pedagogically targeted ProblemRequests**.

**Savra generates worksheets. Vedora generates teaching decisions. This layer generates curriculum-faithful, solver-verified questions** — the paper's MPG quality controls at inference time, grounded in your live KB.