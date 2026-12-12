import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const requestStatus = v.union(
  v.literal("Searching"),
  v.literal("Provider Matched"),
  v.literal("Outreach Sent"),
  v.literal("Provider Replied"),
  v.literal("Confirmed"),
);

export default defineSchema({
  requests: defineTable({
    ownerId: v.string(),
    category: v.string(),
    title: v.string(),
    provider: v.optional(v.string()),
    thaiMessage: v.optional(v.string()),
    thread: v.optional(
      v.array(
        v.object({
          id: v.string(),
          role: v.union(v.literal("assistant"), v.literal("provider")),
          thai: v.string(),
          english: v.string(),
          phonetic: v.optional(v.string()),
          at: v.number(),
        }),
      ),
    ),
    status: requestStatus,
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_owner", ["ownerId", "updatedAt"]),
});
