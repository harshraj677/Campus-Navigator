"use client";

import { Ban, CircleCheck, MapPin, Navigation, Route } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { CampusMap } from "@/components/map";
import { RoutePlanner } from "@/components/navigation/RoutePlanner";
import { Button, buttonClass, Card, EmptyState, ErrorState, Loading, PageHeader } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { CATEGORY_META } from "@/lib/categories";
import { metres, minutes } from "@/lib/utils";

export default function OverviewPage() {
  const router = useRouter();
  const load = useCallback(async () => {
    const [graph, statistics] = await Promise.all([api.graph(), api.statistics()]);
    return { graph, statistics };
  }, []);
  const { data, error, loading, reload } = useAsync(load);
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");

  if (loading) return <Loading />;
  if (!data) return <ErrorState message={error!} onRetry={reload} />;

  const { graph, statistics } = data;
  const cards = [
    {
      label: "Campus locations",
      value: statistics.totalLocations,
      note: `${statistics.openLocations} open`,
      icon: MapPin,
    },
    {
      label: "Walking paths",
      value: statistics.totalPaths,
      note: `${statistics.totalPathLength} m in total`,
      icon: Route,
    },
    {
      label: "Available paths",
      value: statistics.availablePaths,
      note: statistics.pathsAtClosedLocations
        ? `${statistics.pathsAtClosedLocations} at closed locations`
        : "Usable for routing",
      icon: CircleCheck,
    },
    { label: "Blocked paths", value: statistics.blockedPaths, note: "Ignored by A*", icon: Ban },
  ];

  return (
    <>
      <PageHeader title="Overview" description={`${graph.campusName} at a glance.`}>
        <Link href="/navigation" className={buttonClass()}>
          <Navigation className="size-4" />
          Plan a Route
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, note, icon: Icon }) => (
          <Card key={label}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <Icon className="size-4 text-blue-600" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{note}</p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card title="Campus overview" description={graph.notice}>
          <CampusMap graph={graph} compact className="h-80 xl:h-[26rem]" />
        </Card>
        <Card title="Quick route planner">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/navigation?source=${source}&destination=${destination}`);
            }}
          >
            <RoutePlanner
              locations={graph.locations}
              source={source}
              destination={destination}
              onSource={setSource}
              onDestination={setDestination}
              onSwap={() => {
                setSource(destination);
                setDestination(source);
              }}
            />
            <Button
              type="submit"
              className="mt-4 w-full"
              disabled={!source || !destination || source === destination}
            >
              <Route className="size-4" />
              Find Route
            </Button>
          </form>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Popular destinations" description="Ordered by routes planned since the server started.">
          {statistics.popularDestinations.length === 0 ? (
            <EmptyState title="No popular destinations yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {statistics.popularDestinations.map((place) => {
                const Icon = CATEGORY_META[place.category].icon;
                return (
                  <li key={place.id}>
                    <Link
                      href={`/navigation?destination=${place.id}`}
                      className="flex items-center gap-3 rounded-md px-1 py-2.5 text-sm hover:bg-slate-50"
                    >
                      <Icon className="size-4 text-slate-400" />
                      <span className="flex-1 font-medium">{place.name}</span>
                      <span className="text-xs text-slate-500">
                        {place.timesRequested > 0 ? `${place.timesRequested} route(s)` : "Featured"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card title="Recent route activity" description="Held in memory; clears when the server restarts.">
          {statistics.recentRoutes.length === 0 ? (
            <EmptyState title="No routes planned yet">Routes you search for appear here.</EmptyState>
          ) : (
            <ul className="divide-y divide-slate-100">
              {statistics.recentRoutes.map((route) => (
                <li key={route.requestedAt}>
                  <Link
                    href={`/navigation?source=${route.source}&destination=${route.destination}`}
                    className="flex items-center justify-between gap-3 rounded-md px-1 py-2.5 text-sm hover:bg-slate-50"
                  >
                    <span className="font-medium">
                      {route.sourceName} → {route.destinationName}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500">
                      {metres(route.totalDistance)} · {minutes(route.estimatedTimeMinutes)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
