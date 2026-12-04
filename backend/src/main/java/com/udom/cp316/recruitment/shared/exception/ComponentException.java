package com.udom.cp316.recruitment.shared.exception;

import com.udom.cp316.recruitment.screening.component.model.ComponentTraceEntry;
import org.springframework.http.HttpStatus;

import java.util.List;

/**
 * Base exception published through CBSE component interfaces.
 * Carries the originating component name, stable error code, and optional partial component trace
 * so orchestrators and REST boundaries can attribute faults cleanly.
 */
public abstract class ComponentException extends RuntimeException {

    private final String componentName;
    private final String errorCode;
    private final HttpStatus httpStatus;
    private List<ComponentTraceEntry> componentTrace = List.of();

    protected ComponentException(String componentName, String errorCode, HttpStatus httpStatus, String message) {
        super(message);
        this.componentName = componentName;
        this.errorCode = errorCode;
        this.httpStatus = httpStatus;
    }

    protected ComponentException(String componentName, String errorCode, HttpStatus httpStatus, String message, Throwable cause) {
        super(message, cause);
        this.componentName = componentName;
        this.errorCode = errorCode;
        this.httpStatus = httpStatus;
    }

    public String getComponentName() {
        return componentName;
    }

    public String getErrorCode() {
        return errorCode;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }

    public List<ComponentTraceEntry> getComponentTrace() {
        return componentTrace;
    }

    public void setComponentTrace(List<ComponentTraceEntry> componentTrace) {
        this.componentTrace = componentTrace == null ? List.of() : List.copyOf(componentTrace);
    }
}
