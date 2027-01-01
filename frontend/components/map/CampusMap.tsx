"use client";

import L, { CRS, type LatLngBoundsExpression } from "leaflet";
import { Fragment, useEffect, useMemo } from "react";
import { MapContainer, Marker, Polyline, Popup, Tooltip, useMap } from "react-leaflet";
import { renderToStaticMarkup } from "react-dom/server";
import { Button } from "@/components/ui";
import { CATEGORY_META } from "@/lib/categories";
import { metres, pathIds } from "@/lib/utils";
import type { Category, Graph, WalkingPath } from "@/types";
import { toLatLng } from "./geo";

export type NodeState = "start" | "destination" | "current" | "path" | "explored" | "unvisited";

export const STATE_COLORS: Record<NodeState, string> = {
  start: "#2563eb",
  destination: "#dc2626",
  current: "#f97316",
  path: "#16a34a",
  explored: "#facc15",
  unvisited: "#94a3b8",
};

export interface CampusMapProps {
  graph: Graph;
  source?: string;
  destination?: string;
  /** Node ids of the route to draw. */
  route?: string[];
  routeColor?: string;
  /** Visualizer mode: colour every node by its search state instead of by role. */
  nodeStates?: Record<string, NodeState>;
  frontier?: string[];
  showEdgeLabels?: boolean;
  /** Keep the whole campus in view instead of zooming to the route. */
  wholeCampus?: boolean;
  /** Compact maps hide name labels and the legend. */
  compact?: boolean;
  onToggleBlocked?: (path: WalkingPath) => void;
  className?: string;
}

const iconCache = new Map<string, L.DivIcon>();

