package com.campusnavigator.algorithm;

import com.campusnavigator.model.CampusGraph;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;

/**
 * Deliberately simple O(n^2) Dijkstra, sharing no code with A*, used to confirm optimality.
 */
final class DijkstraReference {

    private DijkstraReference() {
    }

    static OptionalDouble shortestDistance(CampusGraph graph, String source, String goal) {
        Map<String, Double> distance = new HashMap<>(Map.of(source, 0.0));
        Set<String> done = new HashSet<>();
        while (true) {
            String nearest = distance.keySet().stream()
                    .filter(id -> !done.contains(id))
                    .min((a, b) -> Double.compare(distance.get(a), distance.get(b)))
                    .orElse(null);
            if (nearest == null) {
                return OptionalDouble.empty();
            }
            if (nearest.equals(goal)) {
                return OptionalDouble.of(distance.get(goal));
            }
            done.add(nearest);
            for (CampusGraph.Connection c : graph.connectionsOf(nearest)) {
                if (!c.blocked() && graph.node(c.neighbourId()).available()) {
                    distance.merge(c.neighbourId(), distance.get(nearest) + c.length(), Math::min);
                }
            }
        }
    }
}
