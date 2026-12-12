"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cleanThread } from "@/lib/thread";
import { isRequestStatus, type ChatMessage, type RequestRecord, type RequestStatus } from "@/lib/types";

const STORAGE_KEY = "tlsf-requests-v1";

type UpdateInput = {
  id: string;
  status: RequestStatus;
  provider?: string;
  thaiMessage?: string;
  thread?: ChatMessage[];
};

type Tracker = {
  requests: RequestRecord[];
  mode: "local" | "convex";
  ready: boolean;
  error: string | null;
  createRequest: (input: { category: string; title: string }) => Promise<string>;
  updateRequest: (input: UpdateInput) => Promise<void>;
};

const TrackerContext = createContext<Tracker | null>(null);

export function useTracker(): Tracker {
  const value = useContext(TrackerContext);
  if (!value) throw new Error("Tracker is missing");
  return value;
}

export function RequestsProvider({ children }: { children: ReactNode }) {
  return <ServerOrLocalTracker>{children}</ServerOrLocalTracker>;
}

function ServerOrLocalTracker({ children }: { children: ReactNode }) {
  const local = useLocalTracker();
  const [server, setServer] = useState<RequestRecord[] | null>(null);
  const [serverOn, setServerOn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/requests");
      if (!response.ok) return;
      const payload = (await response.json()) as { mode?: string; requests?: unknown; fallback?: boolean };
      if (payload.mode === "convex" && !payload.fallback) {
        setServerOn(true);
        setServer(asRecords(payload.requests));
        setError(null);
      }
    } catch {
      setError(null);
    }
  }, []);

  useEffect(() => {
    const start = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(start);
  }, [refresh]);

  useEffect(() => {
    if (!serverOn) return;
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(timer);
  }, [serverOn, refresh]);

  const createRequest = useCallback(
    async (input: { category: string; title: string }) => {
      if (!serverOn) return local.createRequest(input);
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload = (await response.json()) as { mode?: string; id?: string; requests?: unknown; fallback?: boolean };
      if (payload.mode !== "convex" || payload.fallback || !payload.id) {
        setServerOn(false);
        setError("Convex is not reachable. This errand is saved on this browser.");
        return local.createRequest(input);
      }
      setServer(asRecords(payload.requests));
      return payload.id;
    },
    [local, serverOn],
  );

  const updateRequest = useCallback(
    async (input: UpdateInput) => {
      if (!serverOn) {
        await local.updateRequest(input);
        return;
      }
      const response = await fetch("/api/requests", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload = (await response.json()) as { mode?: string; requests?: unknown; fallback?: boolean };
      if (payload.mode !== "convex" || payload.fallback) {
        setError("Convex did not save that update. The errand on screen is still fine.");
        return;
      }
      setServer(asRecords(payload.requests));
      setError(null);
    },
    [local, serverOn],
  );

  const value = useMemo<Tracker>(() => {
    if (!serverOn) return { ...local, error: error ?? local.error };
    return {
      requests: server ?? [],
      mode: "convex",
      ready: true,
      error,
      createRequest,
      updateRequest,
    };
  }, [serverOn, server, local, error, createRequest, updateRequest]);

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

function LocalTrackerProvider({ children }: { children: ReactNode }) {
  const value = useLocalTracker();
  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

function useLocalTracker(): Tracker {
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setRequests(parsed.filter(isRecord).slice(0, 20));
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  }, [ready, requests]);

  const createRequest = useCallback(async (input: { category: string; title: string }) => {
    const now = Date.now();
    const record: RequestRecord = {
      id: crypto.randomUUID(),
      category: input.category,
      title: input.title,
      status: "Searching",
      createdAt: now,
      updatedAt: now,
    };
    setRequests((current) => [record, ...current].slice(0, 20));
    return record.id;
  }, []);

  const updateRequest = useCallback(async (input: UpdateInput) => {
    setRequests((current) =>
      current.map((record) =>
        record.id === input.id
          ? {
              ...record,
              status: input.status,
              provider: input.provider ?? record.provider,
              thaiMessage: input.thaiMessage ?? record.thaiMessage,
              thread: input.thread ?? record.thread,
              updatedAt: Date.now(),
            }
          : record,
      ),
    );
  }, []);

  return useMemo<Tracker>(
    () => ({ requests, mode: "local", ready, error: null, createRequest, updateRequest }),
    [requests, ready, createRequest, updateRequest],
  );
}

function normalizeStatus(value: unknown): RequestStatus | null {
  if (value === "Voice Note Ready") return "Provider Matched";
  if (value === "Sent") return "Outreach Sent";
  if (value === "Resolved") return "Confirmed";
  return isRequestStatus(value) ? value : null;
}

function isRecord(value: unknown): value is RequestRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<RequestRecord> & { status?: unknown };
  const status = normalizeStatus(record.status);
  if (!status) return false;
  record.status = status;
  return (
    typeof record.id === "string" &&
    typeof record.category === "string" &&
    typeof record.title === "string" &&
    typeof record.createdAt === "number" &&
    typeof record.updatedAt === "number"
  );
}

function asRecords(value: unknown): RequestRecord[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const doc = item as Record<string, unknown>;
    if (typeof doc._id !== "string" || typeof doc.title !== "string" || typeof doc.category !== "string") return [];
    const status = normalizeStatus(doc.status);
    if (!status) return [];
    const record: RequestRecord = {
      id: doc._id,
      category: doc.category,
      title: doc.title,
      status,
      createdAt: typeof doc.createdAt === "number" ? doc.createdAt : Date.now(),
      updatedAt: typeof doc.updatedAt === "number" ? doc.updatedAt : Date.now(),
    };
    if (typeof doc.provider === "string") record.provider = doc.provider;
    if (typeof doc.thaiMessage === "string") record.thaiMessage = doc.thaiMessage;
    const thread = cleanThread(doc.thread);
    if (thread && thread.length > 0) record.thread = thread;
    return [record];
  });
}
