package com.campusnavigator.dto;

import java.util.List;

public record StatisticsResponse(
        int totalLocations,
        int openLocations,
        int totalPaths,
        int availablePaths,
        int blockedPaths,
        int pathsAtClosedLocations,
        double totalPathLength,
        List<PopularDestination> popularDestinations,
        List<RecentRoute> recentRoutes) {

    public record PopularDestination(String id, String name, String category, int timesRequested) {
    }
}
