package com.udom.cp316.recruitment.screening.component.api;

import com.udom.cp316.recruitment.screening.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.screening.component.model.JobCriteria;

/**
 * CBSE Provides Interface for NLP-based extraction of skills, education, certifications, and experience.
 */
public interface SkillExtractionComponent {

    ExtractedCandidateSignals extractSignals(String rawText);

    /**
     * Context-aware extraction that augments baseline domain dictionaries with the target job's
     * required/preferred skills and certifications so any industry or profession scores accurately.
     */
    default ExtractedCandidateSignals extractSignals(String rawText, JobCriteria criteria) {
        return extractSignals(rawText);
    }
}
