"use client";

import { REQUEST_STATUSES, type RequestRecord, type RequestStatus } from "@/lib/types";

const SHORT: Record<RequestStatus, string> = {
  Searching: "Searching",
  "Provider Matched": "Matched",
  "Outreach Sent": "Outreach",
  "Provider Replied": "Replied",
  Confirmed: "Confirmed",
};

export function TrackerPanel({
  requests,
  activeId,
  mode,
  ready,
  error,
}: {
  requests: RequestRecord[];
  activeId: string | null;
  mode: "local" | "convex";
  ready: boolean;
  error: string | null;
}) {
  const active = requests.find((record) => record.id === activeId) ?? requests[0];

  return (
    <aside className="tracker">
      <div className="tracker-head">
        <p className="kicker">Live request tracker</p>
        <h2>Desk log</h2>
        <p className="quiet">
          {mode === "convex" ? "Saving to Convex." : "Saved in this browser until Convex is connected."}
        </p>
      </div>
      {error ? <p className="tracker-error">{error}</p> : null}
      {!ready ? <p className="quiet">Opening the desk…</p> : null}
      {ready && requests.length === 0 ? (
        <p className="quiet">No errands yet. Start with a preset.</p>
      ) : null}
      {active ? <Pipeline record={active} /> : null}
      <ol className="request-list">
        {requests.map((record) => (
          <li key={record.id} className={record.id === active?.id ? "active" : undefined}>
            <div>
              <strong>{record.title}</strong>
              <span className={`chip status-${slug(record.status)}`}>{record.status}</span>
            </div>
            <p>
              {record.provider ? record.provider : "No provider yet"}
              <time dateTime={new Date(record.updatedAt).toISOString()}>{formatTime(record.updatedAt)}</time>
            </p>
            {record.thread && record.thread.length > 0 ? (
              <p className="thread-peek">{record.thread[record.thread.length - 1]?.english}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </aside>
  );
}

function Pipeline({ record }: { record: RequestRecord }) {
  const current = REQUEST_STATUSES.indexOf(record.status);
  return (
    <ol className="pipeline" aria-label={`Status: ${record.status}`}>
      {REQUEST_STATUSES.map((status, index) => {
        const state = index < current ? "done" : index === current ? "current" : "upcoming";
        return (
          <li key={status} className={state}>
            <span>{index + 1}</span>
            {SHORT[status]}
          </li>
        );
      })}
    </ol>
  );
}

function formatTime(value: number): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(value);
}

function slug(status: RequestStatus): string {
  return status.toLowerCase().replace(/\s+/g, "-");
}
