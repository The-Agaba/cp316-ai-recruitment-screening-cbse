package com.udom.cp316.recruitment.exception;

import org.springframework.http.HttpStatus;

/**
 * Base exception published through CBSE component interfaces.
 * Carries the originating component name and stable error code so orchestrators
 * and REST boundaries can attribute faults cleanly.
 */
public abstract class ComponentException extends RuntimeException {

    private final String componentName;
    private final String errorCode;
    private final HttpStatus httpStatus;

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
}
