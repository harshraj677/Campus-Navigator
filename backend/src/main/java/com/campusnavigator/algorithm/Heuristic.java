package com.campusnavigator.algorithm;

import com.campusnavigator.model.Node;

/**
 * h(n): estimated remaining cost. It must never exceed the true remaining cost (admissible)
 * for A* to return a shortest path. Real GPS coordinates would need a haversine version.
 */
@FunctionalInterface
public interface Heuristic {

    double estimate(Node from, Node goal);
}
