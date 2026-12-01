package com.udom.cp316.recruitment;

import com.udom.cp316.recruitment.component.custom.CandidateRankingEngine;
import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.component.model.JobCriteria;
import com.udom.cp316.recruitment.component.model.RankingResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class CandidateRankingEngineUnitTest {

    private final CandidateRankingEngine engine = new CandidateRankingEngine();

    @Test
    @DisplayName("TC-18: CandidateRankingEngine weights sum to 100%, results are deterministic, clamped, and match breakdown")
    void rankingWeightsDeterminismAndGuards() {
        double weightSum = CandidateRankingEngine.SKILLS_WEIGHT
                + CandidateRankingEngine.EXPERIENCE_WEIGHT
                + CandidateRankingEngine.EDUCATION_WEIGHT
                + CandidateRankingEngine.CERTIFICATIONS_WEIGHT;
        assertThat(weightSum).isEqualTo(100.0);

        JobCriteria criteria = new JobCriteria(
                1L,
                "Senior Java Engineer",
                List.of("Java", "Spring Boot", "PostgreSQL", "Docker"),
                List.of("AWS", "JUnit"),
                4.0,
                "Bachelor's Degree",
                2,
                List.of("AWS Certified")
        );

        ExtractedCandidateSignals strongSignals = new ExtractedCandidateSignals(
                List.of("Java", "Spring Boot", "PostgreSQL", "Docker", "AWS", "JUnit"),
                "Master's Degree",
                3,
                List.of("AWS Certified Solutions Architect"),
                6.0,
                "Senior engineer summary"
        );

        RankingResult r1 = engine.rankCandidate(criteria, strongSignals);
        RankingResult r2 = engine.rankCandidate(criteria, strongSignals);

        assertThat(r1).isEqualTo(r2);
        assertThat(r1.totalScore()).isBetween(0.0, 100.0);
        assertThat(r1.totalScore()).isCloseTo(
                r1.skillsScore() + r1.experienceScore() + r1.educationScore() + r1.certificationsScore(),
                within(0.02)
        );
        assertThat(r1.recommendation()).isEqualTo("SHORTLIST");
        assertThat(r1.explanation()).contains("human recruiter review");

        // Edge case: NaN / negative years and missing skills/certs cannot produce NaN or negative sub-scores
        ExtractedCandidateSignals edgeSignals = new ExtractedCandidateSignals(
                List.of(),
                "",
                0,
                List.of(),
                Double.NaN,
                ""
        );
        RankingResult edgeResult = engine.rankCandidate(criteria, edgeSignals);
        assertThat(Double.isNaN(edgeResult.totalScore())).isFalse();
        assertThat(edgeResult.totalScore()).isBetween(0.0, 100.0);
        assertThat(edgeResult.skillsScore()).isGreaterThanOrEqualTo(0.0);
        assertThat(edgeResult.experienceScore()).isEqualTo(0.0);
        assertThat(edgeResult.educationScore()).isEqualTo(0.0);
        assertThat(edgeResult.certificationsScore()).isEqualTo(0.0);
        assertThat(edgeResult.recommendation()).isEqualTo("REJECT");
    }
}
