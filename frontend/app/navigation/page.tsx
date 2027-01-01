"use client";

import { AlertTriangle, Footprints, Route, Shuffle, Waypoints, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { CampusMap } from "@/components/map";
import { PathManager } from "@/components/navigation/PathManager";
import { RoutePlanner } from "@/components/navigation/RoutePlanner";
import { Badge, Button, buttonClass, Card, EmptyState, ErrorState, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { metres, minutes } from "@/lib/utils";
import type { RouteResult, WalkingPath } from "@/types";

const ALTERNATIVE_COLOR = "#7c3aed";

function NavigationView() {
  const params = useSearchParams();
  const notify = useToast();
  const { data: graph, error, loading, reload } = useAsync(api.graph);
  const [source, setSource] = useState(params.get("source") ?? "");
  const [destination, setDestination] = useState(params.get("destination") ?? "");
  const [result, setResult] = useState<RouteResult | null>(null);
  const [alternative, setAlternative] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef(0);

  const clearResult = () => {
    requestId.current++; // ignore any response still on its way
    setResult(null);
    setAlternative(false);
    setRouteError(null);
  };

  const find = useCallback(async (from: string, to: string, wantAlternative = false) => {
    const id = ++requestId.current;
    setBusy(true);
    setRouteError(null);
    try {
      const response = await (wantAlternative ? api.alternativeRoute : api.findRoute)(from, to);
      if (id !== requestId.current) return;
      setResult(response);
      setAlternative(wantAlternative);
    } catch (e) {
      if (id !== requestId.current) return;
      setResult(null);
      setRouteError(e instanceof Error ? e.message : "Could not find a route.");
    } finally {
      setBusy(false);
    }
  }, []);

  // A link from the dashboard arrives with both ends chosen, so search straight away.
  useEffect(() => {
    const from = params.get("source");
    const to = params.get("destination");
    if (from && to) void find(from, to);
  }, [params, find]);

  const changePaths = async (change: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await change();
      await reload();
      notify(message);
      if (result) await find(source, destination);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not update the path.", "error");
    } finally {
      setBusy(false);
    }
  };

  const toggle = (path: WalkingPath) =>
    changePaths(
      () => api.setBlocked(path.id, !path.blocked),
      `${path.fromName} ↔ ${path.toName} ${path.blocked ? "reopened" : "blocked"}.`,
    );

  if (loading) return <Loading />;
  if (!graph) return <ErrorState message={error!} onRetry={reload} />;

  const nameOf = (id: string) => graph.locations.find((l) => l.id === id)?.name ?? id;
  const ready = source && destination && source !== destination;

  return (
    <>
      <PageHeader title="Campus Navigation" description="Find the shortest walking route, calculated by A* on the Java server." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Card title="Plan your walk">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (ready) void find(source, destination);
              }}
            >
              <RoutePlanner
                locations={graph.locations}
                source={source}
                destination={destination}
                onSource={(id) => {
                  setSource(id);
                  clearResult();
                }}
                onDestination={(id) => {
                  setDestination(id);
                  clearResult();
                }}
                onSwap={() => {
                  setSource(destination);
                  setDestination(source);
                  if (result && ready) void find(destination, source);
                  else clearResult();
                }}
              />
              <div className="mt-4 flex gap-2">
                <Button type="submit" className="flex-1" busy={busy} disabled={!ready}>
                  {!busy && <Route className="size-4" />}
                  Find Route
                </Button>
                <Button
                  variant="secondary"
                  disabled={!source && !destination}
                  onClick={() => {
                    setSource("");
                    setDestination("");
                    clearResult();
                  }}
                >
                  <X className="size-4" />
                  Clear Route
                </Button>
              </div>
              {!ready && <p className="mt-2 text-xs text-slate-500">Choose two different locations.</p>}
            </form>
          </Card>

          {routeError && <ErrorState message={routeError} />}

          {!result && !routeError && (
            <Card>
              <EmptyState title="No route yet">
                Pick a start and destination, then select Find Route.
              </EmptyState>
            </Card>
          )}

          {result && (
            <Card
              title={alternative ? "Alternative route" : "Shortest route"}
              action={<Badge tone={result.success ? "green" : "red"}>{result.success ? "Route found" : "No route"}</Badge>}
            >
              <p className="text-sm font-medium">
                {nameOf(result.source)} → {nameOf(result.destination)}
              </p>

              {result.detour && !alternative && (
                <div role="status" className="mt-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="size-4 shrink-0" />
                  <p>
                    The usual {metres(result.detour.normalDistance)} route is unavailable because{" "}
                    {result.detour.blockedPaths.map((p) => `${p.fromName} ↔ ${p.toName}`).join(", ")}{" "}
                    {result.detour.blockedPaths.length === 1 ? "is" : "are"} blocked.
                    {result.detour.extraDistance !== null &&
                      ` This detour is ${metres(result.detour.extraDistance)} longer.`}
                  </p>
                </div>
              )}

              {result.success ? (
                <>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {[
                      ["Distance", metres(result.totalDistance)],
                      ["Est. walking time", minutes(result.estimatedTimeMinutes)],
                      ["Nodes in route", String(result.path.length)],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-lg bg-slate-50 p-2">
                        <dt className="text-[11px] text-slate-500">{label}</dt>
                        <dd className="text-sm font-semibold text-slate-900">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2 text-xs text-slate-500">
                    Time is an estimate at {result.walkingSpeedMps} m/s, not live GPS tracking.
                    {!alternative &&
                      ` A* explored ${result.nodesExplored} nodes in ${result.executionTimeMs} ms (including trace recording).`}
                  </p>
                  <h3 className="mt-4 mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Footprints className="size-4" />
                    Walking directions
                  </h3>
                  <ol className="space-y-2">
                    {result.directions.map((step) => (
                      <li key={step.number} className="flex gap-3 text-sm">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700">
                          {step.number}
                        </span>
                        {step.instruction}
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate-600">
                  {result.message} {!alternative && "Try reopening a blocked path or check for closed locations."}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" busy={busy} onClick={() => find(source, destination, !alternative)}>
                  <Shuffle className="size-4" />
                  {alternative ? "Show shortest route" : "Alternative Route"}
                </Button>
                <Link href={`/visualizer?source=${source}&destination=${destination}`} className={buttonClass("ghost")}>
                  <Waypoints className="size-4" />
                  Watch A* search
                </Link>
              </div>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <Card title="Campus map" description="Select a marker or path for details. Paths can be blocked from the map.">
            <CampusMap
              graph={graph}
              source={source}
              destination={destination}
              route={result?.success ? result.path : undefined}
              routeColor={alternative ? ALTERNATIVE_COLOR : undefined}
              onToggleBlocked={toggle}
              className="h-[26rem] sm:h-[34rem]"
            />
          </Card>
          <PathManager
            paths={graph.paths}
            busy={busy}
            onToggle={toggle}
            onReset={() => changePaths(api.resetPaths, "All paths reopened.")}
          />
        </div>
      </div>
    </>
  );
}

export default function NavigationPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NavigationView />
    </Suspense>
  );
}
