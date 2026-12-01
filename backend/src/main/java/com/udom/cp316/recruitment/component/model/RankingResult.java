package com.udom.cp316.recruitment.component.model;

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
        String explanation
) {
}
