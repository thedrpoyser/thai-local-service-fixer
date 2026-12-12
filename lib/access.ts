import { requireIdentity } from "../cursor/identity";

const buckets = new Map<string, { count: number; reset: number }>();

export type Gate = { ownerId: string };

export async function authorize(request: Request, bucket: string, limit: number): Promise<Gate | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (!identity.sub) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!take(`${bucket}:${identity.sub}`, limit, 10 * 60 * 1000)) {
    return Response.json(
      { error: "Too many requests. Wait a few minutes and try again." },
      { status: 429, headers: { "cache-control": "private, no-store" } },
    );
  }
  return { ownerId: identity.sub };
}

function take(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}
