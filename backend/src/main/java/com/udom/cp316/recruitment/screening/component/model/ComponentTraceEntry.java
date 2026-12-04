package com.udom.cp316.recruitment.screening.component.model;

/**
 * Trace record capturing each CBSE component invocation, interface, input/output summary, and composition pattern.
 */
public record ComponentTraceEntry(
        int stepOrder,
        String componentName,
        String componentType,
        String interfaceInvoked,
        String compositionType,
        String inputSummary,
        String outputSummary,
        long durationMs,
        String status,
        String detail
) {
}
