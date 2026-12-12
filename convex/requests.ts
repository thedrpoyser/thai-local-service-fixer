import { actionGeneric, internalMutationGeneric, internalQueryGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import { assertViewer } from "./auth";

const status = v.union(
  v.literal("Searching"),
  v.literal("Provider Matched"),
  v.literal("Voice Note Ready"),
  v.literal("Sent"),
  v.literal("Resolved"),
);

export const listRows = internalQueryGeneric({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("requests").withIndex("by_updated").order("desc").take(20);
  },
});

export const insertRow = internalMutationGeneric({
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

export const patchRow = internalMutationGeneric({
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

const listRowsRef = makeFunctionReference<"query">("requests:listRows");
const insertRowRef = makeFunctionReference<"mutation">("requests:insertRow");
const patchRowRef = makeFunctionReference<"mutation">("requests:patchRow");

export const list = actionGeneric({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await assertViewer(args.token);
    return await ctx.runQuery(listRowsRef, {});
  },
});

export const create = actionGeneric({
  args: {
    token: v.string(),
    category: v.string(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    await assertViewer(args.token);
    const id = await ctx.runMutation(insertRowRef, {
      category: args.category,
      title: args.title,
    });
    return id;
  },
});

export const update = actionGeneric({
  args: {
    token: v.string(),
    id: v.id("requests"),
    status,
    provider: v.optional(v.string()),
    thaiMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertViewer(args.token);
    return await ctx.runMutation(patchRowRef, {
      id: args.id,
      status: args.status,
      provider: args.provider,
      thaiMessage: args.thaiMessage,
    });
  },
});
