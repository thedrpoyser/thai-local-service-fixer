import { NextResponse } from "next/server";
import { demoSessionCookie, limited, openDesk, passcodeMatches } from "@/lib/access";

export async function POST(request: Request) {
  const desk = openDesk(request);
  const stop = limited(request, "demo-access", 12, 80, desk.headers, 15 * 60 * 1000);
  if (stop) return stop;

  let code = "";
  try {
    const body = (await request.json()) as { code?: string };
    code = typeof body.code === "string" ? body.code.trim() : "";
  } catch {
    code = "";
  }

  if (!passcodeMatches(code)) {
    const locked = limited(request, "demo-fail", 8, 40, desk.headers, 15 * 60 * 1000);
    if (locked) return locked;
    return withCookies(NextResponse.json({ ok: false }, { status: 401 }), desk.headers);
  }

  const response = NextResponse.json({ ok: true });
  withCookies(response, desk.headers);
  response.headers.append("set-cookie", demoSessionCookie(request));
  return response;
}

function withCookies(response: NextResponse, headers: Headers): NextResponse {
  response.headers.set("cache-control", "private, no-store");
  for (const cookie of headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
