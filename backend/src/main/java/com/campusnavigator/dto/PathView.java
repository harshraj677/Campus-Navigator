package com.campusnavigator.dto;

public record PathView(
        String id,
        String from,
        String to,
        String fromName,
        String toName,
        double distance,
        boolean customDistance,
        boolean blocked,
        boolean closedByLocation) {
}
