package com.udom.cp316.recruitment.screening.component.adapter;

import com.udom.cp316.recruitment.screening.component.api.PdfTextExtractorComponent;
import com.udom.cp316.recruitment.screening.component.model.PdfExtractionResult;
import com.udom.cp316.recruitment.screening.component.exception.InvalidResumeFormatException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.cos.COSName;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDResources;
import org.apache.pdfbox.pdmodel.graphics.PDXObject;
import org.apache.pdfbox.pdmodel.graphics.form.PDFormXObject;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * CBSE Adapter (Glue Code) wrapping Apache PDFBox 3.x behind PdfTextExtractorComponent.
 * Inspects each PDF page independently so both image-only scanned pages and inline
 * certificate scans embedded inside typed CVs are queued for Tesseract OCR.
 */
@Component
public class PdfBoxExtractorAdapter implements PdfTextExtractorComponent {

    private static final int MAX_EXTRACT_PAGES = 25;
    private static final int MAX_OCR_IMAGES = 15;
    private static final int MIN_DIGITAL_TEXT_THRESHOLD = 30;
    private static final int MIN_INLINE_IMAGE_WIDTH = 150;
    private static final int MIN_INLINE_IMAGE_HEIGHT = 60;
    private static final int INLINE_OCR_MARGIN_PX = 24;
    private static final float OCR_RENDER_DPI = 220f;

