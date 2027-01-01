package com.campusnavigator.algorithm;

import com.campusnavigator.model.AlgorithmStep;
import com.campusnavigator.model.AlgorithmStep.Evaluation;
import com.campusnavigator.model.AlgorithmStep.Outcome;
import com.campusnavigator.model.AlgorithmStep.Score;
import com.campusnavigator.model.AlgorithmStep.Type;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Node;
import com.campusnavigator.model.PathResult;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * A* search over the campus graph.
 *
 * <pre>f(n) = g(n) + h(n)</pre>
 *
 * <p>Because the heuristic is consistent (see {@link CampusGraph}), a node's g-score is optimal
 * the first time it is taken from the priority queue, so it is never expanded twice.
 */
@Component
public class AStarAlgorithm {

    /** Priority order: lowest f, then lowest h (closer to the goal), then id for determinism. */
    private static final Comparator<Score> PRIORITY = Comparator
            .comparingDouble(Score::f)
            .thenComparingDouble(Score::h)
            .thenComparing(Score::nodeId);

    /** Guards against floating-point noise being reported as a shorter path. */
    private static final double EPSILON = 1e-9;

    private final Heuristic heuristic;

    public AStarAlgorithm(Heuristic heuristic) {
        this.heuristic = heuristic;
    }

    /**
     * Finds the shortest walkable path between two locations.
     *
     * @throws UnknownLocationException if either id is not in the graph
     */
    public PathResult findPath(CampusGraph graph, String sourceId, String destinationId) {
        if (!graph.contains(sourceId)) {
            throw new UnknownLocationException("source", sourceId);
        }
        if (!graph.contains(destinationId)) {
            throw new UnknownLocationException("destination", destinationId);
        }

        long startedAt = System.nanoTime();
        Node source = graph.node(sourceId);
        Node goal = graph.node(destinationId);

        if (!source.available() || !goal.available()) {
            Node closed = source.available() ? goal : source;
            return new PathResult(false, List.of(), 0, List.of(), List.of(),
                    System.nanoTime() - startedAt, closed.name() + " is currently closed.");
        }

        PriorityQueue<Score> queue = new PriorityQueue<>(PRIORITY);
        Map<String, Double> gScores = new HashMap<>();
        Map<String, String> parents = new HashMap<>();
        Set<String> closedSet = new HashSet<>();
        Map<String, Score> frontier = new HashMap<>(); // live queue entries, for the trace
        List<String> explored = new ArrayList<>();
        List<AlgorithmStep> trace = new ArrayList<>();

        Score start = score(source, goal, 0);
        gScores.put(sourceId, 0.0);
        queue.add(start);
        frontier.put(sourceId, start);
        trace.add(new AlgorithmStep(0, Type.INITIALIZE, start, List.of(), sorted(frontier),
                List.of(), List.of(sourceId), String.format(Locale.ROOT,
                "Start at %s. g = 0 because nothing has been walked yet, and h = %.1f m is the "
                        + "straight-line estimate to %s. It is placed in the priority queue.",
                source.name(), start.h(), goal.name())));

        while (!queue.isEmpty()) {
            Score current = queue.poll();
            String currentId = current.nodeId();

            // A node is re-queued when a better route is found; skip the outdated entries.
            if (closedSet.contains(currentId) || current.g() > gScores.get(currentId)) {
                continue;
            }

            String selection = selectionReason(graph, current, sorted(frontier));
            frontier.remove(currentId);
            closedSet.add(currentId);
            explored.add(currentId);

            if (currentId.equals(destinationId)) {
                List<String> path = reconstruct(parents, currentId);
                trace.add(new AlgorithmStep(trace.size(), Type.GOAL_REACHED, current, List.of(),
                        sorted(frontier), List.copyOf(explored), path, String.format(Locale.ROOT,
                        "%s The destination has been reached, so the search stops. Following the "
                                + "parent links backwards gives the shortest route of %.1f m.",
                        selection, current.g())));
                return new PathResult(true, path, current.g(), List.copyOf(explored),
                        List.copyOf(trace), System.nanoTime() - startedAt,
                        "Shortest route found.");
            }

            List<Evaluation> evaluations = new ArrayList<>();
            for (CampusGraph.Connection connection : graph.connectionsOf(currentId)) {
                Node neighbour = graph.node(connection.neighbourId());
                Outcome skip = null;
                if (closedSet.contains(neighbour.id())) {
                    skip = Outcome.ALREADY_EXPLORED;
                } else if (connection.blocked()) {
                    skip = Outcome.BLOCKED;
                } else if (!neighbour.available()) {
                    skip = Outcome.CLOSED_LOCATION;
                }
                if (skip != null) {
                    evaluations.add(new Evaluation(
                            neighbour.id(), connection.length(), null, null, null, skip));
                    continue;
                }

                Score candidate = score(neighbour, goal, current.g() + connection.length());
                Double known = gScores.get(neighbour.id());
                Outcome outcome;
                if (known == null) {
                    outcome = Outcome.ADDED;
                } else if (candidate.g() < known - EPSILON) {
                    outcome = Outcome.UPDATED;
                } else {
                    outcome = Outcome.NOT_IMPROVED;
                }
                if (outcome != Outcome.NOT_IMPROVED) {
                    gScores.put(neighbour.id(), candidate.g());
                    parents.put(neighbour.id(), currentId);
                    queue.add(candidate);
                    frontier.put(neighbour.id(), candidate);
                }
                evaluations.add(new Evaluation(neighbour.id(), connection.length(),
                        candidate.g(), candidate.h(), candidate.f(), outcome));
            }

            trace.add(new AlgorithmStep(trace.size(), Type.EXPAND, current,
                    List.copyOf(evaluations), sorted(frontier), List.copyOf(explored),
                    reconstruct(parents, currentId),
                    selection + " " + summarise(evaluations)));
        }

        trace.add(new AlgorithmStep(trace.size(), Type.NO_PATH, null, List.of(), List.of(),
                List.copyOf(explored), List.of(),
                "The priority queue is empty and " + goal.name() + " was never reached, so no "
                        + "walkable route exists."));
        return new PathResult(false, List.of(), 0, List.copyOf(explored), List.copyOf(trace),
                System.nanoTime() - startedAt,
                "No walkable route from " + source.name() + " to " + goal.name() + ".");
    }

