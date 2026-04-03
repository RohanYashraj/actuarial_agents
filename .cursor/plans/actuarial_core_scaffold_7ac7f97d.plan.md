---
name: Actuarial Core Scaffold
overview: Scaffold a core-functionality-first actuarial multi-agent system on your existing Next.js + Convex + Clerk stack, with a Python FastAPI backend for deterministic actuarial compute and LangGraph as the primary orchestration runtime.
todos:
  - id: enable-clerk-convex-auth
    content: Wire Clerk JWT provider in Convex auth config and enforce user-scoped access patterns.
    status: completed
  - id: bootstrap-fastapi-service
    content: Create a Python FastAPI service skeleton with health, versioned API routes, and environment management.
    status: pending
  - id: define-skill-system
    content: Define a versioned skill-file contract and runtime loader that controls orchestration policies and output shaping.
    status: pending
  - id: build-agent-plugin-framework
    content: Implement an agent registry and capability contract so agents can be added/removed via configuration.
    status: pending
  - id: integrate-langgraph-runtime
    content: Implement LangGraph state graph, node contracts, and routing as the default orchestration runtime.
    status: pending
  - id: define-actuarial-schema
    content: Add auditable reserving workflow tables and status models in Convex schema to track FastAPI job lifecycle.
    status: completed
  - id: implement-deterministic-tools
    content: Implement deterministic triangle validation and chain ladder modules in Python with typed response contracts.
    status: completed
  - id: build-reserving-orchestrator
    content: Implement FastAPI reserving orchestration endpoint and Convex integration calls with persistent run logs.
    status: completed
  - id: add-tests-and-audit-guards
    content: Add unit/integration tests and deterministic safety checks for run outputs.
    status: completed
  - id: prepare-multi-agent-boundary
    content: Add graph-like workflow state and interfaces to support LangGraph-based multi-agent expansion.
    status: completed
isProject: false
---

# Core Functionality Plan (Reserving-First)

## Goals and Boundaries
- Focus only on model orchestration, deterministic actuarial compute, validation, and auditability.
- Keep UI/UX deferred; use minimal invocation surfaces for testing.
- Use existing stack as system-of-record and app layer: Convex + Clerk + Next.js.
- Use Python FastAPI as the primary backend for actuarial compute and agent workflow execution.
- Use LangGraph in FastAPI as the default multi-agent orchestration engine.
- Use Gemini API for optional interpretation/narrative steps only; no actuarial arithmetic via LLM.
- Make agent behavior skill-driven: versioned skill files dictate routing, prompts, guardrails, and output-shaping policy.
- Enforce plug-and-play multi-agent orchestration: adding/removing agents should require config and registration changes, not core orchestrator rewrites.

## Target Architecture (Phase 1-3)
```mermaid
flowchart TD
  userClient[NextClientMinimal] --> convexApi[ConvexQueriesMutationsActions]
  convexApi --> fastApi[FastAPIBackend]
  fastApi --> skillLoader[SkillLoader]
  skillLoader --> skillRegistry[VersionedSkillRegistry]
  skillLoader --> policyEngine[PolicyEngine]
  fastApi --> agentRegistry[AgentRegistry]
  agentRegistry --> langGraphRuntime[LangGraphRuntime]
  skillLoader --> langGraphRuntime
  langGraphRuntime --> agentPlugins[AgentPlugins]
  fastApi --> validationTool[PythonValidationTool]
  fastApi --> reservingTool[PythonChainLadderTool]
  fastApi --> reportTool[GeminiNarrativeTool_Optional]
  policyEngine --> reportTool
  policyEngine --> fastApi
  agentPlugins --> validationTool
  agentPlugins --> reservingTool
  agentPlugins --> reportTool
  fastApi --> runStore[ConvexRunTables]
  runStore --> queryApi[ConvexQueries]
```

## Repository-Aligned Implementation Plan

### 1) Harden auth + tenancy boundary first
- Enable Clerk JWT provider in [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts).
- Standardize ownership checks in all write/read paths using `ctx.auth.getUserIdentity()` so each run is user-scoped.
- Keep authorization and tenant boundaries in Convex; FastAPI trusts only signed service-to-service calls plus run-level ownership metadata.

### 2) Bootstrap FastAPI backend and runtime config
- Create Python service scaffold (recommended path: `backend/actuarial_api/`) with:
  - `main.py` (FastAPI app and router registration)
  - `routers/reserving.py` (reserving workflow endpoint)
  - `models/contracts.py` (Pydantic request/response models)
  - `services/*` (validation, reserving, reporting orchestration services)
