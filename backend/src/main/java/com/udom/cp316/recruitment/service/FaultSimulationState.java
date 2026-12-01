package com.udom.cp316.recruitment.service;

import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Thread-safe runtime toggle for demonstrating CBSE component failure handling
 * and exception propagation (Task 5.iii).
 */
@Component
public class FaultSimulationState {

    private final AtomicBoolean simulateOcrFailure = new AtomicBoolean(false);
    private final AtomicBoolean simulateEmailFailure = new AtomicBoolean(false);

    public boolean isSimulateOcrFailure() {
        return simulateOcrFailure.get();
    }

    public void setSimulateOcrFailure(boolean enabled) {
        simulateOcrFailure.set(enabled);
    }

    public boolean isSimulateEmailFailure() {
        return simulateEmailFailure.get();
    }

    public void setSimulateEmailFailure(boolean enabled) {
        simulateEmailFailure.set(enabled);
    }

    public void resetAll() {
        simulateOcrFailure.set(false);
        simulateEmailFailure.set(false);
    }
}
