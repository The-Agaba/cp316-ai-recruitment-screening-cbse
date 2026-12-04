package com.udom.cp316.recruitment.screening.component.model;

import java.util.List;

/**
 * Multi-factor score breakdown and recommendation returned by the Candidate Ranking Engine.
 */
public record RankingResult(
        double totalScore,
        double skillsScore,
        double experienceScore,
        double educationScore,
        double certificationsScore,
        String recommendation,
        List<String> matchedSkills,
        List<String> missingSkills,
        String explanation,
        List<String> evidenceBackedSkills,
        List<String> claimedOnlySkills,
        String keywordStuffingRisk,
        String verificationNote
) {
    public RankingResult(
            double totalScore,
            double skillsScore,
            double experienceScore,
            double educationScore,
            double certificationsScore,
            String recommendation,
            List<String> matchedSkills,
            List<String> missingSkills,
            String explanation
    ) {
        this(
                totalScore,
                skillsScore,
                experienceScore,
                educationScore,
                certificationsScore,
                recommendation,
                matchedSkills,
                missingSkills,
                explanation,
                matchedSkills == null ? List.of() : matchedSkills,
                List.of(),
                "LOW",
                ""
        );
    }
}
