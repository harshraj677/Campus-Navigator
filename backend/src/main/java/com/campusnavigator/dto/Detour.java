package com.campusnavigator.dto;

import java.util.List;

/** Why a route differs from normal. extraDistance is null when no route remains. */
public record Detour(List<PathView> blockedPaths, double normalDistance, Double extraDistance) {
}
