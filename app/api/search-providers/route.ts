import { providersFor, rulesFor } from "@/lib/catalog";
import { limited, paidCaller } from "@/lib/access";
import { httpsUrl } from "@/lib/https";
import type { CategoryId, Provider, SearchHighlight, SearchResponse } from "@/lib/types";
import { connection } from "next/server";

const CATEGORIES: CategoryId[] = ["immigration", "handyman", "scooter", "clinic", "custom"];

type ExaHit = {
  title?: string;
  url?: string;
  highlights?: string[];
  text?: string;
};

export async function POST(request: Request) {
  const caller = await paidCaller(request);
  const headers = new Headers({ "cache-control": "private, no-store" });
  if (caller) {
    const stop = limited(caller, "search", 20, headers);
    if (stop) return stop;
  }
  let body: { category?: string; query?: string };
  try {
    body = (await request.json()) as { category?: string; query?: string };
  } catch {
    return Response.json({ error: "Expected JSON." }, { status: 400, headers });
  }

  const category = normalizeCategory(body.category);
  const query = (body.query ?? "").trim().slice(0, 300);
  if (query.length < 3) {
    return Response.json({ error: "Describe the errand in a few words." }, { status: 400, headers });
  }

  const key = caller ? process.env.EXA_API_KEY : undefined;
  if (!key) {
    return Response.json({ ...demoPayload(category, false), signInForLive: !caller }, { headers });
  }

  try {
    const upstream = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
      },
      body: JSON.stringify({
        query,
        type: "auto",
        numResults: 5,
        contents: {
          highlights: true,
          text: { maxCharacters: 500 },
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!upstream.ok) {
      return Response.json(demoPayload(category, true), { headers });
    }

    const payload = (await upstream.json()) as { results?: ExaHit[] };
    const providers = mapExa(payload.results ?? [], category);
    if (providers.length === 0) {
      return Response.json(demoPayload(category, true), { headers });
    }

    const highlights = (payload.results ?? []).slice(0, 3).map(toHighlight);
    const response: SearchResponse = {
      mode: "live",
      fallback: false,
      providers,
      rules: rulesFor(category),
      highlights,
    };
    return Response.json(response, { headers });
  } catch {
    return Response.json(demoPayload(category, true), { headers });
  }
}

export async function GET() {
  await connection();
  return Response.json({
    ok: true,
    route: "search-providers",
  });
}

function demoPayload(category: CategoryId, fallback: boolean): SearchResponse {
  return {
    mode: "demo",
    fallback,
    providers: providersFor(category),
    rules: rulesFor(category),
    highlights: [],
  };
}

function normalizeCategory(value: string | undefined): CategoryId {
  if (value && CATEGORIES.includes(value as CategoryId)) return value as CategoryId;
  return "custom";
}

function mapExa(results: ExaHit[], category: CategoryId): Provider[] {
  return results.slice(0, 5).map((hit, index) => {
    const snippet = snippetOf(hit);
    return {
      id: `exa-${category}-${index}`,
      name: cleanTitle(hit.title) || "Chiang Mai listing",
      nameTh: "",
      area: "Chiang Mai",
      hours: "Confirm on the listing",
      price: "Confirm when you message them",
      url: httpsUrl(hit.url) ?? undefined,
      why: snippet || "Live result from Exa. Open the listing before you go.",
      tags: ["Live", "Exa"],
      source: "exa",
      address: null,
      addressMode: "place",
    };
  });
}

function toHighlight(hit: ExaHit): SearchHighlight {
  return {
    title: cleanTitle(hit.title) || "Listing",
    url: httpsUrl(hit.url) ?? "",
    text: snippetOf(hit),
  };
}

function snippetOf(hit: ExaHit): string {
  const highlights = (hit.highlights ?? []).join(" ").replace(/\s+/g, " ").trim();
  if (highlights) return highlights.slice(0, 320);
  return (hit.text ?? "").replace(/\s+/g, " ").trim().slice(0, 320);
}

function cleanTitle(title: string | undefined): string {
  if (!title) return "";
  return title.replace(/\s+[|\-–—]\s+.*$/, "").trim();
}
