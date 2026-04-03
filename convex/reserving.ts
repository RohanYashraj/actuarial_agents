import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";

function sha256(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `h_${Math.abs(hash).toString(16)}`;
}

async function requireTokenIdentifier(
  ctx: QueryCtx | MutationCtx | ActionCtx,
): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Authentication required");
  }
  return identity.tokenIdentifier;
}

export const createDataset = mutation({
  args: {
    name: v.string(),
    payload: v.any(),
    sourceType: v.optional(v.union(v.literal("manual"), v.literal("upload"), v.literal("api"))),
  },
  handler: async (ctx, args) => {
    const ownerTokenIdentifier = await requireTokenIdentifier(ctx);
    const checksum = sha256(JSON.stringify(args.payload));
    const datasetId = await ctx.db.insert("datasets", {
      ownerTokenIdentifier,
      name: args.name,
      checksum,
      payload: args.payload,
      version: 1,
      sourceType: args.sourceType ?? "manual",
      status: "active",
    });
    return datasetId;
  },
});

export const listMyRuns = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const ownerTokenIdentifier = await requireTokenIdentifier(ctx);
    const runs = await ctx.db
      .query("reservingRuns")
      .withIndex("by_ownerTokenIdentifier", (q) => q.eq("ownerTokenIdentifier", ownerTokenIdentifier))
      .order("desc")
      .take(args.limit ?? 20);
    return runs;
  },
});

export const getRunById = query({
  args: {
    runId: v.id("reservingRuns"),
  },
  handler: async (ctx, args) => {
    const ownerTokenIdentifier = await requireTokenIdentifier(ctx);
    const run = await ctx.db.get(args.runId);
    if (!run || run.ownerTokenIdentifier !== ownerTokenIdentifier) {
      return null;
    }

    const result = await ctx.db
      .query("reservingResults")
      .withIndex("by_reservingRunId", (q) => q.eq("reservingRunId", args.runId))
      .unique();

    const validation = await ctx.db
      .query("validationRuns")
      .withIndex("by_reservingRunId", (q) => q.eq("reservingRunId", args.runId))
      .unique();

    const logs = await ctx.db
      .query("agentRunLogs")
      .withIndex("by_reservingRunId", (q) => q.eq("reservingRunId", args.runId))
      .order("asc")
      .take(200);

    return { run, result, validation, logs };
  },
});

