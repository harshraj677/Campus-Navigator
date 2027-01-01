import type { LatLngTuple } from "leaflet";
import type { CampusLocation } from "@/types";

/**
 * The one place that converts campus positions to map coordinates. Positions are schematic
 * metres on a flat plane (Leaflet's CRS.Simple). For surveyed data, return [latitude,
 * longitude] here, switch the map's CRS and add a haversine Heuristic on the server.
 */
export const toLatLng = (location: Pick<CampusLocation, "x" | "y">): LatLngTuple => [location.y, location.x];
