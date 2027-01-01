# 05. A* Algorithm Analysis

![Flowchart](diagrams/astar_flowchart.png)

## Formula
`f(n) = g(n) + h(n)`
- g(n): metres walked from the start to n along the best route found so far.
- h(n): straight-line distance from n to the goal, `sqrt((x2 - x1)^2 + (y2 - y1)^2)`, in metres.
- f(n): estimated length of the best route through n.

## Pseudocode (matches `AStarAlgorithm.findPath`)
```
if start or goal is unknown: error
if start or goal is closed: report closed
g[start] = 0; queue = {start with f = h(start)}; explored = {}
while queue is not empty:
    current = remove lowest f (ties: lowest h, then id)
    if current explored or entry outdated: continue
    add current to explored
    if current == goal: return path rebuilt from parent links
    for each neighbour n of current:
        if n explored, path blocked, or n closed: skip
        tentative = g[current] + length(current, n)
        if n unseen or tentative < g[n] - 1e-9:
            g[n] = tentative; parent[n] = current
            push n with f = tentative + h(n)
return "no walkable route"
```

## Implementation checklist
| Item | Where | Status |
|---|---|---|
| Priority queue | `PriorityQueue<Score>`, lazy deletion of outdated entries | VERIFIED BY SOURCE CODE |
| Parent links and path reconstruction | `parents`, `reconstruct` | VERIFIED BY EXECUTION |
| Explored set | `closedSet`; 890 expansions checked, 0 repeats | VERIFIED BY EXECUTION |
| f = g + h and h formula | 890 expansions checked, 0 failures | VERIFIED BY EXECUTION |
| Blocked paths | 6,720 single-blocked cases | VERIFIED BY EXECUTION |
| Unreachable goal | TC09, TC10, 2,143 random queries | VERIFIED BY EXECUTION |

## Heuristic
| Question | Answer |
|---|---|
| Units | Metres on the schematic plane, the same unit as path lengths |
| Admissible (never overestimates)? | Yes. Every path is at least its straight-line length, so by the triangle inequality no route is shorter than the straight line. 256 checks, 0 violations |
| Consistent (`h(n) <= length(n, m) + h(m)`)? | Yes, for the same reason. 896 checks, 0 violations |
| Consequence | g is optimal when a node is first removed (0 violations observed), so no node is expanded twice |

The proof is theoretical; the counts are a check on the sample data. It holds only because `CampusGraph` refuses paths shorter than the straight line.

## Optimality against an independent Dijkstra (VERIFIED BY EXECUTION)
| Set | Cases | Cost mismatches |
|---|---|---|
| Sample campus, all ordered pairs | 240 | 0 |
| Sample campus, each single path blocked | 6,720 | 0 |
| Random graphs, seeds 10000 to 10499, 5 to 200 nodes, 10% blocked | 5,000 queries on 500 graphs (2,143 unreachable) | 0 |

This is strong evidence, not a mathematical proof of the program.

## Alternative route (VERIFIED BY EXECUTION)
Method: remove each path of the best route in turn, rerun A*, keep the shortest result. Any other loop-free route must miss at least one path of the best one, so this gives the true **second-shortest simple path**. Compared with brute-force enumeration:

| Set | Cases | Without any alternative | Mismatches |
|---|---|---|---|
| Sample pairs | 240 | 0 | 0 |
| Single path blocked | 6,720 | 8 | 0 |
| Random small graphs, seeds 20000 to 20199 | 9,164 | 2,820 | 0 |

It is one alternative only, and it may share most of its paths with the best route (Demo 2 differs by one detour).

## Complexity (THEORETICAL EXPLANATION, not measured)
Search: time O((V + E) log V), memory O(V + E). The visualizer trace copies the queue and explored list at every step, so it can grow about quadratically with V. Measured trace sizes are in file 10.
