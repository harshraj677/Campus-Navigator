# 09. Algorithm Comparison: A*, Dijkstra, Uniform Cost Search

## Theory (THEORETICAL EXPLANATION)
| | A* | Dijkstra | Uniform cost search |
|---|---|---|---|
| Orders the queue by | g + h | g | g |
| Uses goal direction | Yes | No | No |
| Optimal here | Yes (consistent h) | Yes (positive lengths) | Yes |

Stopped at the goal, Dijkstra and uniform cost search expand the same nodes here. "h = 0" below is the application's own code with the heuristic removed, which is uniform cost search.

## Measured (VERIFIED BY EXECUTION)
![Expansions](charts/node_expansions.png)

| Nodes | A* expanded | No heuristic expanded | Fewer expansions | Median time saved, app code (with trace) | Median time saved, bare code |
|---|---|---|---|---|---|
| 16 | 3.71 | 9.00 | 58.8% | 37.9% | 46.8% |
| 50 | 11.70 | 19.70 | 40.6% | 22.6% | 21.4% |
| 100 | 19.35 | 50.05 | 61.3% | 65.4% | 80.8% |
| 250 | 50.60 | 119.65 | 57.7% | 75.9% | 66.9% |
| 500 | 131.55 | 343.95 | 61.8% | 72.7% | 74.3% |
| 1024 | 168.70 | 481.05 | 64.9% | 75.0% | 79.6% |

Reduction = (baseline − A*) / baseline × 100. Path distances were identical for all four implementations at every size.

## How to say it
"On the graphs we tested, A* returned the same shortest distances as Dijkstra while expanding about 40 to 65 percent fewer nodes on average."

Do **not** say A* is always faster:
- At 50 nodes the **mean** time of the app's A* (0.177 ms) was higher than without a heuristic (0.146 ms), although its median was lower. Bare A* and bare Dijkstra means were about equal there (0.0096 and 0.0094 ms).
- On the 240 sample pairs, A* expanded fewer nodes for 224, the same for 16, and never more.
- The benefit depends on graph shape and on how close straight-line distance is to walking distance.

Demo query: without a heuristic the search expands 12 locations; A* expands 5.
