# Actuarial Agents (Reserving-First MVP)

This repository implements a reserving-first, multi-agent architecture with:

- Next.js + Clerk frontend
- Convex for app-layer state, auth-boundary, and workflow persistence
- FastAPI (Python) backend for deterministic actuarial compute
- LangGraph as the orchestration runtime
- Skill-file driven behavior policy (versioned skill profiles)

## 1) Prerequisites

- Node.js 20+
- npm 10+
- Python 3.12+
- [uv](https://docs.astral.sh/uv/getting-started/installation/)
- Convex account + deployment
- Clerk app configured for the frontend

## 2) Environment Variables

Create/update `.env.local` in project root:

```bash
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...
CLERK_JWT_ISSUER_DOMAIN=...

# Convex
CONVEX_DEPLOYMENT=...
NEXT_PUBLIC_CONVEX_URL=...
NEXT_PUBLIC_CONVEX_SITE_URL=...

# FastAPI service integration
FASTAPI_BASE_URL=http://127.0.0.1:8000
SERVICE_SHARED_SECRET=your-shared-secret
```

Create `backend/.env`:

```bash
SERVICE_SHARED_SECRET=your-shared-secret
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash
```

`SERVICE_SHARED_SECRET` must match in root `.env.local` and `backend/.env`.

Also set required secrets in Convex dashboard env variables for your deployment:

- `CLERK_JWT_ISSUER_DOMAIN`
- `FASTAPI_BASE_URL`
- `SERVICE_SHARED_SECRET`

## 3) Install Dependencies

Install JS dependencies:

```bash
npm install
```

Set up Python backend with `uv`:

```bash
cd backend
uv sync
cd ..
```

## 4) Run the Application

Use three terminals:

Terminal 1 (Next.js + Convex):

```bash
npm run dev
```

Terminal 2 (FastAPI via uv):

```bash
npm run dev:api
```

Terminal 3 (optional, tests):

```bash
npm run test:python
```

## 5) Test Frontend Flow

1. Open `http://localhost:3000`
2. Sign in with Clerk
3. In **Reserving Workflow Tester**:
   - set dataset name
   - provide triangle JSON payload
   - click **Create Dataset + Run Reserving**
4. Select a run in **Recent Runs** and inspect the output in **Selected Run Details**

The frontend calls Convex functions, which call FastAPI for deterministic reserving compute and persist audit/results back into Convex.

## 6) Key Commands

```bash
# TypeScript check
npx tsc --noEmit

# Python tests (uv)
npm run test:python

# Lint (note: current repo has an ESLint/react plugin compatibility issue unrelated to this workflow)
npm run lint
```

## 7) Core Paths

- Frontend test page: `app/page.tsx`
- Convex reserving API/orchestration: `convex/reserving.ts`
- Convex schema: `convex/schema.ts`
- FastAPI app: `backend/actuarial_api/main.py`
- FastAPI reserving route: `backend/actuarial_api/routers/reserving.py`
- LangGraph flow: `backend/actuarial_api/workflows/graph_builder.py`
- Skills: `backend/actuarial_api/skills/`
- Agent plugin registry: `backend/actuarial_api/agents/`
