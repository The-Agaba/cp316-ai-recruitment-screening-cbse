package com.udom.cp316.recruitment.exception;

import org.springframework.http.HttpStatus;

public class InvalidResumeFormatException extends ComponentException {
    public InvalidResumeFormatException(String message) {
        super("Apache PDFBox", "INVALID_RESUME_FORMAT", HttpStatus.BAD_REQUEST, message);
    }

    public InvalidResumeFormatException(String message, Throwable cause) {
        super("Apache PDFBox", "INVALID_RESUME_FORMAT", HttpStatus.BAD_REQUEST, message, cause);
    }
}
