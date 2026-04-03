---
name: Actuarial Core Scaffold
overview: Scaffold a core-functionality-first actuarial multi-agent system on your existing Next.js + Convex + Clerk stack, starting with a deterministic reserving MVP in Convex Node actions and a LangGraph-ready orchestration boundary.
todos:
  - id: enable-clerk-convex-auth
    content: Wire Clerk JWT provider in Convex auth config and enforce user-scoped access patterns.
    status: pending
  - id: define-actuarial-schema
    content: Add auditable reserving workflow tables and status models in Convex schema.
    status: pending
  - id: implement-deterministic-tools
    content: Create pure triangle validation and chain ladder modules with typed output contracts.
    status: pending
  - id: build-reserving-orchestrator
    content: Implement reserving workflow action/internal steps with persistent run logs.
    status: pending
  - id: add-tests-and-audit-guards
    content: Add unit/integration tests and deterministic safety checks for run outputs.
    status: pending
  - id: prepare-multi-agent-boundary
    content: Refactor orchestration into graph-like state transitions for future LangGraph migration.
    status: pending
isProject: false
---

# Core Functionality Plan (Reserving-First)

## Goals and Boundaries
- Focus only on model orchestration, deterministic actuarial compute, validation, and auditability.
- Keep UI/UX deferred; use minimal invocation surfaces for testing.
- Use existing stack as system-of-record and execution backbone: Convex + Clerk + Next.js.
- Implement deterministic compute in Convex Node actions first; keep interfaces portable for later Python/FastAPI extraction.
- Use Gemini API for any optional LLM-driven orchestration or narrative generation.

## Target Architecture (Phase 1-3)
```mermaid
flowchart TD
  userClient[NextClientMinimal] --> convexAction[ConvexAction_reservingOrchestrator]
  convexAction --> validationTool[DataValidationTool]
  convexAction --> reservingTool[ChainLadderTool]
  convexAction --> reportTool[ReportingNarrativeTool]
  convexAction --> llmRouter[LLMIntent_Optional]
  validationTool --> runStore[ConvexRunTables]
  reservingTool --> runStore
  reportTool --> runStore
  llmRouter --> convexAction
  runStore --> queryApi[ConvexQueries]
```

## Repository-Aligned Implementation Plan

### 1) Harden auth + tenancy boundary first
- Enable Clerk JWT provider in [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts).
- Standardize ownership checks in all write/read paths using `ctx.auth.getUserIdentity()` so each reserving run is user-scoped.
- Keep all authorization in Convex queries/mutations; actions only orchestrate and call internal functions.

### 2) Introduce actuarial domain schema (auditable + deterministic)
- Extend [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts) with core tables:
  - `datasets` (raw triangle payload metadata, checksum, owner, version)
  - `validationRuns` (rules executed, pass/fail, diagnostics)
  - `reservingRuns` (method, assumptions, tool version, status lifecycle)
  - `reservingResults` (IBNR, ultimate losses, diagnostics JSON)
  - `agentRunLogs` (step-level audit trail with timestamps and tool inputs/outputs)
- Add strict validators and status enums to preserve reproducibility.

### 3) Build deterministic tool layer (pure functions)
- Add pure actuarial/validation modules under a new shared path, e.g. `lib/actuarial/*`:
  - `triangleValidation` (missing cells, monotonic checks, shape consistency)
  - `chainLadder` (development factors, ultimates, IBNR, diagnostics)
  - `resultSchema` (typed normalized output contracts)
- Enforce rule: no LLM arithmetic; all numeric outputs come only from deterministic tool functions.
- Version deterministic tools (e.g., `toolVersion`) and store in `reservingRuns`/`agentRunLogs`.

### 4) Implement reserving orchestrator in Convex actions
- Add new Convex modules (e.g. `convex/reserving.ts`, `convex/agentOrchestrator.ts`):
  - Public trigger action: `runReservingWorkflow`
  - Internal steps: `validateTriangle`, `computeChainLadder`, `persistResults`, `generateNarrative`
- Persist each step transition and payload hashes for auditability.
- Use internal mutations for state changes; actions call tools + `runMutation`/`runQuery` only.

### 5) Add minimal LangGraph-ready abstraction (without overbuilding)
- Define a graph/state contract now (in TypeScript) even if initial execution is linear:
  - `WorkflowState = { runId, datasetId, stage, validation, modelOutput, narrative }`
- Keep orchestration logic in a dedicated module so migration to full LangGraph nodes later is mechanical.
- Add optional Gemini-powered LLM step only for explanation/narrative with structured JSON output and explicit citation of deterministic result fields.
- Configure provider keys via Convex environment variables (e.g., `GEMINI_API_KEY`) and keep model selection in config so it is swappable without refactoring workflow code.

### 6) Add minimal execution surfaces for testing (no UI investment)
- Keep invocation via Convex action calls from existing app shell, but avoid building full screens.
- Add query endpoints to fetch run status/result by `runId` for manual verification.
- Optionally add `convex/http.ts` later for external trigger/webhook integration if needed.

### 7) Testing, quality, and non-functional controls
- Unit tests for validation and chain ladder deterministic functions (edge triangles + known fixtures).
- Integration tests for full workflow: dataset -> validation -> reserve -> persisted outputs.
- Add runtime guards:
  - input schema validation
  - deterministic result checks (no NaN/Infinity)
  - timeout/retry behavior for orchestration steps
- Capture audit payloads for: input checksum, method name, assumptions, tool version, output checksum.

## Deliverables by Phase
- **Phase 1 (Foundation):** Auth wiring, schema expansion, deterministic tool modules, baseline tests.
- **Phase 2 (Single Agent MVP):** Reserving orchestrator (validation + chain ladder + persisted output + narrative).
- **Phase 3 (Multi-Agent Ready):** Refactor orchestrator into node-like steps/state, add reusable interfaces for future Pricing/Risk agents.

## File-Level Starting Points
- Existing base wiring:
  - [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts)
  - [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/myFunctions.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/myFunctions.ts)
  - [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts)
- Planned additions:
  - `convex/reserving.ts`
  - `convex/agentOrchestrator.ts`
  - `lib/actuarial/triangleValidation.ts`
  - `lib/actuarial/chainLadder.ts`
  - `lib/actuarial/resultSchema.ts`
  - test files for deterministic tools and workflow integration

## Acceptance Criteria
- A signed-in user can trigger a reserving run and receive deterministic `ibnr`, `ultimateLosses`, and diagnostics.
- Every run is auditable end-to-end (inputs, method, assumptions, versions, outputs).
- No numeric computation is performed by LLM paths.
- The orchestration module is structured so Pricing/Risk agents can be added without schema redesign.