    private Score score(Node node, Node goal, double g) {
        double h = heuristic.estimate(node, goal);
        return new Score(node.id(), g, h, g + h);
    }

    private static List<Score> sorted(Map<String, Score> frontier) {
        return frontier.values().stream().sorted(PRIORITY).toList();
    }

    private static List<String> reconstruct(Map<String, String> parents, String endId) {
        LinkedList<String> path = new LinkedList<>();
        for (String id = endId; id != null; id = parents.get(id)) {
            path.addFirst(id);
        }
        return Collections.unmodifiableList(new ArrayList<>(path));
    }

    private static String selectionReason(CampusGraph graph, Score current, List<Score> frontier) {
        String base = String.format(Locale.ROOT, "%s is selected: f = g + h = %.1f + %.1f = %.1f.",
                graph.node(current.nodeId()).name(), current.g(), current.h(), current.f());
        if (frontier.size() == 1) {
            return base + " It is the only node in the priority queue.";
        }
        Score next = frontier.get(1);
        String relation = next.f() - current.f() > 0.05 ? "lower than" : "tied with";
        return base + String.format(Locale.ROOT, " That is %s the next best, %s (f = %.1f).",
                relation, graph.node(next.nodeId()).name(), next.f());
    }

    private static String summarise(List<Evaluation> evaluations) {
        long added = count(evaluations, Outcome.ADDED);
        long updated = count(evaluations, Outcome.UPDATED);
        long blocked = count(evaluations, Outcome.BLOCKED) + count(evaluations, Outcome.CLOSED_LOCATION);
        String text = "Its neighbours are checked: " + added + " added to the queue, "
                + updated + " improved.";
        if (blocked == 0) {
            return text;
        }
        return text + " " + blocked + (blocked == 1 ? " was" : " were") + " skipped as blocked or closed.";
    }

    private static long count(List<Evaluation> evaluations, Outcome outcome) {
        return evaluations.stream().filter(e -> e.outcome() == outcome).count();
    }
}
