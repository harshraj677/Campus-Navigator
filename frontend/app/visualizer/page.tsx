"use client";

import { Pause, Play, RotateCcw, StepBack, StepForward } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CampusMap } from "@/components/map";
import type { NodeState } from "@/components/map/CampusMap";
import { RoutePlanner } from "@/components/navigation/RoutePlanner";
import { Badge, Button, Card, EmptyState, ErrorState, Loading, PageHeader } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { cn, metres } from "@/lib/utils";
import type { AlgorithmStep, Graph, Outcome, RouteResult } from "@/types";

const SPEEDS = [
  { label: "Slow", ms: 2400 },
  { label: "Normal", ms: 1200 },
  { label: "Fast", ms: 500 },
];

const OUTCOMES: Record<Outcome, { label: string; tone: "blue" | "green" | "slate" | "red" }> = {
  ADDED: { label: "Added to queue", tone: "blue" },
  UPDATED: { label: "Better path found", tone: "green" },
  NOT_IMPROVED: { label: "No improvement", tone: "slate" },
  ALREADY_EXPLORED: { label: "Already explored", tone: "slate" },
  BLOCKED: { label: "Path blocked", tone: "red" },
  CLOSED_LOCATION: { label: "Location closed", tone: "red" },
};

/** A run keeps the graph it was computed on, so the replay always matches its trace. */
type Run = { graph: Graph; result: RouteResult };

function nodeStates(run: Run | null, step: AlgorithmStep | undefined, source: string, destination: string) {
  const states: Record<string, NodeState> = {};
  if (step) {
    step.closedSet.forEach((id) => (states[id] = "explored"));
    if (step.type === "GOAL_REACHED") run!.result.path.forEach((id) => (states[id] = "path"));
  }
  if (source) states[source] = "start";
  if (destination) states[destination] = "destination";
  if (step?.current && step.type !== "GOAL_REACHED") states[step.current.nodeId] = "current";
  return states;
}

