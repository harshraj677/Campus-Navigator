# 11. Campus Data Analysis

**The data is an illustrative schematic sample. It is not PESITM and does not describe any real campus.** Coordinates are positions in metres on a flat drawing, not latitude and longitude.

![Graph](diagrams/campus_graph.png)

## Shipped `campus.json` (VERIFIED BY EXECUTION)
| Measure | Value |
|---|---|
| Locations / paths | 16 / 28 |
| Connected components / isolated locations | 1 / 0 |
| Degree (minimum, mean, maximum) | 2, 3.5, 5 |
| Total path length | 3,716.28 m |
| Paths with an explicit length | 9 (the others use straight-line length) |
| Duplicate ids, names or paths; self-loops | 0 |
| Invalid lengths or coordinates; missing information | 0 |
| Blocking any one of the 28 paths disconnects the campus | Never |
| Removing any one of the 16 locations disconnects the rest | Never |

So one closure never cuts anyone off; two can (Demo 3).

## What the loader rejects (VERIFIED BY EXECUTION)
Rejected: zero, negative, NaN or infinite length; duplicate location id; duplicate path; self-loop; path to an unknown location; missing id, name, category, x or y.

**Still accepted (open issues):** two locations with the same name, and a negative coordinate, when the data file is edited by hand. The editing API limits x and y to 0 to 2000.

## Needed to map PESITM
None of this is in the project, and none of it should be guessed.
1. Permission and an agreed list of buildings, entrances and junctions.
2. A measured position for each, from a survey, GPS or an official scaled plan.
3. Every walkable path and its measured walking length.
4. Stairs, ramps, gates, opening hours and restricted areas.
5. A named person who keeps closures up to date.
6. Positions converted to metres on one plane (0 to 2000), so no path is shorter than its straight line.
7. A walk-through that checks several routes on foot.
