package com.campusnavigator.model;

import java.util.List;

/**
 * A snapshot of the search after one iteration of A*. The visualizer replays these verbatim.
 *
 * @param current the node removed from the priority queue (null on failure)
 * @param neighbours how each connection of the current node was treated
 * @param openSet the frontier after this step, in priority order
 * @param closedSet expanded nodes, in the order they were expanded
 * @param currentPath best known path from the source to the current node
 */
public record AlgorithmStep(
        int step,
        Type type,
        Score current,
        List<Evaluation> neighbours,
        List<Score> openSet,
        List<String> closedSet,
        List<String> currentPath,
        String explanation) {

    public enum Type { INITIALIZE, EXPAND, GOAL_REACHED, NO_PATH }

    public enum Outcome { ADDED, UPDATED, NOT_IMPROVED, ALREADY_EXPLORED, BLOCKED, CLOSED_LOCATION }

    /** g = cost so far, h = heuristic estimate to the destination, f = g + h. */
    public record Score(String nodeId, double g, double h, double f) {
    }

    /** tentativeG, h and f are null when the connection was skipped without being scored. */
    public record Evaluation(
            String nodeId,
            double edgeLength,
            Double tentativeG,
            Double h,
            Double f,
            Outcome outcome) {
    }
}
