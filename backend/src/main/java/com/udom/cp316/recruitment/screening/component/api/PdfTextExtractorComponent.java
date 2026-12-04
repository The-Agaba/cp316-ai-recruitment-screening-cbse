package com.udom.cp316.recruitment.screening.component.api;

import com.udom.cp316.recruitment.screening.component.model.PdfExtractionResult;

import java.awt.image.BufferedImage;
import java.util.List;

/**
 * CBSE Provides Interface for PDF parsing and rasterization.
 */
public interface PdfTextExtractorComponent {

    PdfExtractionResult extractText(byte[] pdfBytes, String filename);

    List<BufferedImage> renderPagesAsImages(byte[] pdfBytes);

    default List<BufferedImage> extractImagesForOcr(byte[] pdfBytes, PdfExtractionResult extraction) {
        return renderPagesAsImages(pdfBytes);
    }
}
