# AI-Based Campus Walking Navigation System Using the A\* Search Algorithm

> **Later run (17 December 2026):** 37 Java tests pass after data-loading validation was added. See [the research package](../presentation_research/08_Test_Cases_and_Results.md); the figures below describe the earlier run.

## Abstract

Finding the shortest way between places on a campus is difficult for new students and visitors, and harder when a walkway is closed. This project, Campus Navigator, models a campus as a weighted undirected graph and finds shortest walking routes with the A\* informed search algorithm, implemented manually in Java with a Euclidean distance heuristic. A Spring Boot service exposes the search through a REST API, and a Next.js web application shows routes on an interactive schematic map, gives walking directions, supports blocked paths and alternative routes, and replays the algorithm's actual execution step by step. On a sample campus of 16 locations and 28 paths, A\* returned the same distances as an independent Dijkstra implementation for every pair of locations while expanding 59% fewer nodes on average.

## Problem statement

Given a set of campus locations, walkways of known length between them, and possibly some walkways that are closed, find the shortest walkable route from a chosen start to a chosen destination, and present it clearly.

## Objectives

1. Implement the A\* search algorithm correctly in Java.
2. Verify that the routes it returns are optimal.
3. Recalculate routes when paths are blocked.
4. Present routes on an interactive map with distance and estimated walking time.
5. Make the search process visible for learning.
6. Allow campus data to be edited safely.

## Existing system

Campus wayfinding usually relies on printed maps, signboards and asking others. General map services are built mainly around public roads and may not include internal walkways.

| Limitation of the usual approach | Effect |
| --- | --- |
| Static map | Does not reflect closed walkways |
| No route calculation | The walker must judge the shortest way |
| No distance or time | Hard to plan |

## Proposed system

A web application backed by an A\* route engine:

- Shortest and second-shortest routes with directions, distance and estimated time.
- Blocking of paths and closing of locations, with automatic re-routing.
- A visualizer of the real search trace.
- Management of locations and paths with validation.

**Scope:** outdoor walking routes on a sample schematic campus. It does not track the walker's position.

## System architecture

```mermaid
flowchart TB
    U["User's browser"] --> F["Presentation: Next.js, React, Leaflet"]
    F -- "REST / JSON" --> C["Controllers"]
    C --> S["Services"]
    S --> A["A* algorithm"]
    S --> G["Campus graph"]
    A --> G
    S --> R["Repository"]
    R --> D[("JSON file")]
```

The algorithm has no knowledge of HTTP or storage. The repository is an interface, so a database can replace the JSON file.

## Use-case diagram

Mermaid has no dedicated use-case notation, so actors are boxes and use cases are rounded shapes. There is no login, so "Data maintainer" is a role rather than an enforced account.

```mermaid
flowchart LR
    V["Student / Visitor"]
    M["Data maintainer"]
    E["Evaluator / Learner"]
    subgraph System["Campus Navigator"]
        U1(["Find shortest route"])
        U2(["View alternative route"])
        U3(["View directions and map"])
        U4(["Block or reopen a path"])
        U5(["Manage locations and paths"])
        U6(["Replay the A* search"])
        U7(["View campus statistics"])
    end
    V --- U1
    V --- U2
    V --- U3
    V --- U7
    M --- U4
    M --- U5
    E --- U6
    E --- U1
    U2 -. includes .-> U1
    U6 -. includes .-> U1
```

## Class diagram

