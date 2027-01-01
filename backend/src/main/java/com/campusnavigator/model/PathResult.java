package com.campusnavigator.model;

import java.util.List;

/** Outcome of one A* run. */
public record PathResult(
        boolean success,
        List<String> path,
        double totalDistance,
        List<String> exploredNodes,
        List<AlgorithmStep> trace,
        long executionTimeNanos,
        String message) {

    public double executionTimeMs() {
        return executionTimeNanos / 1_000_000.0;
    }
}