- Add environment contract:
  - `GEMINI_API_KEY`, `GEMINI_MODEL`
  - `CONVEX_URL` or explicit Convex endpoint config
  - `SERVICE_SHARED_SECRET` (or equivalent request signing secret) for Convex->FastAPI calls
- Add containerization baseline (`Dockerfile`) and local dev command (`uvicorn`).

### 3) Add skill-file orchestration layer (core requirement)
- Define a skill-file contract (YAML/JSON) with fields such as:
  - `skillId`, `version`, `targetAgent`, `routingRules`, `toolPolicy`, `outputPolicy`, `promptTemplates`, `safetyRules`
- Implement a skill loader in FastAPI that resolves active skill version per run/agent and injects policy into orchestration context.
- Store skill metadata and version references in Convex run records so every output is traceable to exact skill versions.
- Add strict guardrails:
  - skill files can dictate behavior, tool routing, and output formatting/narrative style
  - skill files cannot bypass deterministic compute or silently mutate actuarial numeric outputs
  - any approved post-processing transform must be explicit, deterministic, and logged

### 4) Add plug-and-play agent plugin framework
- Define an agent interface contract (Python protocol/base class), e.g.:
  - `agentId`, `agentType`, `inputSchema`, `outputSchema`, `capabilities`, `requiredTools`, `execute(state, context)`
- Implement a runtime agent registry that discovers active agents from config/registry records.
- Add workflow composer that assembles execution graph from:
  - requested workflow
  - active agent capabilities
  - skill-file routing rules
- Add capability negotiation + fallback logic so missing agents degrade gracefully (clear error/fallback path, no silent failure).
- Ensure disabling/removing an agent requires only registry/config changes and no edits in orchestrator core.

### 5) Implement LangGraph-native orchestration
- Define `WorkflowState` and typed state reducers for LangGraph with stable keys:
  - `runId`, `datasetId`, `requestedWorkflow`, `activeSkillSet`, `resolvedAgents`, `validation`, `modelOutput`, `narrative`, `audit`
- Implement a graph builder that composes nodes from agent registry + skill routing policy.
- Use conditional edges for capability-based routing (e.g., reserving path vs fallback path).
- Add checkpointing hooks so graph progress and retries can be recovered and audited.
- Keep node outputs schema-validated at every transition to prevent silent contract drift.

### 6) Introduce actuarial domain schema (auditable + deterministic)
- Extend [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts) with core tables:
  - `datasets` (raw triangle payload metadata, checksum, owner, version)
  - `validationRuns` (rules executed, pass/fail, diagnostics)
  - `reservingRuns` (method, assumptions, tool version, backend job status lifecycle)
  - `reservingResults` (IBNR, ultimate losses, diagnostics JSON)
  - `agentRunLogs` (step-level audit trail with timestamps, tool inputs/outputs, API call IDs)
  - `skillProfiles` (skill identifiers, active version, agent mapping, rollout status)
  - `skillVersions` (immutable skill payload, checksum, createdBy, createdAt)
  - `agentProfiles` (agent identity, lifecycle status, ownership, rollout policy)
  - `agentVersions` (agent package/version metadata, capability manifest checksum)
- Add strict validators and status enums to preserve reproducibility.

### 7) Build deterministic tool layer in Python
- Add deterministic actuarial modules in FastAPI service, e.g. `backend/actuarial_api/services/actuarial/*`:
  - `triangle_validation.py` (missing cells, monotonic checks, shape consistency)
  - `chain_ladder.py` (development factors, ultimates, IBNR, diagnostics)
  - `result_contracts.py` (normalized response mapping if separate from Pydantic schemas)
- Enforce rule: no LLM arithmetic; all numeric outputs come only from deterministic tool functions.
- Version deterministic tools (e.g., `toolVersion`) and store in `reservingRuns`/`agentRunLogs`.

### 8) Implement reserving orchestration across Convex + FastAPI
- Add Convex integration modules (e.g. `convex/reserving.ts`) to:
  - create run records
  - call FastAPI reserving endpoint
  - persist status transitions and final results
- Implement FastAPI endpoint:
  - `POST /api/v1/reserving/run` for synchronous MVP
  - return deterministic payload: `ibnr`, `ultimateLosses`, `diagnostics`, `toolVersion`
- Persist each step transition and payload hash for auditability.
- Persist skill context (`skillId`, `skillVersion`, `policyHash`) on each run and critical step logs.
- Persist agent resolution context (`agentId`, `agentVersion`, `capabilitySetHash`) for every step.

### 9) Operationalize LangGraph flows for reserving MVP
- Implement reserving flow as a real LangGraph graph (not linear service chaining):
  - `ingestNode -> validationNode -> reservingNode -> narrativeNode -> persistNode`