```mermaid
classDiagram
    class Node {
        +String id
        +String name
        +Category category
        +double x
        +double y
        +boolean available
        +straightLineDistanceTo(Node) double
    }
    class Edge {
        +String from
        +String to
        +Double distance
        +boolean blocked
        +id() String
    }
    class CampusGraph {
        +node(id) Node
        +connectionsOf(id) List
        +withBlocked(predicate) CampusGraph
    }
    class Heuristic {
        <<interface>>
        +estimate(from, goal) double
    }
    class EuclideanHeuristic
    class AStarAlgorithm {
        +findPath(graph, sourceId, destinationId) PathResult
    }
    class PathResult {
        +boolean success
        +List path
        +double totalDistance
        +List exploredNodes
        +List trace
    }
    class AlgorithmStep {
        +Type type
        +Score current
        +List openSet
        +List closedSet
        +String explanation
    }
    class NavigationService {
        +findRoute(source, destination) RouteResponse
        +findAlternativeRoute(source, destination) RouteResponse
    }
    class LocationService
    class CampusGraphService {
        +graph() CampusGraph
        +setBlocked(pathId, blocked) PathView
    }
    class CampusDataRepository {
        <<interface>>
        +load() CampusData
        +save(CampusData)
    }
    class JsonCampusDataRepository

    Heuristic <|.. EuclideanHeuristic
    CampusDataRepository <|.. JsonCampusDataRepository
    AStarAlgorithm --> Heuristic
    AStarAlgorithm ..> CampusGraph
    AStarAlgorithm ..> PathResult
    PathResult *-- AlgorithmStep
    CampusGraph o-- Node
    CampusGraph o-- Edge
    NavigationService --> AStarAlgorithm
    NavigationService --> CampusGraphService
    LocationService --> CampusGraphService
    CampusGraphService --> CampusDataRepository
    CampusGraphService --> CampusGraph
```

## A\* flowchart

```mermaid
flowchart TD
    S([Start]) --> V{"Both locations exist?"}
    V -- No --> X([Error: unknown location])
    V -- Yes --> O{"Both open?"}
    O -- No --> N([No route])
    O -- Yes --> I["g(start) = 0; put start in queue"]
    I --> Q{"Queue empty?"}
    Q -- Yes --> N
    Q -- No --> P["Remove node n with lowest f"]
    P --> D{"Already explored or outdated?"}
    D -- Yes --> Q
    D -- No --> C["Mark n explored"]
    C --> G{"n is the destination?"}
    G -- Yes --> R["Follow parents back to start"]
    R --> F([Return route and trace])
    G -- No --> L["For each neighbour m: skip if explored, blocked or closed"]
    L --> T["t = g(n) + length(n, m)"]
    T --> B{"m new, or t better than g(m)?"}
    B -- Yes --> U["g(m) = t; parent(m) = n; queue m with f = t + h(m)"]
    B -- No --> K["Leave m unchanged"]
    U --> Q
    K --> Q
```

The loop over neighbours is drawn once for readability; every neighbour is processed before returning to the queue.

## Algorithm explanation

A\* ranks each discovered node by `f(n) = g(n) + h(n)`:

- `g(n)`: length of the best path found so far from the start to `n`.
- `h(n)`: straight-line distance from `n` to the destination.
- `f(n)`: estimated length of the best route through `n`.

It repeatedly expands the node with the smallest `f`. Because a walkway can never be shorter than a straight line (the system enforces this), `h` is **admissible** and **consistent**, so the first time the destination is removed from the queue its path is a shortest one.

**Worked example, Boys Hostel to Computer Science Lab**

| Step | Expanded | g | h | f |
| --- | --- | --- | --- | --- |
| 1 | Boys Hostel | 0.0 | 399.2 | 399.2 |
| 2 | Canteen | 156.5 | 250.4 | 407.0 |
| 3 | Main Ground | 265.0 | 150.4 | 415.4 |
| 4 | CSE Department | 387.1 | 83.2 | 470.3 |
| 5 | Computer Science Lab | 470.3 | 0.0 | 470.3 |

Result: Boys Hostel → Main Ground → CSE Department → Computer Science Lab, 470.3 m. The Canteen was explored but is not on the route.

**Alternative route.** Each path of the shortest route is removed in turn and A\* is rerun; the best of these results is the second-shortest simple route.

## Complexity analysis

`V` = locations, `E` = paths.

| Operation | Time | Space |
| --- | --- | --- |
| A\* search, binary-heap queue with lazy deletion | O((V + E) log V) worst case | O(V + E) |
| Recording the trace (copies and sorts the queue at each step) | O(V² log V) worst case | O(V²) |
| Alternative route (one search per path on the best route) | O(V (V + E) log V), plus trace recording for each run | As above |