function VisualizerView() {
  const params = useSearchParams();
  const notify = useToast();
  const { data: graph, error, loading, reload } = useAsync(api.graph);
  const [source, setSource] = useState(params.get("source") ?? "boys_hostel");
  const [destination, setDestination] = useState(params.get("destination") ?? "cse_lab");
  const [run, setRun] = useState<Run | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(SPEEDS[1].ms);
  const [busy, setBusy] = useState(false);

  const trace = run?.result.algorithmTrace ?? [];
  const step = trace[index];
  const atEnd = !!run && index >= trace.length - 1;

  useEffect(() => {
    if (!playing || atEnd) return;
    const timer = setTimeout(() => setIndex((i) => i + 1), speed);
    return () => clearTimeout(timer);
  }, [playing, atEnd, index, speed]);

  const reset = () => {
    setRun(null);
    setIndex(0);
    setPlaying(false);
  };

  const load = async (autoplay: boolean) => {
    setBusy(true);
    try {
      const [freshGraph, result] = await Promise.all([api.graph(), api.findRoute(source, destination)]);
      setIndex(0);
      setRun({ graph: freshGraph, result });
      setPlaying(autoplay);
      if (result.algorithmTrace.length === 0) notify(result.message, "error");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Could not run A*.", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (!graph) return <ErrorState message={error!} onRetry={reload} />;

  const shown = run?.graph ?? graph;
  const nameOf = (id: string) => shown.locations.find((l) => l.id === id)?.name ?? id;
  // The preselected ids may since have been deleted on the Locations page.
  const exists = (id: string) => graph.locations.some((l) => l.id === id);
  const ready = exists(source) && exists(destination) && source !== destination;
  const finished = step?.type === "GOAL_REACHED";
  const change = (setter: (id: string) => void) => (id: string) => {
    setter(id);
    reset();
  };

  return (
    <>
      <PageHeader
        title="A* Algorithm Visualizer"
        description="Replay the real search trace produced by the Java implementation, one step at a time."
      />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-5">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              {!playing ? (
                <Button
                  busy={busy}
                  disabled={!ready || atEnd}
                  onClick={() => (run ? setPlaying(true) : void load(true))}
                >
                  {!busy && <Play className="size-4" />}
                  {run && index > 0 ? "Resume" : "Start Simulation"}
                </Button>
              ) : atEnd ? (
                <Button disabled>
                  <Play className="size-4" />
                  Finished
                </Button>
              ) : (
                <Button onClick={() => setPlaying(false)}>
                  <Pause className="size-4" />
                  Pause
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={!run || index === 0}
                onClick={() => {
                  setPlaying(false);
                  setIndex((i) => i - 1);
                }}
              >
                <StepBack className="size-4" />
                Step Back
              </Button>
              <Button
                variant="secondary"
                disabled={!ready || atEnd || busy}
                onClick={() => {
                  setPlaying(false);
                  if (run) setIndex((i) => i + 1);
                  else void load(false);
                }}
              >
                <StepForward className="size-4" />
                Step Forward
              </Button>
              <Button variant="ghost" disabled={!run} onClick={reset}>
                <RotateCcw className="size-4" />
                Reset
              </Button>
              <label className="ml-auto flex items-center gap-2 text-xs text-slate-500">
                Speed
                <select className="input w-auto py-1.5" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                  {SPEEDS.map((s) => (
                    <option key={s.ms} value={s.ms}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-blue-600 transition-all"
                  style={{ width: run && trace.length > 1 ? `${(index / (trace.length - 1)) * 100}%` : "0%" }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {run && trace.length ? `Step ${index} of ${trace.length - 1}` : "Not started"}
              </p>
            </div>
            <p aria-live="polite" className="mt-3 min-h-12 rounded-lg bg-blue-50 p-3 text-sm text-blue-950">
              {step?.explanation ??
                (run
                  ? run.result.message
                  : "Choose two locations, then start the simulation. A* always expands the queued node with the lowest f(n) = g(n) + h(n).")}
            </p>
          </Card>

          <Card title="Search graph" description="Numbers on paths are walking lengths in metres.">
            <CampusMap
              graph={shown}
              source={source}
              destination={destination}
              nodeStates={nodeStates(run, step, source, destination)}
              frontier={step?.openSet.map((s) => s.nodeId)}
              route={step?.currentPath}
              routeColor={finished ? "#16a34a" : "#f97316"}
              showEdgeLabels
              wholeCampus
              className="h-[26rem] sm:h-[34rem]"
            />
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card title="Route">
            <RoutePlanner
              locations={graph.locations}
              source={source}
              destination={destination}
              onSource={change(setSource)}
              onDestination={change(setDestination)}
              onSwap={() => {
                setSource(destination);
                setDestination(source);
                reset();
              }}
            />
            {!ready && <p className="mt-2 text-xs text-slate-500">Choose two different locations.</p>}
          </Card>

          <Card title="Algorithm state">
            {!step ? (
              <EmptyState title="Nothing to inspect yet">Values appear once the simulation starts.</EmptyState>
            ) : (
              <>
                <p className="text-xs text-slate-500">Current node</p>
                <p className="text-base font-semibold">{step.current ? nameOf(step.current.nodeId) : "—"}</p>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {(
                    [
                      ["g(n)", step.current?.g, "Distance walked from the start"],
                      ["h(n)", step.current?.h, "Straight-line estimate to the destination"],
                      ["f(n)", step.current?.f, "g(n) + h(n): estimated total"],
                    ] as const
                  ).map(([label, value, hint]) => (
                    <div key={label} title={hint} className="rounded-lg bg-slate-50 p-2">
                      <dt className="text-xs text-slate-500">{label}</dt>
                      <dd className="text-sm font-semibold tabular-nums">{value === undefined ? "—" : value.toFixed(1)}</dd>
                    </div>
                  ))}
                </dl>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Nodes explored</dt>
                    <dd className="font-medium">{step.closedSet.length}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Final path cost</dt>
                    <dd className="font-medium">{finished ? metres(run!.result.totalDistance) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{finished ? "Final path" : "Current best path"}</dt>
                    <dd className="mt-0.5 font-medium">{step.currentPath.map(nameOf).join(" → ") || "—"}</dd>
                  </div>
                </dl>
              </>
            )}
          </Card>
        </div>
      </div>

      {step && (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card title="Priority queue" description="Lowest f(n) is expanded next.">
            {step.openSet.length === 0 ? (
              <EmptyState title="The queue is empty" />
            ) : (
              <table className="w-full text-sm tabular-nums">
                <thead className="text-left text-xs text-slate-500">
                  <tr>
                    <th className="py-1 font-medium">Node</th>
                    <th className="text-right font-medium">g</th>
                    <th className="text-right font-medium">h</th>
                    <th className="text-right font-medium">f</th>
                  </tr>
                </thead>
                <tbody>
                  {step.openSet.map((s, i) => (
                    <tr key={s.nodeId} className={cn("border-t border-slate-100", i === 0 && "bg-orange-50")}>
                      <td className="py-1.5">{nameOf(s.nodeId)}</td>
                      <td className="text-right">{s.g.toFixed(1)}</td>
                      <td className="text-right">{s.h.toFixed(1)}</td>
                      <td className="text-right font-semibold">{s.f.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
          <Card title="Neighbours checked in this step">
            {step.neighbours.length === 0 ? (
              <EmptyState title="No neighbours are examined in this step" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {step.neighbours.map((n) => (
                  <li key={n.nodeId} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div>
                      <p>{nameOf(n.nodeId)}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        edge {metres(n.edgeLength)}
                        {n.f !== null && ` · g ${n.tentativeG!.toFixed(1)} + h ${n.h!.toFixed(1)} = f ${n.f.toFixed(1)}`}
                      </p>
                    </div>
                    <Badge tone={OUTCOMES[n.outcome].tone}>{OUTCOMES[n.outcome].label}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}

export default function VisualizerPage() {
  return (
    <Suspense fallback={<Loading />}>
      <VisualizerView />
    </Suspense>
  );
}
