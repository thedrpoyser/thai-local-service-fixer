import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";
import { connection } from "next/server";
import { clientAddress, limited, openDesk } from "@/lib/access";
import { cleanThread } from "@/lib/thread";
import type { RequestStatus } from "@/lib/types";

const STATUSES: RequestStatus[] = [
  "Searching",
  "Provider Matched",
  "Outreach Sent",
  "Provider Replied",
  "Confirmed",
];

export async function GET(request: Request) {
  const desk = openDesk(request);
  const stop = limited(clientAddress(request), "requests", 30, desk.headers);
  if (stop) return stop;
  await connection();
  return Response.json(await listFor(desk.ownerId), { headers: desk.headers });
}

export async function POST(request: Request) {
  const desk = openDesk(request);
  const stop = limited(clientAddress(request), "requests", 30, desk.headers);
  if (stop) return stop;
  const body = await readJson(request);
  const category = stringField(body, "category", 40);
  const title = stringField(body, "title", 120);
  if (!category || !title) {
    return Response.json({ error: "Category and title are required." }, { status: 400, headers: desk.headers });
  }

  const client = convexClient();
  const secret = serverSecret();
  if (!client || !secret) return Response.json({ mode: "local", requests: [] }, { headers: desk.headers });

  try {
    const id = await client.action(anyApi.requests.create, {
      serverSecret: secret,
      ownerId: desk.ownerId,
      category,
      title,
    });
    const requests = await ownedList(client, secret, desk.ownerId);
    return Response.json({ mode: "convex", id: String(id), requests }, { headers: desk.headers });
  } catch {
    return Response.json({ mode: "local", fallback: true, requests: [] }, { headers: desk.headers });
  }
}

export async function PATCH(request: Request) {
  const desk = openDesk(request);
  const stop = limited(clientAddress(request), "requests", 30, desk.headers);
  if (stop) return stop;
  const body = await readJson(request);
  const id = stringField(body, "id");
  const status = stringField(body, "status");
  if (!id || !isStatus(status)) {
    return Response.json({ error: "A request id and status are required." }, { status: 400, headers: desk.headers });
  }

  const client = convexClient();
  const secret = serverSecret();
  if (!client || !secret) return Response.json({ mode: "local", requests: [] }, { headers: desk.headers });

  try {
    const thread = cleanThread(body.thread);
    const updated = await client.action(anyApi.requests.update, {
      serverSecret: secret,
      ownerId: desk.ownerId,
      id,
      status,
      provider: stringField(body, "provider", 120) || undefined,
      thaiMessage: stringField(body, "thaiMessage", 700) || undefined,
      ...(thread ? { thread } : {}),
    });
    if (!updated) {
      return Response.json({ error: "Not found" }, { status: 404, headers: desk.headers });
    }
    const requests = await ownedList(client, secret, desk.ownerId);
    return Response.json({ mode: "convex", requests }, { headers: desk.headers });
  } catch {
    return Response.json({ mode: "local", fallback: true, requests: [] }, { headers: desk.headers });
  }
}

async function listFor(ownerId: string) {
  const client = convexClient();
  const secret = serverSecret();
  if (!client || !secret) return { mode: "local" as const, requests: [] };
  try {
    const requests = await ownedList(client, secret, ownerId);
    return { mode: "convex" as const, requests };
  } catch {
    return { mode: "local" as const, fallback: true, requests: [] };
  }
}

async function ownedList(client: ConvexHttpClient, secret: string, ownerId: string) {
  const rows = await client.action(anyApi.requests.list, { serverSecret: secret, ownerId });
  return visibleTo(rows, ownerId);
}

function visibleTo(rows: unknown, ownerId: string) {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const doc = item as Record<string, unknown>;
    if (doc.ownerId !== ownerId) return [];
    const { ownerId: _owner, ...rest } = doc;
    return [rest];
  });
}

function convexClient(): ConvexHttpClient | null {
  const url = (process.env.CONVEX_URL || "").trim();
  if (!url.startsWith("https://")) return null;
  return new ConvexHttpClient(url);
}

function serverSecret(): string | null {
  const secret = (process.env.CONVEX_SERVER_SECRET || "").trim();
  if (secret.length < 16) return null;
  return secret;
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

function stringField(body: Record<string, unknown>, key: string, max = 120): string {
  const value = body[key];
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isStatus(value: string): value is RequestStatus {
  return STATUSES.some((item) => item === value);
}
