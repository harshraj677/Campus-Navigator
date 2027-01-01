"use client";

import { useState } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import { Dialog } from "@/components/ui/Dialog";
import { cn, metres } from "@/lib/utils";
import type { WalkingPath } from "@/types";

/** Block or reopen walking paths, and reset them all. */
export function PathManager({
  paths,
  busy,
  onToggle,
  onReset,
}: {
  paths: WalkingPath[];
  busy: boolean;
  onToggle: (path: WalkingPath) => void;
  onReset: () => void;
}) {
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);
  const blocked = paths.filter((p) => p.blocked).length;
  const visible = paths
    .filter((p) => `${p.fromName} ${p.toName}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.blocked) - Number(a.blocked));

  return (
    <Card
      title="Walking paths"
      description={`${blocked} of ${paths.length} blocked. Blocked paths are ignored by A*.`}
      action={
        <Button variant="secondary" disabled={blocked === 0 || busy} onClick={() => setConfirming(true)}>
          Reset all paths
        </Button>
      }
    >
      <input
        className="input mb-3"
        aria-label="Search walking paths"
        placeholder="Search paths by location…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {visible.length === 0 ? (
        <EmptyState title="No matching paths" />
      ) : (
        <div className="@container">
        <ul className="grid max-h-72 grid-cols-1 gap-x-6 overflow-y-auto @2xl:grid-cols-2">
          {visible.map((path) => (
            <li key={path.id} className="flex items-center gap-3 border-b border-slate-100 py-2">
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", path.blocked && "text-red-700")}>
                  {path.fromName} ↔ {path.toName}
                </p>
                <p className="text-xs text-slate-500">
                  {metres(path.distance)}
                  {path.blocked ? " · Blocked" : path.closedByLocation ? " · Location closed" : ""}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={path.blocked}
                aria-label={`Block ${path.fromName} to ${path.toName}`}
                title={path.blocked ? "Unblock this path" : "Block this path"}
                disabled={busy}
                onClick={() => onToggle(path)}
                className={cn(
                  "flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50",
                  path.blocked ? "justify-end bg-red-600" : "justify-start bg-slate-300",
                )}
              >
                <span className="size-4 rounded-full bg-white shadow" />
              </button>
            </li>
          ))}
        </ul>
        </div>
      )}
      {confirming && (
        <Dialog title="Reset all paths?" onClose={() => setConfirming(false)}>
          <p className="text-sm text-slate-600">
            This reopens all {blocked} blocked path{blocked === 1 ? "" : "s"}.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setConfirming(false);
                onReset();
              }}
            >
              Reset paths
            </Button>
          </div>
        </Dialog>
      )}
    </Card>
  );
}
