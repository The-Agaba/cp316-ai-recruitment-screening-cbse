package com.udom.cp316.recruitment.component.model;

import java.util.List;

/**
 * Structured candidate attributes produced by the NLP Skill Extraction component (Apache OpenNLP).
 */
public record ExtractedCandidateSignals(
        List<String> skills,
        String highestEducation,
        int educationTier,
        List<String> certifications,
        double yearsOfExperience,
        String summaryExcerpt
) {
}
