package com.campusnavigator.algorithm;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.campusnavigator.model.CampusData;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Node;
import com.campusnavigator.model.PathResult;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.io.IOException;
import org.junit.jupiter.api.Test;

/**
 * Validates the campus.json that ships with the application, whatever it contains. The other
 * tests use a frozen copy, so replacing the sample campus with real data does not break them.
 */
class ShippedCampusDataTest {

    @Test
    void everyPairIsReachableByAShortestRoute() throws IOException {
        CampusData data = new ObjectMapper()
                .readValue(new File("src/main/resources/campus.json"), CampusData.class);
        // Construction rejects duplicates, dangling paths and paths shorter than a straight line.
        CampusGraph graph = new CampusGraph(data.locations(), data.paths());
        AStarAlgorithm aStar = new AStarAlgorithm(new EuclideanHeuristic());

        for (Node from : graph.nodes()) {
            for (Node to : graph.nodes()) {
                if (!from.available() || !to.available()) {
                    continue;
                }
                PathResult result = aStar.findPath(graph, from.id(), to.id());
                assertTrue(result.success(), from.id() + " cannot reach " + to.id());
                assertEquals(
                        DijkstraReference.shortestDistance(graph, from.id(), to.id()).orElseThrow(),
                        result.totalDistance(), 1e-6, from.id() + " -> " + to.id());
            }
        }
    }
}
