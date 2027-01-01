# 03. PEAS and Agent Design

Category: **THEORETICAL EXPLANATION** (classification), grounded in the source code.

![PEAS](diagrams/peas_diagram.png)

## PEAS
| Element | In this project |
|---|---|
| Performance measure | Shortest total walking distance; destination reached; blocked paths and closed locations avoided; few nodes expanded |
| Environment | Campus graph: locations, walking paths, lengths, blocked flags, open or closed status |
| Actuators | Displayed route, directions, distance, estimated time, search trace |
| Sensors | User's choice of start and destination; current graph data read from the server |

## Environment properties
| Property | Value | Reason |
|---|---|---|
| Observability | Fully observable | The agent reads the whole graph, including blocks |
| Determinism | Deterministic | A path always leads to the same place; ties are broken by h, then id |
| Episodic or sequential | Sequential | Each step chosen affects which routes remain |
| Static or dynamic | Static during a search | A search works on an immutable graph; edits apply to the next request |
| Discrete or continuous | Discrete | Finite locations and moves |
| Agents | Single agent | No other agents are modelled |
| Known or unknown | Known | The effect of every action is known |

## Agent type
A **goal-based** problem-solving (search) agent that also uses a cost measure to choose the cheapest way to the goal. It plans the whole route before acting. It is not a learning agent: nothing is trained, and it does not improve with use. It is not a simple reflex agent, because it looks ahead through future states. Some textbooks would call a cost-minimising planner utility-based; state the goal-based view and mention path cost.

**Why it counts as AI:** informed (heuristic) search is a classical AI technique. Do not describe it as machine learning.

**Limit of "sensors":** there is no GPS, camera or live sensing. Blocked paths are entered by a person.
