import { demoSessionCookie, limited, openDesk, passcodeMatches } from "@/lib/access";

export async function POST(request: Request) {
  const desk = openDesk(request);
  const stop = limited(request, "demo-access", 5, 20, desk.headers, 15 * 60 * 1000);
  if (stop) return stop;

  let code = "";
  try {
    const body = (await request.json()) as { code?: string };
    code = typeof body.code === "string" ? body.code.trim() : "";
  } catch {
    code = "";
  }

  if (!passcodeMatches(code)) {
    const locked = limited(request, "demo-fail", 4, 12, desk.headers, 15 * 60 * 1000);
    if (locked) return locked;
    return Response.json({ ok: false }, { status: 401, headers: desk.headers });
  }

  desk.headers.append("set-cookie", demoSessionCookie(request));
  return Response.json({ ok: true }, { headers: desk.headers });
}
