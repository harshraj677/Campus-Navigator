package com.campusnavigator.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * An undirected walking path between two locations.
 *
 * @param distance walking length in metres, or {@code null} to use the straight-line distance
 * @param blocked a blocked path stays in the graph but is never used for routing
 */
public record Edge(
        String from,
        String to,
        @JsonInclude(JsonInclude.Include.NON_NULL) Double distance,
        boolean blocked) {

    /** Direction-independent identifier, so A-B and B-A are the same path. */
    public static String idOf(String a, String b) {
        return a.compareTo(b) <= 0 ? a + "--" + b : b + "--" + a;
    }

    @JsonIgnore
    public String id() {
        return idOf(from, to);
    }

    public boolean touches(String nodeId) {
        return from.equals(nodeId) || to.equals(nodeId);
    }

    public String otherEnd(String nodeId) {
        return from.equals(nodeId) ? to : from;
    }

    public Edge withBlocked(boolean value) {
        return new Edge(from, to, distance, value);
    }
}
