package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.OcrEngineComponent;
import com.udom.cp316.recruitment.exception.OcrProcessingException;
import com.udom.cp316.recruitment.service.FaultSimulationState;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

/**
 * CBSE Adapter (Glue Code) wrapping Tesseract OCR via Tess4J 5.x behind OcrEngineComponent.
 */
@Component
public class TesseractOcrAdapter implements OcrEngineComponent {

    private final FaultSimulationState faultSimulationState;
    private final String configuredTessdataPath;
    private final String language;

    public TesseractOcrAdapter(
            FaultSimulationState faultSimulationState,
            @Value("${ocr.tessdata.path:tessdata}") String configuredTessdataPath,
            @Value("${ocr.language:eng}") String language
    ) {
        this.faultSimulationState = faultSimulationState;
        this.configuredTessdataPath = configuredTessdataPath;
        this.language = language;
    }

    @Override
    public String extractTextFromImages(List<BufferedImage> images, String filename) {
        if (faultSimulationState.isSimulateOcrFailure()) {
            throw new OcrProcessingException(
                    "Simulated Tesseract OCR engine failure while processing scanned resume '" + filename + "'.");
        }
        if (images == null || images.isEmpty()) {
            throw new OcrProcessingException(
                    "No rendered page images provided to Tesseract OCR for '" + filename + "'.");
        }

        Path tessdataDir = resolveTessdataDirectory();
        Tesseract tesseract = new Tesseract();
        tesseract.setDatapath(tessdataDir.toAbsolutePath().toString());
        tesseract.setLanguage(language);
        tesseract.setPageSegMode(3);

        StringBuilder combinedText = new StringBuilder();
        try {
            for (BufferedImage pageImage : images) {
                String pageText = tesseract.doOCR(pageImage);
                if (pageText != null && !pageText.isBlank()) {
                    combinedText.append(pageText).append(System.lineSeparator());
                }
            }
            return combinedText.toString().trim();
        } catch (TesseractException | UnsatisfiedLinkError | RuntimeException ex) {
            throw new OcrProcessingException(
                    "Tesseract OCR failed on '" + filename + "': " + ex.getMessage(), ex);
        }
    }

    private Path resolveTessdataDirectory() {
        List<Path> candidates = List.of(
                Paths.get(configuredTessdataPath),
                Paths.get("backend", configuredTessdataPath),
                Paths.get("..", "backend", configuredTessdataPath)
        );
        for (Path candidate : candidates) {
            Path trainedFile = candidate.resolve(language + ".traineddata");
            if (Files.isDirectory(candidate) && Files.exists(trainedFile)) {
                return candidate;
            }
        }
        throw new OcrProcessingException(
                "Tesseract language data '" + language + ".traineddata' not found in tessdata directory.");
    }
}
