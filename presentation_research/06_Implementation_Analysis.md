# 06. Implementation Analysis

Category: **VERIFIED BY SOURCE CODE** unless stated.

## Flow
Browser → `frontend/lib/api.ts` (fetch, JSON) → controller (validation) → service → `AStarAlgorithm` on an immutable `CampusGraph` → response with path, distance, time, directions and trace.

## Java snippet for a slide
From `backend/src/main/java/com/campusnavigator/algorithm/AStarAlgorithm.java` (shortened; the trace code is left out):
```java
while (!queue.isEmpty()) {
    Score current = queue.poll();                       // lowest f first
    String currentId = current.nodeId();
    if (closedSet.contains(currentId) || current.g() > gScores.get(currentId)) continue;
    closedSet.add(currentId);
    if (currentId.equals(destinationId)) { /* rebuild path from parents */ }

    for (CampusGraph.Connection c : graph.connectionsOf(currentId)) {
        Node neighbour = graph.node(c.neighbourId());
        if (closedSet.contains(neighbour.id()) || c.blocked() || !neighbour.available()) continue;
        Score candidate = score(neighbour, goal, current.g() + c.length());  // f = g + h
        Double known = gScores.get(neighbour.id());
        if (known == null || candidate.g() < known - EPSILON) {
            gScores.put(neighbour.id(), candidate.g());
            parents.put(neighbour.id(), currentId);
            queue.add(candidate);
        }
    }
}
```

## Design points
- **Heuristic is an interface**, so it can be swapped (used to measure h = 0).
- **Blocking** produces a new graph with updated flags; a running search is unaffected.
- **Persistence:** edits and blocks are written to `data/campus.json` through a temporary file, then moved into place. The bundled sample is never modified. Route history is in memory and clears on restart (VERIFIED BY EXECUTION, TC20).
- **Errors:** one JSON shape `{timestamp, status, message, fieldErrors}` (TC34).
- **Walking time:** distance / 1.2 m/s, an estimate that ignores stairs and crowds.
- **Execution time** shown in the app includes recording the trace.

## Changes made during this run
| File | Change | Why | Retest |
|---|---|---|---|
| `model/CampusGraph.java` | Refuses a location without id, name or category | A hand-edited data file missing them let the server start, then fail with HTTP 500 | 37 Java tests, TC35 pass |
| `repository/JsonCampusDataRepository.java` | Requires numeric x and y | A missing x was silently read as 0 | Same |
| `repository/DataFileValidationTest.java` (new) | 5 tests for the above | Prevent regression | Pass |
| `frontend/app/locations/page.tsx` | Darker grey for location ids | Serious contrast failure found by axe | Chrome end-to-end and both axe scans pass |

The A* algorithm was not changed.
