import { getIdentity } from "../cursor/identity";

export type Gate = { ownerId: string };

export async function authorize(request: Request): Promise<Gate> {
  const identity = await getIdentity(request);
  if (identity.verified && identity.sub) return { ownerId: identity.sub };
  return { ownerId: "demo" };
}
