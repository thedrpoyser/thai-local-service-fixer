const ISSUER = "https://api.cursor.com/apps/identity";

type Jwk = JsonWebKey & { kid?: string };

let cachedKeys: { keys: Jwk[]; fetchedAt: number } | null = null;

export async function assertViewer(token: string): Promise<void> {
  if (!token || token.length > 8000) throw new Error("Unauthorized");
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Unauthorized");
  const header = parseJson(parts[0]);
  const payload = parseJson(parts[1]);
  if (!header || !payload) throw new Error("Unauthorized");
  if (header.alg !== "RS256" || typeof header.kid !== "string") throw new Error("Unauthorized");
  if (payload.iss !== ISSUER) throw new Error("Unauthorized");
  const expiresAt = typeof payload.exp === "number" ? payload.exp : Number(payload.exp);
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 < Date.now() - 60_000) throw new Error("Unauthorized");
  const key = await signingKey(header.kid);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    copyBytes(base64UrlToBytes(parts[2])),
    copyBytes(new TextEncoder().encode(`${parts[0]}.${parts[1]}`)),
  );
  if (!valid) throw new Error("Unauthorized");
}

async function signingKey(kid: string): Promise<CryptoKey> {
  const now = Date.now();
  if (!cachedKeys || now - cachedKeys.fetchedAt > 10 * 60 * 1000) {
    const response = await fetch(`${ISSUER}/keys`);
    if (!response.ok) throw new Error("Unauthorized");
    const body = (await response.json()) as { keys?: Jwk[] };
    cachedKeys = { keys: body.keys ?? [], fetchedAt: now };
  }
  const jwk = cachedKeys.keys.find((key) => key.kid === kid);
  if (!jwk) throw new Error("Unauthorized");
  return crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
}

function parseJson(segment: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment))) as unknown;
    if (value && typeof value === "object") return value as Record<string, unknown>;
  } catch {
    return null;
  }
  return null;
}

function copyBytes(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
