export const REQUEST_STATUSES = [
  "Searching",
  "Provider Matched",
  "Outreach Sent",
  "Provider Replied",
  "Confirmed",
] as const;

export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export type Politeness = "khrap" | "kha";

export type CategoryId = "immigration" | "handyman" | "scooter" | "clinic" | "custom";

export type ThaiAddress = {
  nameTh: string;
  nameEn: string;
  number: string;
  moo: string;
  soi: string;
  road: string;
  tambon: string;
  amphoe: string;
  province: string;
  postcode: string;
  mapsQuery: string;
};

export type Provider = {
  id: string;
  name: string;
  nameTh: string;
  area: string;
  hours: string;
  price: string;
  phone?: string;
  url?: string;
  why: string;
  tags: string[];
  source: "curated" | "exa";
  address: ThaiAddress | null;
  addressMode: "place" | "your-address";
};

export type Rule = {
  title: string;
  detail: string;
};

export type SearchHighlight = {
  title: string;
  url: string;
  text: string;
};

export type SearchResponse = {
  mode: "live" | "demo";
  fallback: boolean;
  signInForLive?: boolean;
  providers: Provider[];
  rules: Rule[];
  highlights: SearchHighlight[];
};

export type Script = {
  thai: string;
  phonetic: string;
  english: string;
};

export type ChatRole = "assistant" | "provider";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  thai: string;
  english: string;
  phonetic?: string;
  at: number;
};

export type RequestRecord = {
  id: string;
  category: string;
  title: string;
  provider?: string;
  thaiMessage?: string;
  thread?: ChatMessage[];
  status: RequestStatus;
  createdAt: number;
  updatedAt: number;
};

export function isRequestStatus(value: unknown): value is RequestStatus {
  return REQUEST_STATUSES.some((status) => status === value);
}
