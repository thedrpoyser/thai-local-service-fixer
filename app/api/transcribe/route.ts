import { limited, paidCaller } from "@/lib/access";

const MAX_BYTES = 1_500_000;

export async function POST(request: Request) {
  const caller = await paidCaller(request);
  const headers = new Headers({ "cache-control": "private, no-store" });
  if (!caller) {
    return Response.json({ text: "", mode: "demo", signInForLive: true }, { headers });
  }
  const stop = limited(caller, "transcribe", 8, headers);
  if (stop) return stop;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Send an audio recording." }, { status: 400, headers });
  }

  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size < 1 || audio.size > MAX_BYTES) {
    return Response.json({ error: "Keep the recording under a few seconds." }, { status: 400, headers });
  }

  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    return Response.json({ text: "", mode: "demo" }, { headers });
  }

  try {
    const body = new FormData();
    body.set("model_id", "scribe_v1");
    body.set("file", audio, audio.name || "errand.webm");
    const upstream = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
      method: "POST",
      headers: { "xi-api-key": key },
      body,
      signal: AbortSignal.timeout(20000),
    });
    if (!upstream.ok) {
      return Response.json({ text: "", mode: "demo", fallback: true }, { headers });
    }
    const payload = (await upstream.json()) as { text?: string };
    const text = (payload.text ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    return Response.json({ text, mode: text ? "live" : "demo" }, { headers });
  } catch {
    return Response.json({ text: "", mode: "demo", fallback: true }, { headers });
  }
}
