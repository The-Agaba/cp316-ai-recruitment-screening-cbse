package com.udom.cp316.recruitment.component.model;

/**
 * Trace record capturing each CBSE component invocation, interface, and composition pattern.
 */
public record ComponentTraceEntry(
        int stepOrder,
        String componentName,
        String componentType,
        String interfaceInvoked,
        String compositionType,
        long durationMs,
        String status,
        String detail
) {
}
