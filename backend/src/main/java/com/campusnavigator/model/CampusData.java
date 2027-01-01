package com.campusnavigator.model;

import java.util.List;

/** The persisted form of the campus: everything in {@code campus.json}. */
public record CampusData(String campusName, String notice, List<Node> locations, List<Edge> paths) {

    public CampusData {
        locations = locations == null ? List.of() : List.copyOf(locations);
        paths = paths == null ? List.of() : List.copyOf(paths);
    }

    public CampusData withLocations(List<Node> newLocations) {
        return new CampusData(campusName, notice, newLocations, paths);
    }

    public CampusData withPaths(List<Edge> newPaths) {
        return new CampusData(campusName, notice, locations, newPaths);
    }
}
