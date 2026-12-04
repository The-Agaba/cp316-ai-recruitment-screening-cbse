package com.udom.cp316.recruitment.screening.component.exception;

import com.udom.cp316.recruitment.shared.exception.ComponentException;
import org.springframework.http.HttpStatus;

public class MissingResumeDataException extends ComponentException {
    public MissingResumeDataException(String message) {
        super("Apache OpenNLP", "MISSING_RESUME_DATA", HttpStatus.UNPROCESSABLE_ENTITY, message);
    }
}
