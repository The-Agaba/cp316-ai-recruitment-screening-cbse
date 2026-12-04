package com.udom.cp316.recruitment.screening.component.api;

import java.awt.image.BufferedImage;
import java.util.List;

/**
 * CBSE Provides Interface for Optical Character Recognition on scanned resume pages.
 */
public interface OcrEngineComponent {

    String extractTextFromImages(List<BufferedImage> images, String filename);
}