The heuristic does not change the worst-case bound. It reduces the number of nodes expanded in practice: an average of 3.71 against 9.00 without it on the sample campus.

## Test cases and results

All cases below passed on 17 December 2026 (32 Java tests in total).

| ID | Test case | Expected result | Result |
| --- | --- | --- | --- |
| TC01 | Direct path is shortest | Direct path returned | Pass |
| TC02 | Several alternative paths | Cheapest returned | Pass |
| TC03 | Better route to a queued node | g-score updated | Pass |
| TC04 | All routes blocked | Failure with `NO_PATH` | Pass |
| TC05 | Blocked edge | Edge not used | Pass |
| TC06 | Unknown source | Error | Pass |
| TC07 | Unknown destination | Error | Pass |
| TC08 | Same source and destination | One node, 0 m | Pass |
| TC09 | Disconnected location | Failure | Pass |
| TC10 | Block an edge, search again | Alternative route | Pass |
| TC11 | 200 random graphs | Same distance as Dijkstra | Pass |
| TC12 | Every pair on the sample campus | Same distance as Dijkstra | Pass |
| TC13 | Heuristic consistency | h(n) ≤ cost + h(m) | Pass |
| TC14 | Path shorter than straight line | Rejected | Pass |
| TC15 | Closed location | Not used | Pass |
| TC16 | Trace against result | Consistent | Pass |
| TC17 | Heuristic against h = 0 | Fewer nodes, same distance | Pass |
| TC18 | Shipped data file | Valid, all open pairs reachable optimally | Pass |
| TC19 | Alternative route, all 240 pairs | Equals brute-force second-shortest | Pass |
| TC20 | Health and graph API | 16 locations, 28 paths | Pass |
| TC21 | List and fetch locations | Data or 404 | Pass |
| TC22 | Add, move, delete a location | Paths stay in step | Pass |
| TC23 | Invalid location input | 400 or 409, nothing changed | Pass |
| TC24 | Unbounded length, numeric category | 400 | Pass |
| TC25 | Known route through the API | 180 m, 2.5 min | Pass |
| TC26 | Route API errors | 400, 404, 405 | Pass |
| TC27 | Block, detour, unblock, reset | Detour reported, then restored | Pass |
| TC28 | Destination cut off | `success: false` | Pass |
| TC29 | Alternative route API | A different route | Pass |
| TC30 | Statistics | Reflect current data | Pass |
| TC31 | Repeated search | Counted once | Pass |
| TC32 | CORS for the frontend origin | Allowed | Pass |

Browser checks (57) also passed; see the [audit report](AUDIT_REPORT.md).

## Limitations

- Sample locations and distances; the map is schematic, not geographic.
- No GPS or live position.
- Fixed walking speed (1.2 m/s); no stairs, slopes, weather or accessibility information.
- All paths are two-way.
- No authentication, so it is suitable only for local demonstration.
- The full search trace makes responses large on big graphs.
- Route history is not stored permanently.

## Future enhancements

- Surveyed campus data.
- Step-free and covered-walkway route preferences.
- Indoor navigation across floors.
- Live GPS guidance.
- Administrator login and a PostgreSQL database.
- Time-dependent closures, for example during examinations.

## Conclusion

The project shows that classical informed search solves campus route finding reliably and explainably. The Java A\* implementation returned optimal routes in every comparison with an independent method, and the straight-line heuristic reduced the search effort noticeably. The visualizer makes the reasoning behind each route inspectable. The main work before real use is collecting surveyed campus data and securing the editing functions.

## References

1. P. E. Hart, N. J. Nilsson and B. Raphael, "A Formal Basis for the Heuristic Determination of Minimum Cost Paths", *IEEE Transactions on Systems Science and Cybernetics*, 4(2), 1968.
2. E. W. Dijkstra, "A Note on Two Problems in Connexion with Graphs", *Numerische Mathematik*, 1, 1959.
3. S. Russell and P. Norvig, *Artificial Intelligence: A Modern Approach*, Pearson.
