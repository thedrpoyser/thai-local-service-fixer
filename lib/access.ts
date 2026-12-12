import { getIdentity } from "../cursor/identity";

const COOKIE = "tlsf_desk";
const buckets = new Map<string, { count: number; reset: number }>();

export async function paidCaller(request: Request): Promise<string | null> {
  const identity = await getIdentity(request);
  if (!identity.verified || identity.simulated || !identity.sub) return null;
  return identity.sub;
}

export function openDesk(request: Request): { ownerId: string; headers: Headers } {
  const headers = new Headers({ "cache-control": "private, no-store" });
  const current = readCookie(request.headers.get("cookie"));
  if (current) return { ownerId: current, headers };
  const ownerId = crypto.randomUUID().replace(/-/g, "");
  const secure = request.url.startsWith("https:");
  headers.set(
    "set-cookie",
    `${COOKIE}=${ownerId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? "; Secure" : ""}`,
  );
  return { ownerId, headers };
}

export function limited(ownerId: string, bucket: string, limit: number, headers: Headers): Response | null {
  if (take(`${bucket}:${ownerId}`, limit, 10 * 60 * 1000)) return null;
  return Response.json(
    { error: "Too many requests. Wait a few minutes and try again." },
    { status: 429, headers },
  );
}

function readCookie(header: string | null): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== COOKIE) continue;
    const value = rest.join("=");
    if (/^[a-f0-9]{32}$/.test(value)) return value;
  }
  return null;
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
