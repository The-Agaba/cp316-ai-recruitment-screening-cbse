package com.udom.cp316.recruitment.auth;

import com.udom.cp316.recruitment.shared.exception.ComponentException;
import org.springframework.http.HttpStatus;

public class AuthenticationFailureException extends ComponentException {
    public AuthenticationFailureException(String message) {
        super("Spring Security", "AUTHENTICATION_FAILURE", HttpStatus.UNAUTHORIZED, message);
    }

    public AuthenticationFailureException(String message, Throwable cause) {
        super("Spring Security", "AUTHENTICATION_FAILURE", HttpStatus.UNAUTHORIZED, message, cause);
    }
}
