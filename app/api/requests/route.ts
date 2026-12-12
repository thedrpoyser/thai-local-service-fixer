import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";
import { connection } from "next/server";
import { authorize } from "@/lib/access";
import type { RequestStatus } from "@/lib/types";

const STATUSES: RequestStatus[] = [
  "Searching",
  "Provider Matched",
  "Voice Note Ready",
  "Sent",
  "Resolved",
];

export async function GET(request: Request) {
  const denied = await authorize(request, "requests", 80);
  if (denied) return denied;
  await connection();
  return Response.json(await listOrLocal(), { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const denied = await authorize(request, "requests", 80);
  if (denied) return denied;
  const body = await readJson(request);
  const category = stringField(body, "category");
  const title = stringField(body, "title");
  if (!category || !title) {
    return Response.json({ error: "Category and title are required." }, { status: 400 });
  }

  const client = convexClient();
  if (!client) return Response.json({ mode: "local", requests: [] });

  try {
    const id = await client.mutation(anyApi.requests.create, { category, title });
    const requests = await client.query(anyApi.requests.list, {});
    return Response.json({ mode: "convex", id: String(id), requests });
  } catch {
    return Response.json({ mode: "local", fallback: true, requests: [] });
  }
}

export async function PATCH(request: Request) {
  const denied = await authorize(request, "requests", 80);
  if (denied) return denied;
  const body = await readJson(request);
  const id = stringField(body, "id");
  const status = stringField(body, "status");
  if (!id || !isStatus(status)) {
    return Response.json({ error: "A request id and status are required." }, { status: 400 });
  }

  const client = convexClient();
  if (!client) return Response.json({ mode: "local", requests: [] });

  try {
    await client.mutation(anyApi.requests.update, {
      id,
      status,
      provider: stringField(body, "provider") || undefined,
      thaiMessage: stringField(body, "thaiMessage") || undefined,
    });
    const requests = await client.query(anyApi.requests.list, {});
    return Response.json({ mode: "convex", requests });
  } catch {
    return Response.json({ mode: "local", fallback: true, requests: [] });
  }
}

async function listOrLocal() {
  const client = convexClient();
  if (!client) return { mode: "local" as const, requests: [] };
  try {
    const requests = await client.query(anyApi.requests.list, {});
    return { mode: "convex" as const, requests };
  } catch {
    return { mode: "local" as const, fallback: true, requests: [] };
  }
}

function convexClient(): ConvexHttpClient | null {
  const url = (process.env.CONVEX_URL || process.env.NEXT_PUBLIC_CONVEX_URL || "").trim();
  if (!url) return null;
  return new ConvexHttpClient(url);
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = (await request.json()) as unknown;
    if (body && typeof body === "object") return body as Record<string, unknown>;
  } catch {
    return {};
  }
  return {};
}

function stringField(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value.trim() : "";
}

function isStatus(value: string): value is RequestStatus {
  return STATUSES.some((status) => status === value);
}
