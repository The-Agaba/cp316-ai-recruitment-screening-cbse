package com.udom.cp316.recruitment.dto;

import com.udom.cp316.recruitment.component.model.ComponentTraceEntry;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import jakarta.validation.constraints.NotBlank;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

public final class ApplicationDtos {

    private ApplicationDtos() {
    }

    public record StatusUpdateRequest(
            @NotBlank(message = "Status is required (SCREENED, SHORTLISTED, REJECTED)")
            String status
    ) {
    }

    public record StatusUpdateResponse(
            ApplicationResponse application,
            List<ComponentTraceEntry> componentTrace
    ) {
    }

    public record ApplicationResponse(
            Long id,
            Long jobId,
            String jobTitle,
            String candidateName,
            String candidateEmail,
            String resumeFilename,
            String extractionMethod,
            int pageCount,
            List<String> extractedSkills,
            List<String> matchedSkills,
            List<String> missingSkills,
            List<String> evidenceBackedSkills,
            List<String> claimedOnlySkills,
            String keywordStuffingRisk,
            String verificationNote,
            List<String> evidenceLinks,
            String highestEducation,
            List<String> certifications,
            double yearsOfExperience,
            double totalScore,
            double skillsScore,
            double experienceScore,
            double educationScore,
            double certificationsScore,
            String recommendation,
            String rankingExplanation,
            String status,
            String notificationStatus,
            String notificationDetail,
            String resumeExcerpt,
            String fullResumeText,
            String submissionSource,
            Double quizScore,
            Integer quizCorrectCount,
            Integer quizTotalQuestions,
            Integer quizDurationSeconds,
            Boolean quizTimedOut,
            String quizSubmissionReason,
            String submittedAt
    ) {
        public static ApplicationResponse from(CandidateApplication app) {
            return new ApplicationResponse(
                    app.getId(),
                    app.getJob().getId(),
                    app.getJob().getTitle(),
                    app.getCandidateName(),
                    app.getCandidateEmail(),
                    app.getResumeFilename(),
                    app.getExtractionMethod(),
                    app.getPageCount(),
                    splitCsv(app.getExtractedSkills()),
                    splitCsv(app.getMatchedSkills()),
                    splitCsv(app.getMissingSkills()),
                    splitCsv(app.getEvidenceBackedSkills()),
                    splitCsv(app.getClaimedOnlySkills()),
                    app.getKeywordStuffingRisk() == null ? "LOW" : app.getKeywordStuffingRisk(),
                    app.getVerificationNote() == null ? "" : app.getVerificationNote(),
                    splitCsv(app.getEvidenceLinks()),
                    app.getHighestEducation(),
                    splitCsv(app.getCertifications()),
                    app.getYearsOfExperience(),
                    app.getTotalScore(),
                    app.getSkillsScore(),
                    app.getExperienceScore(),
                    app.getEducationScore(),
                    app.getCertificationsScore(),
                    app.getRecommendation(),
                    app.getRankingExplanation(),
                    app.getStatus().name(),
                    app.getNotificationStatus(),
                    app.getNotificationDetail(),
                    app.getResumeExcerpt(),
                    app.getFullResumeText(),
                    app.getSubmissionSource(),
                    app.getQuizScore(),
                    app.getQuizCorrectCount(),
                    app.getQuizTotalQuestions(),
                    app.getQuizDurationSeconds(),
                    app.getQuizTimedOut(),
                    app.getQuizSubmissionReason(),
                    app.getSubmittedAt().toString()
            );
        }

        private static List<String> splitCsv(String csv) {
            if (csv == null || csv.isBlank()) {
                return List.of();
            }
            return Arrays.stream(csv.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
        }
    }

    public record ScreeningResultResponse(
            ApplicationResponse application,
            List<ComponentTraceEntry> componentTrace
    ) {
    }

    public record CandidateDirectoryEntry(
            String fullName,
            String email
    ) {
    }

    public record ResumeDocumentOption(
            Long applicationId,
            String resumeFilename,
            int pageCount,
            double totalScore,
            String status,
            String submissionSource,
            String submittedAt
    ) {
        public static ResumeDocumentOption from(CandidateApplication app) {
            return new ResumeDocumentOption(
                    app.getId(),
                    app.getResumeFilename(),
                    app.getPageCount(),
                    app.getTotalScore(),
                    app.getStatus().name(),
                    app.getSubmissionSource(),
                    app.getSubmittedAt().toString()
            );
        }
    }

    public record JobCandidateReviewOption(
            String candidateName,
            String candidateEmail,
            List<ResumeDocumentOption> documents
    ) {
    }

    public record QuizQuestionDto(
            String id,
            String skill,
            String category,
            String difficulty,
            String prompt,
            List<String> options
    ) {
    }

    public record QuizPaperResponse(
            Long applicationId,
            String jobTitle,
            boolean completed,
            Double quizScore,
            Integer correctCount,
            Integer totalQuestions,
            int timeLimitSeconds,
            int remainingSeconds,
            Integer quizDurationSeconds,
            Boolean timedOut,
            String submissionReason,
            int pinnedCount,
            List<QuizQuestionDto> questions
    ) {
    }

    public record QuizSubmissionRequest(
            Map<String, Integer> answers,
            String submissionReason
    ) {
    }

    public record QuizQuestionFeedback(
            String id,
            String skill,
            boolean correct,
            String explanation
    ) {
    }

    public record QuizResultResponse(
            double quizScore,
            int correctCount,
            int totalQuestions,
            int durationSeconds,
            boolean timedOut,
            String submissionReason,
            List<QuizQuestionFeedback> feedback,
            ApplicationResponse application
    ) {
    }

    public record GithubVerificationResponse(
            boolean available,
            String username,
            String profileUrl,
            int publicRepos,
            List<String> detectedLanguages,
            List<String> verifiedClaimedSkills,
            String note
    ) {
    }
}
