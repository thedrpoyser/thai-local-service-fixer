import { createHmac, timingSafeEqual } from "node:crypto";
import { getIdentity } from "../cursor/identity";

const PASS_COOKIE = "tlsf_pass";
const PASS_TTL_MS = 12 * 60 * 60 * 1000;

const COOKIE = "tlsf_desk";
const buckets = new Map<string, { count: number; reset: number }>();

export async function paidCaller(request: Request): Promise<string | null> {
  const identity = await getIdentity(request);
  if (!identity.verified || identity.simulated || !identity.sub) return null;
  return identity.sub;
}

export function passcodeMatches(input: string): boolean {
  const expected = process.env.DEMO_ACCESS_CODE ?? "";
  if (expected.length < 4 || input.length < 4 || input.length > 80) return false;
  const given = Buffer.from(input);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) {
    timingSafeEqual(wanted, wanted);
    return false;
  }
  return timingSafeEqual(given, wanted);
}

export function demoCookieValid(request: Request): boolean {
  const token = cookieValue(request.headers.get("cookie"), PASS_COOKIE);
  if (!token) return false;
  const secret = process.env.DEMO_ACCESS_CODE ?? "";
  if (secret.length < 4) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const given = Buffer.from(parts[2]);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) return false;
  return timingSafeEqual(given, wanted);
}

export function demoSessionCookie(request: Request): string {
  const secret = process.env.DEMO_ACCESS_CODE ?? "";
  const expiresAt = Date.now() + PASS_TTL_MS;
  const payload = `v1.${expiresAt}`;
  const mac = createHmac("sha256", secret).update(payload).digest("base64url");
  const secure = request.url.startsWith("https:") || request.headers.get("x-forwarded-proto") === "https";
  return `${PASS_COOKIE}=${payload}.${mac}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(PASS_TTL_MS / 1000)}${secure ? "; Secure" : ""}`;
}

export async function allowPaid(request: Request): Promise<{ ok: boolean; id: string; headers: Headers }> {
  const desk = openDesk(request);
  const signedIn = await paidCaller(request);
  return { ok: Boolean(signedIn) || demoCookieValid(request), id: signedIn ?? desk.ownerId, headers: desk.headers };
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

export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",") ?? [];
  const candidates = [
    ...forwarded,
    request.headers.get("x-real-ip") ?? "",
    request.headers.get("cf-connecting-ip") ?? "",
  ];
  for (const candidate of candidates) {
    const address = candidate.trim();
    if (isIp(address)) return address.slice(0, 80);
  }
  return "unknown";
}

export function limited(
  request: Request,
  bucket: string,
  perAddress: number,
  globalCap: number,
  headers: Headers,
  windowMs = 10 * 60 * 1000,
): Response | null {
  const address = clientAddress(request);
  const addressOk = take(`${bucket}:ip:${address}`, perAddress, windowMs);
  const globalOk = take(`${bucket}:global`, globalCap, windowMs);
  if (addressOk && globalOk) return null;
  return Response.json(
    { error: "Too many requests. Wait a few minutes and try again." },
    { status: 429, headers },
  );
}

function isIp(value: string): boolean {
  if (!value || value.length > 80) return false;
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split(".").every((part) => Number(part) <= 255);
  }
  return /^[0-9a-fA-F:]+$/.test(value) && value.includes(":");
}

function readCookie(header: string | null): string | null {
  const value = cookieValue(header, COOKIE);
  if (value && /^[a-f0-9]{32}$/.test(value)) return value;
  return null;
}

function cookieValue(header: string | null, cookieName: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === cookieName) return rest.join("=");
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
