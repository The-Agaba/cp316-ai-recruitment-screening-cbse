package com.udom.cp316.recruitment.notification;

import com.udom.cp316.recruitment.shared.exception.ComponentException;
import org.springframework.http.HttpStatus;

public class EmailDeliveryException extends ComponentException {
    public EmailDeliveryException(String message) {
        super("Spring Mail (SMTP)", "EMAIL_DELIVERY_FAILURE", HttpStatus.SERVICE_UNAVAILABLE, message);
    }

    public EmailDeliveryException(String message, Throwable cause) {
        super("Spring Mail (SMTP)", "EMAIL_DELIVERY_FAILURE", HttpStatus.SERVICE_UNAVAILABLE, message, cause);
    }
}
