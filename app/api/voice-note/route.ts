import { limited, paidCaller } from "@/lib/access";
import { connection } from "next/server";

const MALE_VOICE = "JBFqnCBsd6RMkjVDRZzb";
const FEMALE_VOICE = "21m00Tcm4TlvDq8ikWAM";
const MAX_CHARS = 700;

export async function POST(request: Request) {
  const caller = await paidCaller(request);
  const headers = new Headers({ "cache-control": "private, no-store" });
  if (caller) {
    const stop = limited(caller, "voice", 10, headers);
    if (stop) return stop;
  }
  let body: { text?: string; politeness?: string };
  try {
    body = (await request.json()) as { text?: string; politeness?: string };
  } catch {
    return Response.json({ error: "Expected JSON." }, { status: 400, headers });
  }

  const text = (body.text ?? "").trim();
  if (!text || text.length > MAX_CHARS) {
    return Response.json({ error: "Give a short Thai note to read." }, { status: 400, headers });
  }

  const key = caller ? process.env.ELEVENLABS_API_KEY : undefined;
  if (!key) {
    return Response.json({ ...demoVoice(false), signInForLive: !caller }, { headers });
  }

  const voiceId =
    process.env.ELEVENLABS_VOICE_ID || (body.politeness === "kha" ? FEMALE_VOICE : MALE_VOICE);

  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "content-type": "application/json",
          accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.8,
            style: 0.1,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(20000),
      },
    );

    if (!upstream.ok) {
      return Response.json(demoVoice(true), { headers });
    }

    const bytes = Buffer.from(await upstream.arrayBuffer());
    return Response.json(
      {
        mode: "live",
        source: "elevenlabs",
        model: "eleven_multilingual_v2",
        mimeType: "audio/mpeg",
        audioBase64: bytes.toString("base64"),
        fallback: false,
      },
      { headers },
    );
  } catch {
    return Response.json(demoVoice(true), { headers });
  }
}

export async function GET() {
  await connection();
  return Response.json({
    ok: true,
    route: "voice-note",
  });
}

function demoVoice(fallback: boolean) {
  return {
    mode: "demo" as const,
    source: "client" as const,
    model: null,
    mimeType: null,
    audioBase64: null,
    fallback,
  };
}
