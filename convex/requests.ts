import { actionGeneric, internalMutationGeneric, internalQueryGeneric, makeFunctionReference } from "convex/server";
import { v } from "convex/values";

const status = v.union(
  v.literal("Searching"),
  v.literal("Provider Matched"),
  v.literal("Outreach Sent"),
  v.literal("Provider Replied"),
  v.literal("Confirmed"),
);

const chatMessage = v.object({
  id: v.string(),
  role: v.union(v.literal("assistant"), v.literal("provider")),
  thai: v.string(),
  english: v.string(),
  phonetic: v.optional(v.string()),
  at: v.number(),
});

function assertServer(secret: string): void {
  const expected = process.env.CONVEX_SERVER_SECRET ?? "";
  if (expected.length < 16 || secret.length !== expected.length || !sameText(secret, expected)) {
    throw new Error("Unauthorized");
  }
}

function sameText(left: string, right: string): boolean {
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export const listRows = internalQueryGeneric({
  args: { serverSecret: v.string(), ownerId: v.string() },
  handler: async (ctx, args) => {
    assertServer(args.serverSecret);
    if (!args.ownerId) throw new Error("Unauthorized");
    const rows = await ctx.db
      .query("requests")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .order("desc")
      .take(20);
    return rows.filter((row) => row.ownerId === args.ownerId);
  },
});

export const insertRow = internalMutationGeneric({
  args: {
    serverSecret: v.string(),
    ownerId: v.string(),
    category: v.string(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverSecret);
    if (!args.ownerId) throw new Error("Unauthorized");
    const now = Date.now();
    return await ctx.db.insert("requests", {
      ownerId: args.ownerId,
      category: args.category.slice(0, 40),
      title: args.title.slice(0, 120),
      status: "Searching",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const patchRow = internalMutationGeneric({
  args: {
    serverSecret: v.string(),
    ownerId: v.string(),
    id: v.id("requests"),
    status,
    provider: v.optional(v.string()),
    thaiMessage: v.optional(v.string()),
    thread: v.optional(v.array(chatMessage)),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverSecret);
    if (!args.ownerId) throw new Error("Unauthorized");
    const existing = await ctx.db.get(args.id);
    if (!existing || existing.ownerId !== args.ownerId) return null;
    const thread = args.thread?.slice(0, 12).map((message) => ({
      id: message.id.slice(0, 40),
      role: message.role,
      thai: message.thai.slice(0, 500),
      english: message.english.slice(0, 500),
      phonetic: message.phonetic?.slice(0, 500),
      at: message.at,
    }));
    await ctx.db.patch(args.id, {
      status: args.status,
      provider: (args.provider ?? existing.provider)?.slice(0, 120),
      thaiMessage: (args.thaiMessage ?? existing.thaiMessage)?.slice(0, 700),
      thread: thread ?? existing.thread,
      updatedAt: Date.now(),
    });
    return args.id;
  },
});

const listRowsRef = makeFunctionReference<"query">("requests:listRows");
const insertRowRef = makeFunctionReference<"mutation">("requests:insertRow");
const patchRowRef = makeFunctionReference<"mutation">("requests:patchRow");

export const list = actionGeneric({
  args: { serverSecret: v.string(), ownerId: v.string() },
  handler: async (ctx, args) => {
    assertServer(args.serverSecret);
    if (!args.ownerId) throw new Error("Unauthorized");
    const rows: Array<{ ownerId: string }> = await ctx.runQuery(listRowsRef, {
      serverSecret: args.serverSecret,
      ownerId: args.ownerId,
    });
    return rows.filter((row) => row.ownerId === args.ownerId);
  },
});

export const create = actionGeneric({
  args: {
    serverSecret: v.string(),
    ownerId: v.string(),
    category: v.string(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverSecret);
    return await ctx.runMutation(insertRowRef, args);
  },
});

export const update = actionGeneric({
  args: {
    serverSecret: v.string(),
    ownerId: v.string(),
    id: v.id("requests"),
    status,
    provider: v.optional(v.string()),
    thaiMessage: v.optional(v.string()),
    thread: v.optional(v.array(chatMessage)),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverSecret);
    if (!args.ownerId) throw new Error("Unauthorized");
    return await ctx.runMutation(patchRowRef, {
      serverSecret: args.serverSecret,
      ownerId: args.ownerId,
      id: args.id,
      status: args.status,
      provider: args.provider,
      thaiMessage: args.thaiMessage,
      thread: args.thread,
    });
  },
});
