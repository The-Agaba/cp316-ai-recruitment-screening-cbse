package com.udom.cp316.recruitment.screening.component.model;

import java.util.List;

/**
 * Output produced by the PDF Text Extractor component (Apache PDFBox).
 */
public record PdfExtractionResult(
        String extractedText,
        int pageCount,
        boolean requiresOcrFallback,
        String sourceFilename,
        List<Integer> ocrPageNumbers,
        List<Integer> hybridImagePageNumbers
) {
    public PdfExtractionResult(
            String extractedText,
            int pageCount,
            boolean requiresOcrFallback,
            String sourceFilename
    ) {
        this(extractedText, pageCount, requiresOcrFallback, sourceFilename, List.of(), List.of());
    }

    public boolean hasSubstantiveDigitalText() {
        return extractedText != null && extractedText.trim().length() >= 30;
    }

    public boolean hasTargetedOcrWork() {
        return requiresOcrFallback
                || (ocrPageNumbers != null && !ocrPageNumbers.isEmpty())
                || (hybridImagePageNumbers != null && !hybridImagePageNumbers.isEmpty());
    }
}
