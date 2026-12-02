package com.udom.cp316.recruitment;

import com.udom.cp316.recruitment.component.adapter.OpenNlpSkillExtractorAdapter;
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

    @Test
    @DisplayName("TC-20: Contextual skill verification detects keyword-stuffed resumes and awards higher skills score to experience-backed profiles")
    void contextualSkillVerificationDetectsStuffingAndScoresEvidenceHigher() {
        OpenNlpSkillExtractorAdapter nlp = new OpenNlpSkillExtractorAdapter();
        JobCriteria criteria = new JobCriteria(
                1L,
                "Cloud & DevOps Systems Engineer",
                List.of("Docker", "Kubernetes", "AWS", "Terraform", "Linux"),
                List.of("Python", "PostgreSQL"),
                3.0,
                "Bachelor's Degree",
                2,
                List.of()
        );

        String realResume = """
                REAL ENGINEER
                Portfolio: https://github.com/real-engineer
                3 years of experience automating cloud workloads.
                EXPERIENCE
                - Built production Docker and Kubernetes clusters on AWS with Terraform and Linux automation.
                - Wrote Python scripts backed by PostgreSQL.
                EDUCATION
                Bachelor of Science in Computer Engineering
                """;

        String stuffedResume = """
                STUFFED APPLICANT
                3 years experience in IT.
                TECHNICAL SKILLS
                Skills: Docker, Kubernetes, AWS, Terraform, Linux, Python, PostgreSQL
                Core Stack: Docker, Kubernetes, AWS, Terraform, Linux, Docker, Kubernetes, AWS, Docker
                EXPERIENCE
                - Managed office printers and spreadsheet records.
                EDUCATION
                Bachelor of Science in Computer Engineering
                """;

        ExtractedCandidateSignals realSignals = nlp.extractSignals(realResume);
        ExtractedCandidateSignals stuffedSignals = nlp.extractSignals(stuffedResume);

        assertThat(realSignals.keywordStuffingRisk()).isEqualTo("LOW");
        assertThat(realSignals.evidenceLinks()).contains("https://github.com/real-engineer");
        assertThat(stuffedSignals.keywordStuffingRisk()).isEqualTo("HIGH");

        RankingResult realRank = engine.rankCandidate(criteria, realSignals);
        RankingResult stuffedRank = engine.rankCandidate(criteria, stuffedSignals);
        assertThat(realRank.skillsScore()).isGreaterThan(stuffedRank.skillsScore());
        assertThat(stuffedRank.explanation()).contains("HIGH risk");
    }
}
