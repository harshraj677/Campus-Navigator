# 04. Problem Formulation

| Component | Definition | Code |
|---|---|---|
| Initial state | The chosen start location | `sourceId` |
| State space | All locations (16 in the sample) | `CampusGraph.nodes()` |
| Actions | Walk an unblocked path to an open neighbouring location | `CampusGraph.connectionsOf` |
| Transition model | Taking path (u, v) moves the walker from u to v | adjacency list |
| Goal test | Current location equals the destination, checked when the node is taken from the queue | `currentId.equals(destinationId)` |
| Path cost | Sum of path lengths in metres, each greater than zero | `g(n)` |
| Solution | Sequence of locations from start to goal | `PathResult.path` |
| Optimal solution | Solution with the lowest path cost | verified in file 05 |

Checking the goal on removal, not on discovery, is what keeps the answer optimal.

## Example graph (sample data)
![Campus graph](diagrams/campus_graph.png)

Demo 1: start Boys Hostel, goal Computer Science Lab, solution Boys Hostel, Main Ground, CSE Department, Computer Science Lab, cost 470.3 m.

## Data rules that protect the formulation (VERIFIED BY EXECUTION)
No path may be shorter than the straight line between its ends; no self-loops, duplicate ids or duplicate paths; lengths must be finite and positive.
