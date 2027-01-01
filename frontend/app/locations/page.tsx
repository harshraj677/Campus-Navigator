"use client";

import { Eye, Navigation, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LocationForm } from "@/components/locations/LocationForm";
import { Badge, Button, buttonClass, Card, EmptyState, ErrorState, Loading, PageHeader } from "@/components/ui";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { CATEGORY_META } from "@/lib/categories";
import { metres } from "@/lib/utils";
import { CATEGORIES, type CampusLocation } from "@/types";

type Modal = { kind: "view" | "edit" | "delete"; location: CampusLocation } | { kind: "add" } | null;

const ACTIONS = [
  ["view", "View", Eye],
  ["edit", "Edit", Pencil],
  ["delete", "Delete", Trash2],
] as const;

export default function LocationsPage() {
  const notify = useToast();
  const { data: graph, error, loading, reload } = useAsync(api.graph);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (!graph) return <ErrorState message={error!} onRetry={reload} />;

  const pathsOf = (id: string) => graph.paths.filter((p) => p.from === id || p.to === id);
  const visible = graph.locations
    .filter((l) => !category || l.category === category)
    .filter((l) => `${l.name} ${l.description} ${l.id}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const close = () => setModal(null);

  const saved = async (message: string, warnings: string[]) => {
    close();
    await reload();
    notify(message);
    warnings.forEach((w) => notify(w, "warning"));
  };

  const remove = async (location: CampusLocation) => {
    setBusy(true);
    try {
      const response = await api.deleteLocation(location.id);
      await saved(`${location.name} deleted.`, response.warnings);
    } catch (e) {
      close();
      notify(e instanceof Error ? e.message : "Could not delete the location.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Campus Locations" description="Manage the places and paths that make up the campus graph.">
        <Button onClick={() => setModal({ kind: "add" })}>
          <Plus className="size-4" />
          Add location
        </Button>
      </PageHeader>

      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <input
            className="input flex-1"
            aria-label="Search locations"
            placeholder="Search by name, description or ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="input sm:!w-52"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </select>
        </div>

        {visible.length === 0 ? (
          <EmptyState title="No locations match">Change the search text or category filter.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
                <tr>
                  <th className="py-2 font-medium">Name</th>
                  <th className="font-medium">Category</th>
                  <th className="font-medium">Position (x, y)</th>
                  <th className="font-medium">Paths</th>
                  <th className="font-medium">Status</th>
                  <th className="text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((location) => {
                  const Icon = CATEGORY_META[location.category].icon;
                  return (
                    <tr key={location.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="py-2.5">
                        <div className="flex items-center gap-3">
                          <span className="flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                            <Icon className="size-4" />
                          </span>
                          <div>
                            <p className="font-medium text-slate-900">{location.name}</p>
                            <p className="text-xs text-slate-500">{location.id}</p>
                          </div>
                        </div>
                      </td>
                      <td>{CATEGORY_META[location.category].label}</td>
                      <td className="tabular-nums">
                        {location.x}, {location.y}
                      </td>
                      <td>{pathsOf(location.id).length}</td>
                      <td>
                        <Badge tone={location.available ? "green" : "red"}>
                          {location.available ? "Open" : "Closed"}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex justify-end">
                          {ACTIONS.map(([kind, label, ActionIcon]) => (
                            <Button
                              key={kind}
                              variant="ghost"
                              className="!px-2"
                              title={label}
                              aria-label={`${label} ${location.name}`}
                              onClick={() => setModal({ kind, location })}
                            >
                              <ActionIcon className="size-4" />
                            </Button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Showing {visible.length} of {graph.locations.length} locations. {graph.notice}
        </p>
      </Card>

      {modal?.kind === "add" && (
        <Dialog title="Add location" onClose={close}>
          <LocationForm graph={graph} onCancel={close} onSaved={saved} />
        </Dialog>
      )}
      {modal?.kind === "edit" && (
        <Dialog title={`Edit ${modal.location.name}`} onClose={close}>
          <LocationForm graph={graph} location={modal.location} onCancel={close} onSaved={saved} />
        </Dialog>
      )}
      {modal?.kind === "view" && (
        <Dialog title={modal.location.name} onClose={close}>
          <p className="text-sm text-slate-600">{modal.location.description || "No description."}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {[
              ["ID", modal.location.id],
              ["Category", CATEGORY_META[modal.location.category].label],
              ["Schematic position", `${modal.location.x} m, ${modal.location.y} m`],
              ["Status", modal.location.available ? "Open" : "Closed"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-4 mb-1 text-xs font-semibold">Connected paths</h3>
          {pathsOf(modal.location.id).length === 0 ? (
            <p className="text-sm text-slate-500">Not connected to any path, so no route can reach it.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {pathsOf(modal.location.id).map((p) => (
                <li key={p.id} className="flex justify-between py-1.5">
                  <span>{p.from === modal.location.id ? p.toName : p.fromName}</span>
                  <span className="text-slate-500">
                    {metres(p.distance)}
                    {p.blocked && " · Blocked"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex justify-end">
            <Link href={`/navigation?destination=${modal.location.id}`} className={buttonClass()}>
              <Navigation className="size-4" />
              Navigate here
            </Link>
          </div>
        </Dialog>
      )}
      {modal?.kind === "delete" && (
        <Dialog title={`Delete ${modal.location.name}?`} onClose={close}>
          <p className="text-sm text-slate-600">
            This removes the location and its {pathsOf(modal.location.id).length} connected path(s). Routes that used
            it will change. This cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button variant="danger" busy={busy} onClick={() => remove(modal.location)}>
              Delete location
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
