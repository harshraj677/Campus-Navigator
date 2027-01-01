# System Architecture

```mermaid
flowchart TB
    subgraph Browser
        P["Pages: Overview, Navigation, Locations, Visualizer, About"]
        M["CampusMap (Leaflet, CRS.Simple)"]
        API["lib/api.ts"]
        P --> M
        P --> API
    end
    subgraph "Spring Boot"
        CT["Controllers"] --> SV["NavigationService / LocationService / CampusGraphService"]
        SV --> AS["AStarAlgorithm + Heuristic"]
        SV --> GR["CampusGraph (immutable)"]
        SV --> RP["CampusDataRepository"]
        EH["GlobalExceptionHandler"]
    end
    API -- "HTTP + JSON" --> CT
    RP --> F[("campus.json / data/campus.json")]
```

## Layers

| Layer | Responsibility |
| --- | --- |
| Controller | HTTP mapping and request validation |
| Service | Business rules, route history, keeping paths in step with locations |
| Algorithm | Search only; no knowledge of HTTP or storage |
| Model | Graph structure and its invariants |
| Repository | Loading and saving |

## Request flow: find a route

1. The browser posts `{source, destination}`.
2. `NavigationController` validates the body.
3. `NavigationService` takes the current graph snapshot and runs `AStarAlgorithm`.
4. If any path is blocked, it also searches with all paths open to explain the detour.
5. It adds directions and the walking-time estimate and returns the result with the trace.

## Consistency

`CampusGraphService` holds an immutable snapshot. An edit builds and validates a new graph, saves it, and only then swaps it in. Writers are synchronised; readers never see half an edit, and a rejected edit changes nothing.

## Extending

**PostgreSQL:** implement `CampusDataRepository` and remove `@Repository` from the JSON class. The interface loads and saves the whole campus, which suits this size; a large dataset would call for finer-grained methods.

**Real coordinates:** the simplest route is to convert latitude and longitude to local metres, which needs no code change; see section 5 of the [audit report](AUDIT_REPORT.md). To work in latitude and longitude directly, for example with street-map tiles:

1. Store longitude as `x` and latitude as `y`, and give every path a surveyed length in metres.
2. Replace `EuclideanHeuristic` with a haversine implementation of `Heuristic`, and update the straight-line check in `CampusGraph` (`Node.straightLineDistanceTo`) to match.
3. Update `components/map/geo.ts`, switch the map from `CRS.Simple` to the default, and add a tile layer.
4. Update direction bearings and the 0–2000 coordinate limits in `LocationRequest` and the location form.