function pinIcon(category: Category, color: string, extra: string) {
  const key = `${category}|${color}|${extra}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const Icon = CATEGORY_META[category].icon;
    // Yellow needs dark ink to stay readable.
    const ink = color === STATE_COLORS.explored ? "#422006" : "#fff";
    icon = L.divIcon({
      className: "",
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -16],
      html: `<div class="map-pin ${extra}" style="--pin:${color};--pin-ink:${ink}">${renderToStaticMarkup(
        <Icon size={15} />,
      )}</div>`,
    });
    iconCache.set(key, icon);
  }
  return icon;
}

/** Zooms to the route when there is one, otherwise to the whole campus. */
function FitBounds({ graph, route }: { graph: Graph; route?: string[] }) {
  const map = useMap();
  const routeKey = route?.join(",") ?? "";
  const allKey = graph.locations.map((l) => `${l.id}:${l.x}:${l.y}`).join(",");

  useEffect(() => {
    const ids = routeKey ? new Set(routeKey.split(",")) : null;
    const points = graph.locations.filter((l) => !ids || ids.has(l.id)).map(toLatLng);
    if (points.length === 0) return;
    const fit = () => {
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 1.5, animate: false });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
    // Keys, not object identity, so blocking a path does not reset the user's zoom.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, routeKey, allKey]);

  return null;
}

const INITIAL_BOUNDS: LatLngBoundsExpression = [
  [0, 0],
  [420, 600],
];

export default function CampusMap({
  graph,
  source,
  destination,
  route,
  routeColor = "#2563eb",
  nodeStates,
  frontier,
  showEdgeLabels,
  wholeCampus,
  compact,
  onToggleBlocked,
  className = "h-[30rem]",
}: CampusMapProps) {
  const byId = useMemo(() => new Map(graph.locations.map((l) => [l.id, l])), [graph]);
  const routeEdges = useMemo(() => pathIds(route ?? []), [route]);
  const points = (ids: string[]) => ids.flatMap((id) => (byId.has(id) ? [toLatLng(byId.get(id)!)] : []));

  return (
    <div>
      <div className={`@container relative overflow-hidden rounded-lg border border-slate-200 ${className}`}>
        <MapContainer
          className="campus-map h-full w-full"
          crs={CRS.Simple}
          bounds={INITIAL_BOUNDS}
          minZoom={-2}
          maxZoom={3}
          zoomSnap={0.25}
          attributionControl={false}
          scrollWheelZoom={!compact}
        >
          <FitBounds graph={graph} route={!wholeCampus && route?.length ? route : undefined} />
          {graph.paths.map((path) => {
            const unusable = path.blocked || path.closedByLocation;
            return (
              <Polyline
                // Leaflet does not restyle dashArray in place, so the state is part of the key.
                key={`${path.id}:${path.blocked}:${path.closedByLocation}`}
                positions={points([path.from, path.to])}
                pathOptions={{
                  color: path.blocked ? "#dc2626" : "#94a3b8",
                  weight: path.blocked ? 3.5 : 3,
                  opacity: unusable ? 0.8 : 0.65,
                  dashArray: unusable ? "7 7" : undefined,
                }}
              >
                {showEdgeLabels && !routeEdges.has(path.id) && (
                  <Tooltip permanent direction="center" className="edge-label">
                    {Math.round(path.distance)}
                  </Tooltip>
                )}
                <Popup>
                  <p className="!m-0 font-medium">
                    {path.fromName} ↔ {path.toName}
                  </p>
                  <p className="!my-1 text-slate-500">
                    {metres(path.distance)}
                    {path.blocked ? " · Blocked" : path.closedByLocation ? " · Location closed" : ""}
                  </p>
                  {onToggleBlocked && (
                    <Button variant={path.blocked ? "secondary" : "danger"} onClick={() => onToggleBlocked(path)}>
                      {path.blocked ? "Unblock path" : "Block path"}
                    </Button>
                  )}
                </Popup>
              </Polyline>
            );
          })}
          {route && route.length > 1 && (
            <Fragment key={`${route.join(",")}:${routeColor}`}>
              <Polyline positions={points(route)} pathOptions={{ color: "#fff", weight: 9 }} interactive={false} />
              <Polyline positions={points(route)} pathOptions={{ color: routeColor, weight: 5 }} interactive={false} />
            </Fragment>
          )}
          {graph.locations.map((location) => {
            const role: NodeState =
              location.id === source ? "start" : location.id === destination ? "destination" : "unvisited";
            const state = nodeStates?.[location.id] ?? role;
            const color = !nodeStates && state === "unvisited" ? "#475569" : STATE_COLORS[state];
            const extra = [
              state === "current" || (!nodeStates && role !== "unvisited") ? "map-pin-ring" : "",
              frontier?.includes(location.id) && state === "unvisited" ? "map-pin-frontier" : "",
              location.available ? "" : "map-pin-closed",
            ].join(" ");
            return (
              <Marker
                key={location.id}
                position={toLatLng(location)}
                icon={pinIcon(location.category, color, extra)}
                title={location.name}
                alt={location.name}
                zIndexOffset={state === "unvisited" ? 0 : 500}
              >
                {!compact && (
                  <Tooltip permanent direction="bottom" offset={[0, 14]} className="map-label">
                    {location.name}
                  </Tooltip>
                )}
                <Popup>
                  <p className="!m-0 font-medium">{location.name}</p>
                  <p className="!my-1 text-slate-500">
                    {CATEGORY_META[location.category].label}
                    {location.available ? "" : " · Closed"}
                  </p>
                  {location.description && <p className="!m-0">{location.description}</p>}
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
        <span className="pointer-events-none absolute right-2 bottom-2 rounded-md border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-500">
          Schematic sample map · not to geographic scale
        </span>
      </div>
      {!compact && <Legend simulation={!!nodeStates} />}
    </div>
  );
}

function Legend({ simulation }: { simulation: boolean }) {
  const dots: [string, string][] = simulation
    ? [
        ["Unvisited", STATE_COLORS.unvisited],
        ["Explored", STATE_COLORS.explored],
        ["Current", STATE_COLORS.current],
        ["Final path", STATE_COLORS.path],
        ["Start", STATE_COLORS.start],
        ["Destination", STATE_COLORS.destination],
      ]
    : [
        ["Location", "#475569"],
        ["Start", STATE_COLORS.start],
        ["Destination", STATE_COLORS.destination],
      ];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
      {dots.map(([label, color]) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: color }} />
          {label}
        </li>
      ))}
      {simulation ? (
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full border-2 border-dashed border-orange-600" />
          In priority queue
        </li>
      ) : (
        <li className="flex items-center gap-1.5">
          <span className="h-1 w-5 rounded bg-blue-600" />
          Route
        </li>
      )}
      <li className="flex items-center gap-1.5">
        <span className="w-5 border-t-2 border-slate-400" />
        Walking path
      </li>
      <li className="flex items-center gap-1.5">
        <span className="w-5 border-t-2 border-dashed border-red-600" />
        Blocked
      </li>
    </ul>
  );
}
