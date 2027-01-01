import type {
  Graph,
  LocationInput,
  LocationMutation,
  RouteResult,
  Statistics,
  WalkingPath,
} from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      `Cannot reach the campus server at ${BASE_URL}. Check that the Java backend is running.`,
      0,
    );
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new ApiError(
      error?.message ?? `Request failed (${response.status}).`,
      response.status,
      error?.fieldErrors,
    );
  }
  return response.json() as Promise<T>;
}

const locationUrl = (id: string) => `/api/locations/${encodeURIComponent(id)}`;

export const api = {
  health: () => request<{ status: string }>("/api/health"),
  graph: () => request<Graph>("/api/graph"),
  statistics: () => request<Statistics>("/api/statistics"),
  findRoute: (source: string, destination: string) =>
    request<RouteResult>("/api/navigation/find-route", "POST", { source, destination }),
  alternativeRoute: (source: string, destination: string) =>
    request<RouteResult>("/api/navigation/alternative-route", "POST", { source, destination }),
  setBlocked: (pathId: string, blocked: boolean) =>
    request<WalkingPath>(`/api/paths/${blocked ? "block" : "unblock"}`, "POST", { pathId }),
  resetPaths: () => request<WalkingPath[]>("/api/paths/reset", "POST"),
  createLocation: (input: LocationInput) =>
    request<LocationMutation>("/api/locations", "POST", input),
  updateLocation: (id: string, input: LocationInput) =>
    request<LocationMutation>(locationUrl(id), "PUT", input),
  deleteLocation: (id: string) => request<LocationMutation>(locationUrl(id), "DELETE"),
};
