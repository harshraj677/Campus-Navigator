package com.campusnavigator.service;

import com.campusnavigator.dto.DirectionStep;
import com.campusnavigator.model.CampusGraph;
import com.campusnavigator.model.Node;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

/** Turns a node path into walking instructions using the schematic positions (y is north). */
@Component
public class DirectionsBuilder {

    private static final String[] COMPASS = {
            "north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"
    };

    public List<DirectionStep> build(CampusGraph graph, List<String> path) {
        if (path.size() < 2) {
            return List.of();
        }
        List<DirectionStep> steps = new ArrayList<>();
        double previousBearing = 0;
        for (int i = 0; i < path.size() - 1; i++) {
            Node from = graph.node(path.get(i));
            Node to = graph.node(path.get(i + 1));
            double length = graph.connectionsOf(from.id()).stream()
                    .filter(c -> c.neighbourId().equals(to.id()))
                    .findFirst().orElseThrow().length();
            double bearing = Math.toDegrees(Math.atan2(to.x() - from.x(), to.y() - from.y()));
            String action = i == 0
                    ? "Start at " + from.name() + " and head " + compass(bearing)
                    : "At " + from.name() + ", " + turn(bearing - previousBearing);
            steps.add(new DirectionStep(i + 1, String.format(Locale.ROOT,
                    "%s towards %s (%.0f m).", action, to.name(), length),
                    from.id(), to.id(), Rounding.oneDecimal(length)));
            previousBearing = bearing;
        }
        Node last = graph.node(path.get(path.size() - 1));
        steps.add(new DirectionStep(steps.size() + 1, "Arrive at " + last.name() + ".",
                last.id(), last.id(), 0));
        return List.copyOf(steps);
    }

    static String compass(double bearing) {
        return COMPASS[(int) Math.floorMod(Math.round(bearing / 45.0), 8L)];
    }

    /** A positive change in compass bearing is clockwise, which is a right turn. */
    static String turn(double change) {
        double angle = ((change + 180) % 360 + 360) % 360 - 180;
        double size = Math.abs(angle);
        String side = angle > 0 ? "right" : "left";
        if (size < 25) {
            return "continue straight";
        }
        if (size < 60) {
            return "bear " + side;
        }
        if (size < 135) {
            return "turn " + side;
        }
        return "turn sharply " + side;
    }
}
