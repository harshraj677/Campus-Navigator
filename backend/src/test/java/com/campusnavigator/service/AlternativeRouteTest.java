package com.campusnavigator.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.campusnavigator.algorithm.AStarAlgorithm;
import com.campusnavigator.algorithm.EuclideanHeuristic;
import com.campusnavigator.model.CampusData;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Node;
import com.campusnavigator.repository.CampusDataRepository;
import com.campusnavigator.repository.JsonCampusDataRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** Checks the alternative route against a brute-force listing of every simple path. */
class AlternativeRouteTest {

    @Test
    void isTheSecondShortestSimplePathForEveryPair() {
        CampusDataRepository repository = new JsonCampusDataRepository(new ObjectMapper(), "");
        CampusData data = repository.load();
        CampusGraphService graphService = new CampusGraphService(repository);
        NavigationService navigation = new NavigationService(graphService,
                new AStarAlgorithm(new EuclideanHeuristic()), new DirectionsBuilder(), 1.2);

        for (Node from : data.locations()) {
            for (Node to : data.locations()) {
                if (from.equals(to)) {
                    continue;
                }
                List<Double> lengths = new ArrayList<>();
                walk(graphService.graph(), from.id(), to.id(), 0, new HashSet<>(), lengths);
                Collections.sort(lengths);

                assertEquals(Math.round(lengths.get(1) * 10) / 10.0,
                        navigation.findAlternativeRoute(from.id(), to.id()).totalDistance(),
                        1e-9, from.id() + " -> " + to.id());
            }
        }
    }

    private static void walk(CampusGraph graph, String at, String goal, double length,
                             Set<String> visited, List<Double> found) {
        if (at.equals(goal)) {
            found.add(length);
            return;
        }
        visited.add(at);
        for (CampusGraph.Connection c : graph.connectionsOf(at)) {
            if (!visited.contains(c.neighbourId())) {
                walk(graph, c.neighbourId(), goal, length + c.length(), visited, found);
            }
        }
        visited.remove(at);
    }
}
