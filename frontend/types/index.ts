/** Mirrors the Java records returned by the backend. */
export const CATEGORIES = [
  "ENTRANCE",
  "ACADEMIC",
  "LABORATORY",
  "LIBRARY",
  "ADMINISTRATION",
  "FACILITY",
  "FOOD",
  "HOSTEL",
  "SPORTS",
  "PARKING",
  "JUNCTION",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface CampusLocation {
  id: string;
  name: string;
  category: Category;
  description: string;
  x: number;
  y: number;
  available: boolean;
  featured: boolean;
}

export interface WalkingPath {
  id: string;
  from: string;
  to: string;
  fromName: string;
  toName: string;
  distance: number;
  customDistance: boolean;
  blocked: boolean;
  closedByLocation: boolean;
}

export interface Graph {
  campusName: string;
  notice: string;
  locations: CampusLocation[];
  paths: WalkingPath[];
}

export interface Score {
  nodeId: string;
  g: number;
  h: number;
  f: number;
}

export type Outcome =
  | "ADDED"
  | "UPDATED"
  | "NOT_IMPROVED"
  | "ALREADY_EXPLORED"
  | "BLOCKED"
  | "CLOSED_LOCATION";

export interface Evaluation {
  nodeId: string;
  edgeLength: number;
  tentativeG: number | null;
  h: number | null;
  f: number | null;
  outcome: Outcome;
}

export interface AlgorithmStep {
  step: number;
  type: "INITIALIZE" | "EXPAND" | "GOAL_REACHED" | "NO_PATH";
  current: Score | null;
  neighbours: Evaluation[];
  openSet: Score[];
  closedSet: string[];
  currentPath: string[];
  explanation: string;
}

export interface DirectionStep {
  number: number;
  instruction: string;
  from: string;
  to: string;
  distance: number;
}

export interface Detour {
  blockedPaths: WalkingPath[];
  normalDistance: number;
  extraDistance: number | null;
}

export interface RouteResult {
  success: boolean;
  message: string;
  source: string;
  destination: string;
  path: string[];
  totalDistance: number;
  estimatedTimeMinutes: number;
  walkingSpeedMps: number;
  nodesExplored: number;
  executionTimeMs: number;
  exploredNodes: string[];
  directions: DirectionStep[];
  detour: Detour | null;
  algorithmTrace: AlgorithmStep[];
}

export interface RecentRoute {
  source: string;
  destination: string;
  sourceName: string;
  destinationName: string;
  totalDistance: number;
  estimatedTimeMinutes: number;
  requestedAt: string;
}

export interface Statistics {
  totalLocations: number;
  openLocations: number;
  totalPaths: number;
  availablePaths: number;
  blockedPaths: number;
  pathsAtClosedLocations: number;
  totalPathLength: number;
  popularDestinations: { id: string; name: string; category: Category; timesRequested: number }[];
  recentRoutes: RecentRoute[];
}

export interface LocationInput {
  name: string;
  category: Category;
  description: string;
  x: number;
  y: number;
  available: boolean;
  featured: boolean;
  connections: { to: string; distance: number | null }[];
}

export interface LocationMutation {
  location: CampusLocation;
  warnings: string[];
}
