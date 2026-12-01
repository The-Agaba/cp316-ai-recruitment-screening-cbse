package com.udom.cp316.recruitment.component.api;

import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;

/**
 * CBSE Provides Interface for NLP-based extraction of skills, education, certifications, and experience.
 */
public interface SkillExtractionComponent {

    ExtractedCandidateSignals extractSignals(String rawText);
}
