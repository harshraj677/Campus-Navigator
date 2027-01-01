# Project Overview

## Title

AI-Based Campus Walking Navigation System Using the A\* Search Algorithm

## Problem

Students and visitors lose time finding places on a campus, and the shortest way changes when a walkway is closed.

## Solution

The campus is modelled as a weighted, undirected graph. Locations are nodes, walkways are edges and edge weights are lengths in metres. A Java implementation of A\* searches this graph; a web application presents the result.

## Where the AI is

The project uses **informed state-space search**, a classical AI technique:

| Concept | In this project |
| --- | --- |
| State | The location the walker is at |
| Initial state | Start location |
| Goal test | Is this the destination? |
| Actions | Walk an open path to a neighbouring location |
| Path cost | Total metres walked |
| Heuristic | Straight-line distance to the destination |

There is no machine learning, training data or external AI service.

## Main capabilities

- Shortest route with directions, distance and estimated walking time.
- Second-shortest alternative route.
- Blocking paths and closing locations, with automatic re-routing.
- Step-by-step replay of the real search.
- Editing of locations and paths, validated to keep the graph consistent.

## Sample data

16 locations and 28 paths. All are illustrative and do not describe a real campus.

## Design decisions

- **Schematic coordinates.** Surveyed coordinates were not available, so positions are metres on a flat plane. Inventing latitude and longitude would have implied accuracy that does not exist.
- **Admissibility is enforced, not assumed.** A path shorter than its straight line is rejected when data is loaded or edited.
- **A junction node.** "Central Junction" shows that a graph node can be a crossroads as well as a building.
- **The trace comes from the search.** The visualizer draws only what the server recorded while running A\*.
