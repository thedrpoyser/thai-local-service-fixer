import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

const status = v.union(
  v.literal("Searching"),
  v.literal("Provider Matched"),
  v.literal("Voice Note Ready"),
  v.literal("Sent"),
  v.literal("Resolved"),
);

export const list = queryGeneric({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("requests").withIndex("by_updated").order("desc").take(20);
  },
});

export const create = mutationGeneric({
  args: {
    category: v.string(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("requests", {
      category: args.category,
      title: args.title,
      status: "Searching",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutationGeneric({
  args: {
    id: v.id("requests"),
    status,
    provider: v.optional(v.string()),
    thaiMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return null;
    await ctx.db.patch(args.id, {
      status: args.status,
      provider: args.provider ?? existing.provider,
      thaiMessage: args.thaiMessage ?? existing.thaiMessage,
      updatedAt: Date.now(),
    });
    return args.id;
  },
});
