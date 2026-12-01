package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.PdfTextExtractorComponent;
import com.udom.cp316.recruitment.component.model.PdfExtractionResult;
import com.udom.cp316.recruitment.exception.InvalidResumeFormatException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * CBSE Adapter (Glue Code) wrapping Apache PDFBox 3.x behind PdfTextExtractorComponent.
 */
@Component
public class PdfBoxExtractorAdapter implements PdfTextExtractorComponent {

    private static final int MIN_DIGITAL_TEXT_THRESHOLD = 30;
    private static final float OCR_RENDER_DPI = 220f;

    @Override
    public PdfExtractionResult extractText(byte[] pdfBytes, String filename) {
        validatePdfBytes(pdfBytes, filename);
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            int pages = document.getNumberOfPages();
            if (pages <= 0) {
                throw new InvalidResumeFormatException("Uploaded PDF contains zero pages: " + safeName(filename));
            }
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setStartPage(1);
            stripper.setEndPage(Math.min(pages, 25));
            String rawText = stripper.getText(document);
            String cleaned = rawText == null ? "" : rawText.trim();
            boolean requiresOcr = cleaned.length() < MIN_DIGITAL_TEXT_THRESHOLD;
            return new PdfExtractionResult(cleaned, pages, requiresOcr, safeName(filename));
        } catch (InvalidResumeFormatException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new InvalidResumeFormatException(
                    "Unable to parse PDF resume '" + safeName(filename) + "': " + ex.getMessage(), ex);
        }
    }

    @Override
    public List<BufferedImage> renderPagesAsImages(byte[] pdfBytes) {
        validatePdfBytes(pdfBytes, "resume.pdf");
        List<BufferedImage> images = new ArrayList<>();
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFRenderer renderer = new PDFRenderer(document);
            int pagesToRender = Math.min(document.getNumberOfPages(), 5);
            for (int page = 0; page < pagesToRender; page++) {
                images.add(renderer.renderImageWithDPI(page, OCR_RENDER_DPI, ImageType.RGB));
            }
            return images;
        } catch (IOException ex) {
            throw new InvalidResumeFormatException(
                    "Failed to render PDF pages for OCR: " + ex.getMessage(), ex);
        }
    }

    private void validatePdfBytes(byte[] pdfBytes, String filename) {
        if (pdfBytes == null || pdfBytes.length < 5) {
            throw new InvalidResumeFormatException(
                    "Invalid or empty resume file '" + safeName(filename) + "'. Expected a valid PDF document.");
        }
        String header = new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII);
        if (!header.startsWith("%PDF-")) {
            throw new InvalidResumeFormatException(
                    "Unsupported file format for '" + safeName(filename) + "'. Only valid PDF files are accepted.");
        }
    }

    private String safeName(String filename) {
        return (filename == null || filename.isBlank()) ? "unnamed.pdf" : filename;
    }
}
