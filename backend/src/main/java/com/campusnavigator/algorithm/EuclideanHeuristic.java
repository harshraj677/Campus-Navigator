package com.campusnavigator.algorithm;

import com.campusnavigator.model.Node;
import org.springframework.stereotype.Component;

/** Straight-line distance: h(n) = sqrt((x2 - x1)^2 + (y2 - y1)^2). */
@Component
public class EuclideanHeuristic implements Heuristic {

    @Override
    public double estimate(Node from, Node goal) {
        return from.straightLineDistanceTo(goal);
    }
}
