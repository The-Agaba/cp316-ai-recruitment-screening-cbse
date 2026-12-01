package com.udom.cp316.recruitment.component.model;

import java.util.List;

/**
 * Output produced by the PDF Text Extractor component (Apache PDFBox).
 */
public record PdfExtractionResult(
        String extractedText,
        int pageCount,
        boolean requiresOcrFallback,
        String sourceFilename
) {
}
