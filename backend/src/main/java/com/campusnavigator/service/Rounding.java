package com.campusnavigator.service;

/** Presentation rounding. Searches always run on unrounded values. */
final class Rounding {

    private Rounding() {
    }

    static double oneDecimal(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