- Keep FastAPI orchestration logic in dedicated services and map each service to explicit LangGraph nodes.
- Add optional Gemini-powered step only for explanation/narrative with structured JSON output and explicit citation of deterministic result fields.
- Configure provider keys in FastAPI environment (`GEMINI_API_KEY`, `GEMINI_MODEL`) and avoid provider-specific logic in compute modules.
- Bind skill policies at node boundaries so behavior changes can be deployed via skill version updates, not code rewrites.
- Bind node-to-agent assignment through registry/capability mapping so the graph remains stable when agent implementations are swapped.

### 10) Add minimal execution surfaces for testing (no UI investment)
- Keep invocation from existing app shell via Convex function calls, but avoid building full screens.
- Add query endpoints to fetch run status/result by `runId` for manual verification.
- Add FastAPI `/health` and `/version` endpoints for deployment and CI verification.

### 11) Testing, quality, and non-functional controls
- Python unit tests for validation and chain ladder deterministic functions (edge triangles + known fixtures).
- Integration tests for full workflow: dataset -> Convex trigger -> FastAPI compute -> persisted Convex outputs.
- Skill-system tests:
  - validate schema and checksum of skill files
  - verify skill version rollout/rollback behavior
  - verify policy changes alter behavior/output narrative as intended without changing deterministic numeric core
- Agent plugin tests:
  - registry discovery and activation/deactivation behavior
  - capability matching and workflow composition
  - hot-swap test (replace one agent implementation with another conforming implementation)
  - remove-agent test (graceful fallback/error path without orchestrator code changes)
- LangGraph tests:
  - node transition correctness and conditional edge routing
  - checkpoint and resume behavior
  - deterministic replay for the same inputs/skill/agent versions
- Add runtime guards:
  - input schema validation
  - deterministic result checks (no NaN/Infinity)
  - timeout/retry behavior for Convex->FastAPI calls
- Capture audit payloads for: input checksum, method name, assumptions, tool version, skill version, agent version, output checksum, external request ID.

## Deliverables by Phase
- **Phase 1 (Foundation):** Auth wiring, FastAPI service bootstrap, skill contract/loader, agent plugin contract/registry, LangGraph runtime skeleton, schema expansion, deterministic compute modules, baseline tests.
- **Phase 2 (Single Agent MVP):** Reserving workflow implemented as LangGraph with skill-governed behavior and persisted deterministic outputs.
- **Phase 3 (Multi-Agent Plug-and-Play):** Expand LangGraph with capability-based agent composition for Pricing/Risk/Reporting.

## File-Level Starting Points
- Existing base wiring:
  - [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/schema.ts)
  - [`/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts`](/Users/rohanyashraj/Documents/GitHub/actuarial_agents/convex/auth.config.ts)
- Planned additions:
  - `convex/reserving.ts`
  - `backend/actuarial_api/main.py`
  - `backend/actuarial_api/skills/skill_schema.py`
  - `backend/actuarial_api/skills/skill_loader.py`
  - `backend/actuarial_api/skills/registry.py`
  - `backend/actuarial_api/agents/base.py`
  - `backend/actuarial_api/agents/registry.py`
  - `backend/actuarial_api/agents/capability_manifest.py`
  - `backend/actuarial_api/workflows/state.py`
  - `backend/actuarial_api/workflows/graph_builder.py`
  - `backend/actuarial_api/workflows/nodes/`
  - `backend/actuarial_api/workflows/checkpoints.py`
  - `backend/actuarial_api/routers/reserving.py`
  - `backend/actuarial_api/models/contracts.py`
  - `backend/actuarial_api/services/actuarial/triangle_validation.py`
  - `backend/actuarial_api/services/actuarial/chain_ladder.py`
  - `backend/actuarial_api/services/orchestrator.py`
  - Python and Convex integration tests

## Acceptance Criteria
- A signed-in user can trigger a reserving run and receive deterministic `ibnr`, `ultimateLosses`, and diagnostics.
- Every run is auditable end-to-end (inputs, method, assumptions, versions, outputs).
- No numeric computation is performed by LLM paths.
- FastAPI service is the execution backend for reserving workflow, with Convex as app-layer state and access control.
- Agent behavior and output policy can be changed by updating versioned skill files without code changes.
- Every run records the exact skill version and policy hash used.
- Adding/removing an agent is plug-and-play via registry/config updates and does not require modifying core orchestration code.
- LangGraph is the default orchestration runtime for reserving and multi-agent workflows.
- The graph/orchestration module is structured so Pricing/Risk agents can be added without schema redesign.