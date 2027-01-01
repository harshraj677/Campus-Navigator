package com.campusnavigator.dto;

import com.campusnavigator.model.AlgorithmStep;
import java.util.List;

public record RouteResponse(
        boolean success,
        String message,
        String source,
        String destination,
        List<String> path,
        double totalDistance,
        double estimatedTimeMinutes,
        double walkingSpeedMps,
        int nodesExplored,
        double executionTimeMs,
        List<String> exploredNodes,
        List<DirectionStep> directions,
        Detour detour,
        List<AlgorithmStep> algorithmTrace) {
}
