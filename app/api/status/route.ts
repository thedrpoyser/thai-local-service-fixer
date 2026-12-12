import { authorize } from "@/lib/access";
import { connection } from "next/server";

export async function GET(request: Request) {
  const denied = await authorize(request, "status", 60);
  if (denied) return denied;
  await connection();
  return Response.json({
    exa: Boolean(process.env.EXA_API_KEY),
    elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY),
    voiceId: Boolean(process.env.ELEVENLABS_VOICE_ID),
    convex: Boolean(process.env.CONVEX_URL || process.env.NEXT_PUBLIC_CONVEX_URL),
  });
}
