package com.udom.cp316.recruitment.exception;

import org.springframework.http.HttpStatus;

public class AuthenticationFailureException extends ComponentException {
    public AuthenticationFailureException(String message) {
        super("Spring Security", "AUTHENTICATION_FAILURE", HttpStatus.UNAUTHORIZED, message);
    }

    public AuthenticationFailureException(String message, Throwable cause) {
        super("Spring Security", "AUTHENTICATION_FAILURE", HttpStatus.UNAUTHORIZED, message, cause);
    }
}
