# REST API

Base URL: `http://localhost:8080`. Bodies are JSON. Distances are in metres.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Status and graph size |
| GET | `/api/graph` | Campus name, notice, locations and paths |
| GET | `/api/locations` | All locations |
| GET | `/api/locations/{id}` | One location |
| POST | `/api/locations` | Add a location (201) |
| PUT | `/api/locations/{id}` | Replace a location |
| DELETE | `/api/locations/{id}` | Delete it and its paths |
| GET | `/api/paths` | All walking paths |
| POST | `/api/paths/block` | Block a path |
| POST | `/api/paths/unblock` | Reopen a path |
| POST | `/api/paths/reset` | Reopen every path |
| POST | `/api/navigation/find-route` | Shortest route with trace |
| POST | `/api/navigation/alternative-route` | Second-shortest route, without trace |
| GET | `/api/statistics` | Counts, popular destinations, recent routes |

## Find a route

```http
POST /api/navigation/find-route
Content-Type: application/json

{ "source": "boys_hostel", "destination": "cse_lab" }
```

Response (trace shortened):

```json
{
  "success": true,
  "message": "Shortest route found.",
  "source": "boys_hostel",
  "destination": "cse_lab",
  "path": ["boys_hostel", "main_ground", "cse_department", "cse_lab"],
  "totalDistance": 470.3,
  "estimatedTimeMinutes": 6.5,
  "walkingSpeedMps": 1.2,
  "nodesExplored": 5,
  "executionTimeMs": 1.444,
  "exploredNodes": ["boys_hostel", "canteen", "main_ground", "cse_department", "cse_lab"],
  "directions": [
    { "number": 1, "instruction": "Start at Boys Hostel and head west towards Main Ground (265 m).",
      "from": "boys_hostel", "to": "main_ground", "distance": 265.0 }
  ],
  "detour": null,
  "algorithmTrace": [
    {
      "step": 1,
      "type": "EXPAND",
      "current": { "nodeId": "boys_hostel", "g": 0.0, "h": 399.155, "f": 399.155 },
      "neighbours": [
        { "nodeId": "canteen", "edgeLength": 156.525, "tentativeG": 156.525,
          "h": 250.450, "f": 406.974, "outcome": "ADDED" }
      ],
      "openSet": [ { "nodeId": "canteen", "g": 156.525, "h": 250.450, "f": 406.974 } ],
      "closedSet": ["boys_hostel"],
      "currentPath": ["boys_hostel"],
      "explanation": "Boys Hostel is selected: ..."
    }
  ]
}
```

- `type`: `INITIALIZE`, `EXPAND`, `GOAL_REACHED`, `NO_PATH`
- `outcome`: `ADDED`, `UPDATED`, `NOT_IMPROVED`, `ALREADY_EXPLORED`, `BLOCKED`, `CLOSED_LOCATION`
- `detour` is set when a blocked path is on the normal shortest route: `{ blockedPaths, normalDistance, extraDistance }`. `extraDistance` is `null` if no route remains.
- No route is not an HTTP error: the status is 200 with `success: false`.

## Block or unblock a path

```json
{ "pathId": "boys_hostel--main_ground" }
```

A path id is its two location ids in alphabetical order, joined by `--`. The response is the path:

```json
{ "id": "boys_hostel--main_ground", "from": "main_ground", "to": "boys_hostel",
  "fromName": "Main Ground", "toName": "Boys Hostel", "distance": 265.0,
  "customDistance": true, "blocked": true, "closedByLocation": false }
```

## Add or replace a location

```json
{
  "name": "Auditorium",
  "category": "FACILITY",
  "description": "Main hall",
  "x": 450,
  "y": 160,
  "available": true,
  "featured": false,
  "connections": [ { "to": "library" }, { "to": "seminar_hall", "distance": 60 } ]
}
```

- `name`, `category`, `x`, `y` are required. `x` and `y` range from 0 to 2000.
- `id` is optional on create and is otherwise made from the name. It cannot change.
- `connections`: on update, omit it to keep existing paths; a list replaces them. An omitted `distance` means the straight line. A shorter distance, or one above 10000, is rejected.
- Categories: `ENTRANCE`, `ACADEMIC`, `LABORATORY`, `LIBRARY`, `ADMINISTRATION`, `FACILITY`, `FOOD`, `HOSTEL`, `SPORTS`, `PARKING`, `JUNCTION`.

Create, update and delete return `{ "location": {...}, "warnings": [] }`. Warnings report removed or recalculated paths and locations left unconnected.

## Errors

```json
{ "timestamp": "2026-12-17T10:00:00Z", "status": 400,
  "message": "Name is required.", "fieldErrors": { "name": "Name is required." } }
```

| Status | Meaning |
| --- | --- |
| 400 | Invalid input, same start and destination, or an impossible path length |
| 404 | Unknown location, path or URL |
| 405 | Wrong HTTP method |
| 409 | Duplicate location name or id |
| 500 | Unexpected server error |
