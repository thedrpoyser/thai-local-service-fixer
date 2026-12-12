"use client";

import { ConvexProvider, ConvexReactClient, useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { Component, createContext, useCallback, useContext, useEffect, useMemo, useState, type ErrorInfo, type ReactNode } from "react";
import { isRequestStatus, type RequestRecord, type RequestStatus } from "@/lib/types";

const STORAGE_KEY = "tlsf-requests-v1";

type UpdateInput = {
  id: string;
  status: RequestStatus;
  provider?: string;
  thaiMessage?: string;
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
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (url) {
    return (
      <ConvexBoundary fallback={<LocalTrackerProvider>{children}</LocalTrackerProvider>}>
        <ConvexProvider client={getClient(url)}>
          <ConvexTrackerProvider>{children}</ConvexTrackerProvider>
        </ConvexProvider>
      </ConvexBoundary>
    );
  }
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
    const timer = window.setInterval(() => void refresh(), 5000);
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

function ConvexTrackerProvider({ children }: { children: ReactNode }) {
  const listed = useQuery(anyApi.requests.list);
  const createMutation = useMutation(anyApi.requests.create);
  const updateMutation = useMutation(anyApi.requests.update);
  const [error, setError] = useState<string | null>(null);
  const requests = useMemo(() => asRecords(listed), [listed]);

  const createRequest = useCallback(
    async (input: { category: string; title: string }) => {
      const id = await createMutation(input);
      setError(null);
      return String(id);
    },
    [createMutation],
  );

  const updateRequest = useCallback(
    async (input: UpdateInput) => {
      try {
        await updateMutation(input);
        setError(null);
      } catch {
        setError("Convex did not save that update. The errand on screen is still fine.");
      }
    },
    [updateMutation],
  );

  const value = useMemo<Tracker>(
    () => ({
      requests,
      mode: "convex",
      ready: listed !== undefined,
      error,
      createRequest,
      updateRequest,
    }),
    [requests, listed, error, createRequest, updateRequest],
  );

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

let convexClient: ConvexReactClient | null = null;

function getClient(url: string): ConvexReactClient {
  if (!convexClient) convexClient = new ConvexReactClient(url);
  return convexClient;
}

class ConvexBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Convex tracker failed, using the local desk.", error, info.componentStack);
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function isRecord(value: unknown): value is RequestRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<RequestRecord>;
  return (
    typeof record.id === "string" &&
    typeof record.category === "string" &&
    typeof record.title === "string" &&
    isRequestStatus(record.status) &&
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
    if (!isRequestStatus(doc.status)) return [];
    const record: RequestRecord = {
      id: doc._id,
      category: doc.category,
      title: doc.title,
      status: doc.status,
      createdAt: typeof doc.createdAt === "number" ? doc.createdAt : Date.now(),
      updatedAt: typeof doc.updatedAt === "number" ? doc.updatedAt : Date.now(),
    };
    if (typeof doc.provider === "string") record.provider = doc.provider;
    if (typeof doc.thaiMessage === "string") record.thaiMessage = doc.thaiMessage;
    return [record];
  });
}