    @Override
    public PdfExtractionResult extractText(byte[] pdfBytes, String filename) {
        validatePdfBytes(pdfBytes, filename);
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            int pages = document.getNumberOfPages();
            if (pages <= 0) {
                throw new InvalidResumeFormatException("Uploaded PDF contains zero pages: " + safeName(filename));
            }
            int limit = Math.min(pages, MAX_EXTRACT_PAGES);
            PDFTextStripper stripper = new PDFTextStripper();
            StringBuilder combinedDigital = new StringBuilder();
            List<Integer> ocrPages = new ArrayList<>();
            List<Integer> hybridImagePages = new ArrayList<>();

            for (int pageNum = 1; pageNum <= limit; pageNum++) {
                stripper.setStartPage(pageNum);
                stripper.setEndPage(pageNum);
                String pageText = stripper.getText(document);
                String cleanedPage = pageText == null ? "" : pageText.trim();

                if (!cleanedPage.isEmpty()) {
                    if (combinedDigital.length() > 0) {
                        combinedDigital.append(System.lineSeparator());
                    }
                    combinedDigital.append(cleanedPage);
                }

                PDPage page = document.getPage(pageNum - 1);
                boolean hasLargeImages = hasSubstantiveImages(page.getResources(), 0, new HashSet<>());
                if (cleanedPage.length() < MIN_DIGITAL_TEXT_THRESHOLD) {
                    ocrPages.add(pageNum);
                } else if (hasLargeImages) {
                    hybridImagePages.add(pageNum);
                }
            }

            String cleaned = combinedDigital.toString().trim();
            boolean requiresOcr = cleaned.length() < MIN_DIGITAL_TEXT_THRESHOLD
                    || !ocrPages.isEmpty()
                    || !hybridImagePages.isEmpty();
            return new PdfExtractionResult(
                    cleaned,
                    pages,
                    requiresOcr,
                    safeName(filename),
                    List.copyOf(ocrPages),
                    List.copyOf(hybridImagePages)
            );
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
            int pagesToRender = Math.min(document.getNumberOfPages(), MAX_OCR_IMAGES);
            for (int page = 0; page < pagesToRender; page++) {
                images.add(renderer.renderImageWithDPI(page, OCR_RENDER_DPI, ImageType.RGB));
            }
            return images;
        } catch (IOException ex) {
            throw new InvalidResumeFormatException(
                    "Failed to render PDF pages for OCR: " + ex.getMessage(), ex);
        }
    }

    @Override
    public List<BufferedImage> extractImagesForOcr(byte[] pdfBytes, PdfExtractionResult extraction) {
        if (extraction == null
                || ((extraction.ocrPageNumbers() == null || extraction.ocrPageNumbers().isEmpty())
                && (extraction.hybridImagePageNumbers() == null || extraction.hybridImagePageNumbers().isEmpty()))) {
            return renderPagesAsImages(pdfBytes);
        }
        validatePdfBytes(pdfBytes, extraction.sourceFilename());
        List<BufferedImage> images = new ArrayList<>();
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFRenderer renderer = new PDFRenderer(document);
            int totalPages = document.getNumberOfPages();

            if (extraction.ocrPageNumbers() != null) {
                for (int pageNum : extraction.ocrPageNumbers()) {
                    if (images.size() >= MAX_OCR_IMAGES || pageNum < 1 || pageNum > totalPages) {
                        continue;
                    }
                    images.add(renderer.renderImageWithDPI(pageNum - 1, OCR_RENDER_DPI, ImageType.RGB));
                }
            }

            if (extraction.hybridImagePageNumbers() != null) {
                for (int pageNum : extraction.hybridImagePageNumbers()) {
                    if (images.size() >= MAX_OCR_IMAGES || pageNum < 1 || pageNum > totalPages) {
                        continue;
                    }
                    PDPage page = document.getPage(pageNum - 1);
                    List<BufferedImage> inlineImages = new ArrayList<>();
                    collectSubstantiveImages(page.getResources(), 0, new HashSet<>(), inlineImages);
                    for (BufferedImage inline : inlineImages) {
                        if (images.size() >= MAX_OCR_IMAGES) {
                            break;
                        }
                        images.add(padOnWhiteRgb(inline));
                    }
                }
            }
            return images;
        } catch (IOException ex) {
            throw new InvalidResumeFormatException(
                    "Failed to extract PDF images for OCR: " + ex.getMessage(), ex);
        }
    }

    private boolean hasSubstantiveImages(PDResources resources, int depth, Set<Object> visited) throws IOException {
        if (resources == null || depth > 3 || !visited.add(resources.getCOSObject())) {
            return false;
        }
        for (COSName name : resources.getXObjectNames()) {
            PDXObject xObject = resources.getXObject(name);
            if (xObject instanceof PDImageXObject img) {
                if (img.getWidth() >= MIN_INLINE_IMAGE_WIDTH && img.getHeight() >= MIN_INLINE_IMAGE_HEIGHT) {
                    return true;
                }
            } else if (xObject instanceof PDFormXObject form) {
                if (hasSubstantiveImages(form.getResources(), depth + 1, visited)) {
                    return true;
                }
            }
        }
        return false;
    }

    private void collectSubstantiveImages(
            PDResources resources,
            int depth,
            Set<Object> visited,
            List<BufferedImage> target
    ) throws IOException {
        if (resources == null || depth > 3 || !visited.add(resources.getCOSObject()) || target.size() >= MAX_OCR_IMAGES) {
            return;
        }
        for (COSName name : resources.getXObjectNames()) {
            if (target.size() >= MAX_OCR_IMAGES) {
                break;
            }
            PDXObject xObject = resources.getXObject(name);
            if (xObject instanceof PDImageXObject img) {
                if (img.getWidth() >= MIN_INLINE_IMAGE_WIDTH && img.getHeight() >= MIN_INLINE_IMAGE_HEIGHT) {
                    BufferedImage raw = img.getImage();
                    if (raw != null) {
                        target.add(raw);
                    }
                }
            } else if (xObject instanceof PDFormXObject form) {
                collectSubstantiveImages(form.getResources(), depth + 1, visited, target);
            }
        }
    }

    private BufferedImage padOnWhiteRgb(BufferedImage source) {
        int w = source.getWidth() + (INLINE_OCR_MARGIN_PX * 2);
        int h = source.getHeight() + (INLINE_OCR_MARGIN_PX * 2);
        BufferedImage canvas = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = canvas.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);
        g.drawImage(source, INLINE_OCR_MARGIN_PX, INLINE_OCR_MARGIN_PX, null);
        g.dispose();
        return canvas;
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
