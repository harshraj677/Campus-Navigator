# The A\* Implementation

Source: [`AStarAlgorithm.java`](../backend/src/main/java/com/campusnavigator/algorithm/AStarAlgorithm.java)

## Evaluation function

```
f(n) = g(n) + h(n)
```

`g(n)` is the cost of the best path found so far from the start to `n`. `h(n)` is the Euclidean distance from `n` to the destination:

```
h(n) = sqrt((xg - xn)^2 + (yg - yn)^2)
```

## Data structures

| Structure | Purpose |
| --- | --- |
| `PriorityQueue<Score>` | Frontier, ordered by f, then h, then id (deterministic) |
| `HashMap<String, Double>` | Best known g per node |
| `HashMap<String, String>` | Parent of each node, for path reconstruction |
| `HashSet<String>` | Closed (already expanded) nodes |
| Adjacency list in `CampusGraph` | Weighted neighbours of each node |

## Pseudocode

```
g[start] = 0;  push start
while queue not empty:
    n = pop lowest f
    if n is closed or the entry is outdated: continue
    close n
    if n == goal: return path by following parents
    for each neighbour m of n:
        skip if m is closed, the path is blocked, or m is a closed location
        t = g[n] + length(n, m)
        if m is new or t < g[m]:
            g[m] = t; parent[m] = n; push m with f = t + h(m)
return "no route"
```

Java's `PriorityQueue` has no "decrease key" operation, so an improved node is pushed again and the outdated entry is ignored when it surfaces.

## Why the route is optimal

- **Admissible:** `h` never exceeds the true remaining distance, because no walk is shorter than a straight line.
- **Consistent:** `h(n) <= length(n, m) + h(m)`. This follows from the triangle inequality and `length(n, m) >= straight line(n, m)`.

With a consistent heuristic, a node's g-value is already optimal when it is first removed from the queue, so no node needs reopening. `CampusGraph` enforces the length condition, and `AStarAlgorithmTest` checks consistency on the sample data and compares results with Dijkstra on every pair and on 200 random graphs.

## Worked example: Boys Hostel to Computer Science Lab

| Step | Expanded | g | h | f |
| --- | --- | --- | --- | --- |
| 1 | Boys Hostel | 0.0 | 399.2 | 399.2 |
| 2 | Canteen | 156.5 | 250.4 | 407.0 |
| 3 | Main Ground | 265.0 | 150.4 | 415.4 |
| 4 | CSE Department | 387.1 | 83.2 | 470.3 |
| 5 | Computer Science Lab | 470.3 | 0.0 | 470.3 |

Route: Boys Hostel → Main Ground → CSE Department → Computer Science Lab, **470.3 m**.

Note step 2: the Canteen looked promising and was explored, but it is not on the final route. Exploring a node and using it are different things. Only 5 of 16 nodes were expanded.

## Alternative route

Any simple route other than the shortest one must avoid at least one of the shortest route's paths. The server removes each of those paths in turn, reruns A\*, and keeps the best result. This is exactly the second-shortest simple route.

## Complexity

With `V` nodes and `E` edges the search takes `O((V + E) log V)` in the worst case. Recording the educational trace copies the queue at every step, which adds up to `O(V^2 log V)`. That is negligible at campus size, and the reported execution time includes it.

## Status returned

| Situation | Result |
| --- | --- |
| Route found | `success = true`, path, distance, explored nodes, trace |
| Start equals destination | Success, one node, 0 m (the REST API rejects this earlier) |
| Unreachable or all paths blocked | `success = false` with a message |
| Start or destination closed | `success = false` with a message |
| Unknown id | `UnknownLocationException` (HTTP 404) |
