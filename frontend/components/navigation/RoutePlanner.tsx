"use client";

import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui";
import { LocationSelect } from "@/components/ui/LocationSelect";
import type { CampusLocation } from "@/types";

/** Start and destination pickers with a swap control, shared by every route form. */
export function RoutePlanner({
  locations,
  source,
  destination,
  onSource,
  onDestination,
  onSwap,
}: {
  locations: CampusLocation[];
  source: string;
  destination: string;
  onSource: (id: string) => void;
  onDestination: (id: string) => void;
  onSwap: () => void;
}) {
  return (
    <div className="space-y-2">
      <LocationSelect label="Start" value={source} onChange={onSource} locations={locations} exclude={destination} />
      <div className="flex justify-center">
        <Button variant="ghost" onClick={onSwap} disabled={!source && !destination} className="py-1 text-xs">
          <ArrowUpDown className="size-3.5" />
          Swap locations
        </Button>
      </div>
      <LocationSelect
        label="Destination"
        value={destination}
        onChange={onDestination}
        locations={locations}
        exclude={source}
      />
    </div>
  );
}
