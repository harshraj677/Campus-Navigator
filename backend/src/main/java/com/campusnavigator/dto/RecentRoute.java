package com.campusnavigator.dto;

import java.time.Instant;

public record RecentRoute(
        String source,
        String destination,
        String sourceName,
        String destinationName,
        double totalDistance,
        double estimatedTimeMinutes,
        Instant requestedAt) {
}
