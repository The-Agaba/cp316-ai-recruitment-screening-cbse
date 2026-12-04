package com.udom.cp316.recruitment.screening;

import com.udom.cp316.recruitment.screening.component.adapter.OpenNlpSkillExtractorAdapter;
import com.udom.cp316.recruitment.screening.component.custom.CandidateRankingEngine;
import com.udom.cp316.recruitment.screening.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.screening.component.model.JobCriteria;
import com.udom.cp316.recruitment.screening.component.model.RankingResult;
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

    @Test
    @DisplayName("TC-22: Job-aware OpenNLP skill extractor dynamically matches non-tech profession skills and certifications")
    void dynamicExtractionSupportsNonProgrammingProfessions() {
        OpenNlpSkillExtractorAdapter nlp = new OpenNlpSkillExtractorAdapter();
        JobCriteria nursingCriteria = new JobCriteria(
                99L,
                "Clinical Nursing & Ward Lead",
                List.of("Clinical Triage", "Patient Care", "Infection Control", "EHR Documentation"),
                List.of("Emergency Care", "Communication"),
                3.0,
                "Bachelor's Degree",
                2,
                List.of("Registered Nurse", "BLS")
        );

        String nurseResume = """
                GRACE MUSHI - CLINICAL NURSING OFFICER
                5 years of experience in hospital ward management and acute patient care.
                EXPERIENCE
                - Treated acute patients, supervised Clinical Triage workflows, and administered Emergency Care protocols.
                - Coordinated strict Infection Control audits and documented daily EHR Documentation records.
                - Trained junior nurses on clear Communication and compassionate Patient Care.
                EDUCATION & CERTIFICATIONS
                Bachelor of Science in Nursing
                Licenses: Registered Nurse, BLS Certified
                """;

        ExtractedCandidateSignals signals = nlp.extractSignals(nurseResume, nursingCriteria);
        assertThat(signals.skills()).contains("Clinical Triage", "Patient Care", "Infection Control", "EHR Documentation");
        assertThat(signals.certifications()).contains("Registered Nurse", "BLS");
        assertThat(signals.evidenceBackedSkills()).contains("Clinical Triage", "Infection Control", "EHR Documentation");
        assertThat(signals.keywordStuffingRisk()).isEqualTo("LOW");

        RankingResult result = engine.rankCandidate(nursingCriteria, signals);
        assertThat(result.skillsScore()).isEqualTo(50.0);
        assertThat(result.totalScore()).isGreaterThan(90.0);
        assertThat(result.recommendation()).isEqualTo("SHORTLIST");
    }

    @Test
    @DisplayName("TC-23: OpenNLP extracts structured Certificate Info summaries and ranking awards small bonus for unlisted certificates")
    void generalCertificateSummaryExtractedAndAwardedMinorWeight() {
        OpenNlpSkillExtractorAdapter nlp = new OpenNlpSkillExtractorAdapter();
        JobCriteria javaCriteria = new JobCriteria(
                1L,
                "Senior Java & Spring Boot Engineer",
                List.of("Java", "Spring Boot", "PostgreSQL"),
                List.of("Docker"),
                3.0,
                "Bachelor's Degree",
                2,
                List.of("AWS Certified", "Oracle Certified")
        );

        String resumeWithOtherCert = """
                COLLIN AGABA - SOFTWARE ENGINEER
                4 years of experience building Java and Spring Boot services backed by PostgreSQL and Docker.
                EXPERIENCE
                - Built scalable Java, Spring Boot, PostgreSQL, and Docker APIs.
                EDUCATION
                Bachelor of Science in Software Engineering
                CERTIFICATIONS & AWARDS
                Leadership Certificate: Best in leadership
                """;

        ExtractedCandidateSignals otherCertSignals = nlp.extractSignals(resumeWithOtherCert, javaCriteria);
        assertThat(otherCertSignals.certifications()).contains("Leadership Certificate: Best in leadership");
        assertThat(otherCertSignals.summaryExcerpt())
                .contains("Certificate Info: Leadership Certificate: Best in leadership")
                .contains("Headline:")
                .contains("Key Skills:")
                .contains("Highlights:");

        RankingResult otherOnlyRank = engine.rankCandidate(javaCriteria, otherCertSignals);
        assertThat(otherOnlyRank.certificationsScore()).isBetween(1.0, 3.5);

        ExtractedCandidateSignals partialPlusOtherSignals = new ExtractedCandidateSignals(
                otherCertSignals.skills(),
                otherCertSignals.highestEducation(),
                otherCertSignals.educationTier(),
                List.of("AWS Certified Solutions Architect", "Leadership Certificate: Best in leadership"),
                otherCertSignals.yearsOfExperience(),
                otherCertSignals.summaryExcerpt()
        );
        RankingResult partialPlusOtherRank = engine.rankCandidate(javaCriteria, partialPlusOtherSignals);
        assertThat(partialPlusOtherRank.certificationsScore()).isEqualTo(8.5);
    }
}
