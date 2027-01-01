package com.campusnavigator.algorithm;

public class UnknownLocationException extends RuntimeException {

    public UnknownLocationException(String role, String id) {
        super("Unknown " + role + " location: '" + id + "'.");
    }
}
