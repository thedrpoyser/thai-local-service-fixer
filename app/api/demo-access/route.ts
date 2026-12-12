import { clientAddress, demoSessionCookie, limited, openDesk, passcodeMatches } from "@/lib/access";

export async function POST(request: Request) {
  const desk = openDesk(request);
  const stop = limited(clientAddress(request), "demo-access", 5, desk.headers);
  if (stop) return stop;

  let code = "";
  try {
    const body = (await request.json()) as { code?: string };
    code = typeof body.code === "string" ? body.code.trim() : "";
  } catch {
    code = "";
  }

  if (!passcodeMatches(code)) {
    return Response.json({ ok: false }, { status: 401, headers: desk.headers });
  }

  desk.headers.append("set-cookie", demoSessionCookie(request));
  return Response.json({ ok: true }, { headers: desk.headers });
}
