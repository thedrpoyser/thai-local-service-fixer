import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const requestStatus = v.union(
  v.literal("Searching"),
  v.literal("Provider Matched"),
  v.literal("Voice Note Ready"),
  v.literal("Sent"),
  v.literal("Resolved"),
);

export default defineSchema({
  requests: defineTable({
    ownerId: v.string(),
    category: v.string(),
    title: v.string(),
    provider: v.optional(v.string()),
    thaiMessage: v.optional(v.string()),
    status: requestStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_owner", ["ownerId", "updatedAt"]),
});
