"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { CATEGORY_META } from "@/lib/categories";
import { CATEGORIES, type CampusLocation, type Category, type Graph } from "@/types";

type Connection = { to: string; distance: string };

export function LocationForm({
  graph,
  location,
  onCancel,
  onSaved,
}: {
  graph: Graph;
  /** Omitted when adding a new location. */
  location?: CampusLocation;
  onCancel: () => void;
  onSaved: (message: string, warnings: string[]) => void;
}) {
  const [name, setName] = useState(location?.name ?? "");
  const [category, setCategory] = useState<Category>(location?.category ?? "FACILITY");
  const [description, setDescription] = useState(location?.description ?? "");
  const [x, setX] = useState(location ? String(location.x) : "");
  const [y, setY] = useState(location ? String(location.y) : "");
  const [available, setAvailable] = useState(location?.available ?? true);
  const [featured, setFeatured] = useState(location?.featured ?? false);
  const [connections, setConnections] = useState<Connection[]>(() =>
    graph.paths
      .filter((p) => location && (p.from === location.id || p.to === location.id))
      .map((p) => ({
        to: p.from === location!.id ? p.to : p.from,
        distance: p.customDistance ? String(p.distance) : "",
      })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const others = graph.locations.filter((l) => l.id !== location?.id);
  const validCoordinate = (v: string) => v.trim() !== "" && Number(v) >= 0 && Number(v) <= 2000;

  const straightLine = (toId: string) => {
    const other = others.find((l) => l.id === toId);
    if (!other || !validCoordinate(x) || !validCoordinate(y)) return null;
    return Math.hypot(Number(x) - other.x, Number(y) - other.y);
  };

  const validate = () => {
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = "Name is required.";
    if (!validCoordinate(x)) found.x = "Enter a number from 0 to 2000.";
    if (!validCoordinate(y)) found.y = "Enter a number from 0 to 2000.";
    if (connections.some((c) => !c.to)) {
      found.connections = "Choose a location for every path, or remove the row.";
      return found;
    }
    for (const c of connections) {
      const straight = straightLine(c.to);
      if (c.distance && straight !== null && Number(c.distance) < straight - 1e-6) {
        const target = others.find((l) => l.id === c.to)!.name;
        found.connections = `The path to ${target} must be at least ${Math.ceil(straight)} m, the straight-line distance.`;
      }
    }
    return found;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    const input = {
      name: name.trim(),
      category,
      description,
      x: Number(x),
      y: Number(y),
      available,
      featured,
      connections: connections.map((c) => ({ to: c.to, distance: c.distance ? Number(c.distance) : null })),
    };
    try {
      const response = location ? await api.updateLocation(location.id, input) : await api.createLocation(input);
      onSaved(`${response.location.name} ${location ? "updated" : "added"}.`, response.warnings);
    } catch (e) {
      const fields = e instanceof ApiError ? e.fieldErrors : {};
      setErrors({ ...fields, form: e instanceof Error ? e.message : "Could not save the location." });
      setBusy(false);
    }
  };

  const update = (index: number, patch: Partial<Connection>) =>
    setConnections((list) => list.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Name" error={errors.name}>
        <input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Category">
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Description">
        <textarea className="input" rows={2} maxLength={240} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="X position (m, west to east)" error={errors.x}>
          <input className="input" type="number" value={x} onChange={(e) => setX(e.target.value)} />
        </Field>
        <Field label="Y position (m, south to north)" error={errors.y}>
          <input className="input" type="number" value={y} onChange={(e) => setY(e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
          Open to walkers
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
          Popular destination
        </label>
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-slate-600">Walking paths</legend>
        <p className="mb-2 text-xs text-slate-500">Leave a length empty to use the straight-line distance.</p>
        <div className="space-y-2">
          {connections.map((connection, index) => {
            const straight = straightLine(connection.to);
            return (
              <div key={index} className="flex gap-2">
                <select
                  className="input min-w-0 flex-1"
                  aria-label={`Path ${index + 1} destination`}
                  value={connection.to}
                  onChange={(e) => update(index, { to: e.target.value, distance: "" })}
                >
                  <option value="">Choose location…</option>
                  {others
                    .filter((l) => l.id === connection.to || !connections.some((c) => c.to === l.id))
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                </select>
                <input
                  className="input !w-28"
                  type="number"
                  aria-label={`Path ${index + 1} length in metres`}
                  placeholder={straight === null ? "metres" : `${straight.toFixed(1)} m`}
                  value={connection.distance}
                  onChange={(e) => update(index, { distance: e.target.value })}
                />
                <Button
                  variant="ghost"
                  aria-label={`Remove path ${index + 1}`}
                  title="Remove path"
                  onClick={() => setConnections((list) => list.filter((_, i) => i !== index))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            );
          })}
        </div>
        <Button variant="secondary" className="mt-2" onClick={() => setConnections((list) => [...list, { to: "", distance: "" }])}>
          <Plus className="size-4" />
          Add path
        </Button>
        {errors.connections && <p className="mt-1 text-xs text-red-700">{errors.connections}</p>}
      </fieldset>

      {errors.form && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {errors.form}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {location ? "Save changes" : "Add location"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </label>
  );
}
