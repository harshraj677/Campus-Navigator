package com.campusnavigator.model;

/**
 * A campus location (graph vertex).
 *
 * @param x schematic position in metres, increasing eastwards
 * @param y schematic position in metres, increasing northwards
 * @param available a closed location cannot be a start, destination or way-through
 * @param featured shown first under popular destinations
 */
public record Node(
        String id,
        String name,
        Category category,
        String description,
        double x,
        double y,
        boolean available,
        boolean featured) {

    /** Straight-line distance to another location, in metres. */
    public double straightLineDistanceTo(Node other) {
        return Math.hypot(x - other.x, y - other.y);
    }
}
