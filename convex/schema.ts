import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  numbers: defineTable({
    value: v.number(),
  }),
  datasets: defineTable({
    ownerTokenIdentifier: v.string(),
    name: v.string(),
    checksum: v.string(),
    payload: v.any(),
    version: v.number(),
    sourceType: v.union(v.literal("manual"), v.literal("upload"), v.literal("api")),
    status: v.union(v.literal("active"), v.literal("archived")),
  })
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"])
    .index("by_ownerTokenIdentifier_and_status", ["ownerTokenIdentifier", "status"]),
  validationRuns: defineTable({
    ownerTokenIdentifier: v.string(),
    datasetId: v.id("datasets"),
    reservingRunId: v.id("reservingRuns"),
    status: v.union(v.literal("passed"), v.literal("failed")),
    diagnostics: v.any(),
    rulesVersion: v.string(),
  })
    .index("by_reservingRunId", ["reservingRunId"])
    .index("by_datasetId", ["datasetId"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
  reservingRuns: defineTable({
    ownerTokenIdentifier: v.string(),
    datasetId: v.id("datasets"),
    status: v.union(
      v.literal("created"),
      v.literal("queued"),
      v.literal("running"),
      v.literal("succeeded"),
      v.literal("failed"),
    ),
    method: v.string(),
    assumptions: v.any(),
    toolVersion: v.string(),
    workflowVersion: v.string(),
    skillId: v.optional(v.string()),
    skillVersion: v.optional(v.string()),
    policyHash: v.optional(v.string()),
    agentId: v.optional(v.string()),
    agentVersion: v.optional(v.string()),
    capabilitySetHash: v.optional(v.string()),
    externalRequestId: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
  })
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"])
    .index("by_datasetId", ["datasetId"])
    .index("by_ownerTokenIdentifier_and_status", ["ownerTokenIdentifier", "status"]),
  reservingResults: defineTable({
    ownerTokenIdentifier: v.string(),
    reservingRunId: v.id("reservingRuns"),
    ibnr: v.number(),
    ultimateLosses: v.array(v.number()),
    diagnostics: v.any(),
    narrative: v.optional(v.string()),
    inputChecksum: v.string(),
    outputChecksum: v.string(),
    toolVersion: v.string(),
  })
    .index("by_reservingRunId", ["reservingRunId"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
  agentRunLogs: defineTable({
    ownerTokenIdentifier: v.string(),
    reservingRunId: v.id("reservingRuns"),
    stage: v.string(),
    eventType: v.string(),
    payload: v.any(),
    apiCallId: v.optional(v.string()),
    externalRequestId: v.optional(v.string()),
  })
    .index("by_reservingRunId", ["reservingRunId"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
  skillProfiles: defineTable({
    ownerTokenIdentifier: v.string(),
    skillId: v.string(),
    targetAgent: v.string(),
    activeVersion: v.string(),
    rolloutStatus: v.union(
      v.literal("active"),
      v.literal("canary"),
      v.literal("paused"),
      v.literal("deprecated"),
    ),
  })
    .index("by_skillId", ["skillId"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
  skillVersions: defineTable({
    ownerTokenIdentifier: v.string(),
    skillId: v.string(),
    version: v.string(),
    payload: v.any(),
    checksum: v.string(),
    createdBy: v.string(),
  })
    .index("by_skillId_and_version", ["skillId", "version"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
  agentProfiles: defineTable({
    ownerTokenIdentifier: v.string(),
    agentId: v.string(),
    agentType: v.string(),
    activeVersion: v.string(),
    lifecycleStatus: v.union(v.literal("active"), v.literal("inactive"), v.literal("deprecated")),
    rolloutPolicy: v.any(),
  })
    .index("by_agentId", ["agentId"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
  agentVersions: defineTable({
    ownerTokenIdentifier: v.string(),
    agentId: v.string(),
    version: v.string(),
    capabilityManifest: v.any(),
    capabilityManifestChecksum: v.string(),
  })
    .index("by_agentId_and_version", ["agentId", "version"])
    .index("by_ownerTokenIdentifier", ["ownerTokenIdentifier"]),
});
