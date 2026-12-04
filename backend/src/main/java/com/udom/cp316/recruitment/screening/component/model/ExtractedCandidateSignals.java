package com.udom.cp316.recruitment.screening.component.model;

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
        String summaryExcerpt,
        List<String> evidenceBackedSkills,
        List<String> claimedOnlySkills,
        List<String> evidenceLinks,
        String keywordStuffingRisk,
        String verificationNote
) {
    public ExtractedCandidateSignals(
            List<String> skills,
            String highestEducation,
            int educationTier,
            List<String> certifications,
            double yearsOfExperience,
            String summaryExcerpt
    ) {
        this(
                skills,
                highestEducation,
                educationTier,
                certifications,
                yearsOfExperience,
                summaryExcerpt,
                skills == null ? List.of() : skills,
                List.of(),
                List.of(),
                "LOW",
                ""
        );
    }
}