export const runReservingWorkflow = action({
  args: {
    datasetId: v.id("datasets"),
    method: v.optional(v.string()),
    assumptions: v.optional(v.any()),
    skillId: v.optional(v.string()),
    skillVersion: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Authentication required");
    }
    const ownerTokenIdentifier = identity.tokenIdentifier;

    const runId: Id<"reservingRuns"> = await ctx.runMutation(internal.reserving.createRun, {
      ownerTokenIdentifier,
      datasetId: args.datasetId,
      method: args.method ?? "chain_ladder",
      assumptions: args.assumptions ?? {},
      skillId: args.skillId,
      skillVersion: args.skillVersion,
    });

    await ctx.runMutation(internal.reserving.logStep, {
      ownerTokenIdentifier,
      runId,
      stage: "dispatch",
      eventType: "run_created",
      payload: { datasetId: args.datasetId },
    });

    try {
      await ctx.runMutation(internal.reserving.updateRunStatus, {
        ownerTokenIdentifier,
        runId,
        status: "running",
      });

      const dataset = await ctx.runQuery(internal.reserving.getOwnedDataset, {
        ownerTokenIdentifier,
        datasetId: args.datasetId,
      });
      if (!dataset) {
        throw new Error("Dataset not found or access denied");
      }

      const fastApiBaseUrl = process.env.FASTAPI_BASE_URL;
      const serviceSecret = process.env.SERVICE_SHARED_SECRET;
      if (!fastApiBaseUrl || !serviceSecret) {
        throw new Error("FASTAPI_BASE_URL and SERVICE_SHARED_SECRET must be configured");
      }

      const response = await fetch(`${fastApiBaseUrl}/api/v1/reserving/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-service-secret": serviceSecret,
        },
        body: JSON.stringify({
          runId,
          ownerTokenIdentifier,
          dataset: {
            datasetId: args.datasetId,
            name: dataset.name,
            checksum: dataset.checksum,
            payload: dataset.payload,
          },
          method: args.method ?? "chain_ladder",
          assumptions: args.assumptions ?? {},
          skillId: args.skillId ?? null,
          skillVersion: args.skillVersion ?? null,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`FastAPI call failed (${response.status}): ${text}`);
      }

      const result = (await response.json()) as {
        ibnr: number;
        ultimateLosses: number[];
        diagnostics: unknown;
        validation: { status: "passed" | "failed"; diagnostics: unknown; rulesVersion: string };
        narrative?: string;
        toolVersion: string;
        inputChecksum: string;
        outputChecksum: string;
        workflowVersion: string;
        policyHash?: string;
        agentId?: string;
        agentVersion?: string;
        capabilitySetHash?: string;
        externalRequestId?: string;
      };

      await ctx.runMutation(internal.reserving.persistOutcome, {
        ownerTokenIdentifier,
        runId,
        result,
      });

      await ctx.runMutation(internal.reserving.updateRunStatus, {
        ownerTokenIdentifier,
        runId,
        status: "succeeded",
      });

      await ctx.runMutation(internal.reserving.logStep, {
        ownerTokenIdentifier,
        runId,
        stage: "completed",
        eventType: "run_succeeded",
        payload: { toolVersion: result.toolVersion },
      });

      return { runId, status: "succeeded" as const };
    } catch (error) {
      await ctx.runMutation(internal.reserving.updateRunStatus, {
        ownerTokenIdentifier,
        runId,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      });

      await ctx.runMutation(internal.reserving.logStep, {
        ownerTokenIdentifier,
        runId,
        stage: "failed",
        eventType: "run_failed",
        payload: { error: error instanceof Error ? error.message : "Unknown error" },
      });

      throw error;
    }
  },
});

export const createRun = internalMutation({
  args: {
    ownerTokenIdentifier: v.string(),
    datasetId: v.id("datasets"),
    method: v.string(),
    assumptions: v.any(),
    skillId: v.optional(v.string()),
    skillVersion: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const runId = await ctx.db.insert("reservingRuns", {
      ownerTokenIdentifier: args.ownerTokenIdentifier,
      datasetId: args.datasetId,
      status: "created",
      method: args.method,
      assumptions: args.assumptions,
      toolVersion: "pending",
      workflowVersion: "v1",
      skillId: args.skillId,
      skillVersion: args.skillVersion,
    });
    return runId;
  },
});

export const updateRunStatus = internalMutation({
  args: {
    ownerTokenIdentifier: v.string(),
    runId: v.id("reservingRuns"),
    status: v.union(
      v.literal("created"),
      v.literal("queued"),
      v.literal("running"),
      v.literal("succeeded"),
      v.literal("failed"),
    ),
    errorMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const run = await ctx.db.get(args.runId);
    if (!run || run.ownerTokenIdentifier !== args.ownerTokenIdentifier) {
      throw new Error("Run not found or unauthorized");
    }
    await ctx.db.patch(args.runId, {
      status: args.status,
      errorMessage: args.errorMessage,
    });
  },
});

export const persistOutcome = internalMutation({
  args: {
    ownerTokenIdentifier: v.string(),
    runId: v.id("reservingRuns"),
    result: v.object({
      ibnr: v.number(),
      ultimateLosses: v.array(v.number()),
      diagnostics: v.any(),
      validation: v.object({
        status: v.union(v.literal("passed"), v.literal("failed")),
        diagnostics: v.any(),
        rulesVersion: v.string(),
      }),
      narrative: v.optional(v.string()),
      toolVersion: v.string(),
      inputChecksum: v.string(),
      outputChecksum: v.string(),
      workflowVersion: v.string(),
      policyHash: v.optional(v.string()),
      agentId: v.optional(v.string()),
      agentVersion: v.optional(v.string()),
      capabilitySetHash: v.optional(v.string()),
      externalRequestId: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const run = await ctx.db.get(args.runId);
    if (!run || run.ownerTokenIdentifier !== args.ownerTokenIdentifier) {
      throw new Error("Run not found or unauthorized");
    }

    await ctx.db.insert("validationRuns", {
      ownerTokenIdentifier: args.ownerTokenIdentifier,
      datasetId: run.datasetId,
      reservingRunId: args.runId,
      status: args.result.validation.status,
      diagnostics: args.result.validation.diagnostics,
      rulesVersion: args.result.validation.rulesVersion,
    });

    await ctx.db.insert("reservingResults", {
      ownerTokenIdentifier: args.ownerTokenIdentifier,
      reservingRunId: args.runId,
      ibnr: args.result.ibnr,
      ultimateLosses: args.result.ultimateLosses,
      diagnostics: args.result.diagnostics,
      narrative: args.result.narrative,
      inputChecksum: args.result.inputChecksum,
      outputChecksum: args.result.outputChecksum,
      toolVersion: args.result.toolVersion,
    });

    await ctx.db.patch(args.runId, {
      toolVersion: args.result.toolVersion,
      workflowVersion: args.result.workflowVersion,
      policyHash: args.result.policyHash,
      agentId: args.result.agentId,
      agentVersion: args.result.agentVersion,
      capabilitySetHash: args.result.capabilitySetHash,
      externalRequestId: args.result.externalRequestId,
    });
  },
});

export const logStep = internalMutation({
  args: {
    ownerTokenIdentifier: v.string(),
    runId: v.id("reservingRuns"),
    stage: v.string(),
    eventType: v.string(),
    payload: v.any(),
    apiCallId: v.optional(v.string()),
    externalRequestId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("agentRunLogs", {
      ownerTokenIdentifier: args.ownerTokenIdentifier,
      reservingRunId: args.runId,
      stage: args.stage,
      eventType: args.eventType,
      payload: args.payload,
      apiCallId: args.apiCallId,
      externalRequestId: args.externalRequestId,
    });
  },
});

export const getOwnedDataset = internalQuery({
  args: {
    ownerTokenIdentifier: v.string(),
    datasetId: v.id("datasets"),
  },
  handler: async (ctx, args) => {
    const dataset = await ctx.db.get(args.datasetId);
    if (!dataset || dataset.ownerTokenIdentifier !== args.ownerTokenIdentifier) {
      return null;
    }
    return dataset;
  },
});
