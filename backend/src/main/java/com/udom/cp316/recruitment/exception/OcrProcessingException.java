package com.udom.cp316.recruitment.exception;

import org.springframework.http.HttpStatus;

public class OcrProcessingException extends ComponentException {
    public OcrProcessingException(String message) {
        super("Tesseract OCR (Tess4J)", "OCR_PROCESSING_FAILURE", HttpStatus.BAD_GATEWAY, message);
    }

    public OcrProcessingException(String message, Throwable cause) {
        super("Tesseract OCR (Tess4J)", "OCR_PROCESSING_FAILURE", HttpStatus.BAD_GATEWAY, message, cause);
    }
}
