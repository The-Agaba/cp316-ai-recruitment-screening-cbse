package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.dto.ApplicationDtos.ApplicationResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizPaperResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizQuestionDto;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizQuestionFeedback;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizResultResponse;
import com.udom.cp316.recruitment.dto.QuizBankDtos.CreateQuizQuestionRequest;
import com.udom.cp316.recruitment.dto.QuizBankDtos.JobQuizConfigRequest;
import com.udom.cp316.recruitment.dto.QuizBankDtos.JobQuizConfigResponse;
import com.udom.cp316.recruitment.dto.QuizBankDtos.QuizBankListResponse;
import com.udom.cp316.recruitment.dto.QuizBankDtos.QuizBankQuestionResponse;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.entity.QuizQuestionEntity;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
import com.udom.cp316.recruitment.repository.QuizQuestionRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * PostgreSQL-backed Skill Assessment & Question Bank Engine.
 * Supports recruiter-curated banks, per-job question pinning & timing,
 * randomized paper assignment, server countdown enforcement, and one-attempt locking.
 */
@Service
public class SkillAssessmentService {

    private static final int TIMER_GRACE_SECONDS = 10;

    private final CandidateApplicationRepository applicationRepository;
    private final QuizQuestionRepository questionRepository;
    private final JobPostingRepository jobPostingRepository;

    public SkillAssessmentService(
            CandidateApplicationRepository applicationRepository,
            QuizQuestionRepository questionRepository,
            JobPostingRepository jobPostingRepository
    ) {
        this.applicationRepository = applicationRepository;
        this.questionRepository = questionRepository;
        this.jobPostingRepository = jobPostingRepository;
    }

    // -------------------------------------------------------------------------
    // Recruiter Question Bank CRUD
    // -------------------------------------------------------------------------

    public QuizBankListResponse listBank(String category, String difficulty, String query) {
        List<QuizQuestionEntity> allActive = questionRepository.findByActiveTrueOrderByCategoryAscSkillLabelAscIdAsc();
        List<String> categories = allActive.stream()
                .map(QuizQuestionEntity::getCategory)
                .distinct()
                .sorted()
                .toList();

        String catFilter = category == null ? "" : category.trim();
        String diffFilter = difficulty == null ? "" : difficulty.trim().toUpperCase(Locale.ROOT);
        String qFilter = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);

        List<QuizBankQuestionResponse> filtered = allActive.stream()
                .filter(q -> catFilter.isEmpty() || "ALL".equalsIgnoreCase(catFilter)
                        || q.getCategory().equalsIgnoreCase(catFilter))
                .filter(q -> diffFilter.isEmpty() || "ALL".equalsIgnoreCase(diffFilter)
                        || q.getDifficulty().equalsIgnoreCase(diffFilter))
                .filter(q -> qFilter.isEmpty()
                        || q.getPrompt().toLowerCase(Locale.ROOT).contains(qFilter)
                        || q.getSkillLabel().toLowerCase(Locale.ROOT).contains(qFilter)
                        || q.getTags().toLowerCase(Locale.ROOT).contains(qFilter)
                        || q.getCategory().toLowerCase(Locale.ROOT).contains(qFilter))
                .map(QuizBankQuestionResponse::from)
                .toList();

        return new QuizBankListResponse(allActive.size(), categories, filtered);
    }

    public QuizBankQuestionResponse createQuestion(CreateQuizQuestionRequest req, String creatorEmail) {
        QuizQuestionEntity entity = new QuizQuestionEntity();
        entity.setQuestionCode("custom-" + UUID.randomUUID().toString().substring(0, 8));
        applyQuestionFields(entity, req);
        entity.setSourceType("RECRUITER");
        entity.setCreatedBy((creatorEmail == null || creatorEmail.isBlank()) ? "recruiter@talentscreen.io" : creatorEmail);
        entity.setActive(true);
        return QuizBankQuestionResponse.from(questionRepository.save(entity));
    }

    public QuizBankQuestionResponse updateQuestion(Long questionId, CreateQuizQuestionRequest req) {
        QuizQuestionEntity entity = questionRepository.findById(questionId)
                .filter(QuizQuestionEntity::isActive)
                .orElseThrow(() -> new IllegalArgumentException("Question not found with ID: " + questionId));
        applyQuestionFields(entity, req);
        return QuizBankQuestionResponse.from(questionRepository.save(entity));
    }

    public void deleteQuestion(Long questionId) {
        QuizQuestionEntity entity = questionRepository.findById(questionId)
                .filter(QuizQuestionEntity::isActive)
                .orElseThrow(() -> new IllegalArgumentException("Question not found with ID: " + questionId));
        if ("SYSTEM".equalsIgnoreCase(entity.getSourceType())) {
            throw new IllegalStateException("Built-in system benchmark questions cannot be deleted.");
        }
        entity.setActive(false);
        questionRepository.save(entity);
    }

    // -------------------------------------------------------------------------
    // Per-Job Quiz Configuration
    // -------------------------------------------------------------------------

    public JobQuizConfigResponse getJobQuizConfig(Long jobId) {
        JobPosting job = jobPostingRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job posting not found with ID: " + jobId));
        List<Long> pinnedIds = parseIdCsv(job.getQuizQuestionIds());
        List<QuizQuestionEntity> pinned = resolveOrderedQuestions(pinnedIds);
        return new JobQuizConfigResponse(
                job.getId(),
                job.getTitle(),
                pinned.stream().map(QuizQuestionEntity::getId).toList(),
                job.getQuizQuestionCount(),
                job.getQuizTimeLimitSeconds(),
                pinned.stream().map(QuizBankQuestionResponse::from).toList()
        );
    }

    public JobQuizConfigResponse updateJobQuizConfig(Long jobId, JobQuizConfigRequest req) {
        JobPosting job = jobPostingRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Job posting not found with ID: " + jobId));

        List<Long> requestedIds = req.questionIds() == null ? List.of() : req.questionIds().stream()
                .filter(id -> id != null && id > 0)
                .distinct()
                .toList();

        List<QuizQuestionEntity> validPinned = resolveOrderedQuestions(requestedIds);
        List<Long> validIds = validPinned.stream().map(QuizQuestionEntity::getId).toList();

        job.setQuizQuestionIds(joinIdCsv(validIds));
        job.setQuizQuestionCount(Math.max(3, Math.min(10, req.questionCount())));
        job.setQuizTimeLimitSeconds(Math.max(120, Math.min(1800, req.timeLimitSeconds())));
        jobPostingRepository.save(job);

        return new JobQuizConfigResponse(
                job.getId(),
                job.getTitle(),
                validIds,
                job.getQuizQuestionCount(),
                job.getQuizTimeLimitSeconds(),
                validPinned.stream().map(QuizBankQuestionResponse::from).toList()
        );
    }

    // -------------------------------------------------------------------------
    // Candidate Quiz Generation, Timer Tracking & Server Grading
    // -------------------------------------------------------------------------

    public QuizPaperResponse getQuizForApplication(Long appId, String requesterEmail, boolean isRecruiter) {
        CandidateApplication app = loadAuthorizedApplication(appId, requesterEmail, isRecruiter);
        List<QuizQuestionEntity> selected = ensureAssignedPaper(app);

        int timeLimitSeconds = app.getJob().getQuizTimeLimitSeconds();
        int remainingSeconds;
        if (app.getQuizCompletedAt() != null) {
            remainingSeconds = 0;
        } else if (app.getQuizStartedAt() == null) {
            app.setQuizStartedAt(Instant.now());
            applicationRepository.save(app);
            remainingSeconds = timeLimitSeconds;
        } else {
            long elapsed = Math.max(0L, Duration.between(app.getQuizStartedAt(), Instant.now()).getSeconds());
            remainingSeconds = (int) Math.max(0L, timeLimitSeconds - elapsed);
        }

        List<QuizQuestionDto> dtos = selected.stream()
                .map(q -> new QuizQuestionDto(
                        String.valueOf(q.getId()),
                        q.getSkillLabel(),
                        q.getCategory(),
                        q.getDifficulty(),
                        q.getPrompt(),
                        q.getOptions()
                ))
                .toList();

        int pinnedCount = parseIdCsv(app.getJob().getQuizQuestionIds()).size();
        return new QuizPaperResponse(
                app.getId(),
                app.getJob().getTitle(),
                app.getQuizCompletedAt() != null,
                app.getQuizScore(),
                app.getQuizCorrectCount(),
                app.getQuizTotalQuestions(),
                timeLimitSeconds,
                remainingSeconds,
                app.getQuizDurationSeconds(),
                app.getQuizTimedOut(),
                app.getQuizSubmissionReason(),
                pinnedCount,
                dtos
        );
    }

    public QuizResultResponse submitQuiz(
            Long appId,
            Map<String, Integer> answers,
            String requesterEmail,
            boolean isRecruiter
    ) {
        return submitQuiz(appId, answers, requesterEmail, isRecruiter, null);
    }

    public QuizResultResponse submitQuiz(
            Long appId,
            Map<String, Integer> answers,
            String requesterEmail,
            boolean isRecruiter,
            String submissionReason
    ) {
        CandidateApplication app = loadAuthorizedApplication(appId, requesterEmail, isRecruiter);
        if (app.getQuizCompletedAt() != null) {
            throw new IllegalStateException("Skill verification check has already been completed for this application.");
        }

        List<QuizQuestionEntity> selected = ensureAssignedPaper(app);
        Map<String, Integer> safeAnswers = answers == null ? Map.of() : answers;

        Instant now = Instant.now();
        int timeLimitSeconds = app.getJob().getQuizTimeLimitSeconds();
        int durationSeconds = app.getQuizStartedAt() == null
                ? 0
                : (int) Math.max(0L, Duration.between(app.getQuizStartedAt(), now).getSeconds());
        boolean timedOut = durationSeconds > (timeLimitSeconds + TIMER_GRACE_SECONDS);

        String resolvedReason;
        String normalizedReason = submissionReason == null ? "" : submissionReason.trim().toUpperCase(Locale.ROOT);
        if ("SCREEN_SWITCH".equals(normalizedReason)) {
            resolvedReason = "SCREEN_SWITCH";
        } else if ("PAGE_SWITCH".equals(normalizedReason)) {
            resolvedReason = "PAGE_SWITCH";
        } else if (timedOut || "TIME_LIMIT".equals(normalizedReason)) {
            resolvedReason = "TIME_LIMIT";
        } else {
            resolvedReason = "MANUAL";
        }

        int correctCount = 0;
        List<QuizQuestionFeedback> feedback = new ArrayList<>();
        for (QuizQuestionEntity q : selected) {
            String key = String.valueOf(q.getId());
            Integer chosen = safeAnswers.get(key);
            if (chosen == null && q.getQuestionCode() != null) {
                chosen = safeAnswers.get(q.getQuestionCode());
            }
            boolean isCorrect = chosen != null && chosen == q.getCorrectIndex();
            if (isCorrect) {
                correctCount++;
            }
            feedback.add(new QuizQuestionFeedback(key, q.getSkillLabel(), isCorrect, q.getExplanation()));
        }

        int total = selected.size();
        double score = total == 0 ? 0.0 : Math.round(((double) correctCount / total) * 1000.0) / 10.0;

        app.setQuizScore(score);
        app.setQuizCorrectCount(correctCount);
        app.setQuizTotalQuestions(total);
        app.setQuizCompletedAt(now);
        app.setQuizDurationSeconds(durationSeconds);
        app.setQuizTimedOut(timedOut);
        app.setQuizSubmissionReason(resolvedReason);
        CandidateApplication saved = applicationRepository.save(app);

        return new QuizResultResponse(
                score,
                correctCount,
                total,
                durationSeconds,
                timedOut,
                resolvedReason,
                feedback,
                ApplicationResponse.from(saved)
        );
    }

    // -------------------------------------------------------------------------
    // Internal Helpers
    // -------------------------------------------------------------------------

    private void applyQuestionFields(QuizQuestionEntity entity, CreateQuizQuestionRequest req) {
        entity.setCategory(req.category().trim());
        entity.setSkillLabel(req.skillLabel().trim());
        String normalizedTags = (req.tags() == null || req.tags().isBlank())
                ? req.skillLabel().trim().toLowerCase(Locale.ROOT)
                : req.tags().trim().toLowerCase(Locale.ROOT);
        entity.setTags(normalizedTags);
        String diff = req.difficulty() == null ? "MEDIUM" : req.difficulty().trim().toUpperCase(Locale.ROOT);
        if (!List.of("EASY", "MEDIUM", "HARD").contains(diff)) {
            diff = "MEDIUM";
        }
        entity.setDifficulty(diff);
        entity.setPrompt(req.prompt().trim());
        entity.setOptionA(req.options().get(0).trim());
        entity.setOptionB(req.options().get(1).trim());
        entity.setOptionC(req.options().get(2).trim());
        entity.setOptionD(req.options().get(3).trim());
        entity.setCorrectIndex(req.correctIndex());
        entity.setExplanation(req.explanation().trim());
    }

    private CandidateApplication loadAuthorizedApplication(Long appId, String requesterEmail, boolean isRecruiter) {
        CandidateApplication app = applicationRepository.findById(appId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + appId));
        if (!isRecruiter && !app.getCandidateEmail().equalsIgnoreCase(requesterEmail)) {
            throw new AccessDeniedException("Candidates may only take skill checks for their own applications.");
        }
        return app;
    }

    private List<QuizQuestionEntity> ensureAssignedPaper(CandidateApplication app) {
        List<Long> assignedIds = parseIdCsv(app.getQuizAssignedQuestionIds());
        if (!assignedIds.isEmpty()) {
            List<QuizQuestionEntity> resolved = resolveOrderedQuestions(assignedIds);
            if (!resolved.isEmpty()) {
                return resolved;
            }
        }

        List<QuizQuestionEntity> allActive = questionRepository.findByActiveTrueOrderByCategoryAscSkillLabelAscIdAsc();
        if (allActive.isEmpty()) {
            return List.of();
        }

        int targetCount = Math.max(3, Math.min(10, app.getJob().getQuizQuestionCount()));
        List<Long> pinnedIds = parseIdCsv(app.getJob().getQuizQuestionIds());
        List<QuizQuestionEntity> pinned = resolveOrderedQuestions(pinnedIds);

        List<QuizQuestionEntity> selected = new ArrayList<>();
        Set<Long> chosenIds = new LinkedHashSet<>();
        for (QuizQuestionEntity q : pinned) {
            if (selected.size() >= targetCount) {
                break;
            }
            if (chosenIds.add(q.getId())) {
                selected.add(q);
            }
        }

        if (selected.size() < targetCount) {
            Set<String> tokens = extractJobAndResumeTokens(app);
            List<QuizQuestionEntity> matched = new ArrayList<>();
            List<QuizQuestionEntity> fallback = new ArrayList<>();
            for (QuizQuestionEntity q : allActive) {
                if (chosenIds.contains(q.getId())) {
                    continue;
                }
                if (matchesTokens(q, tokens)) {
                    matched.add(q);
                } else {
                    fallback.add(q);
                }
            }
            Collections.shuffle(matched);
            Collections.shuffle(fallback);

            for (QuizQuestionEntity q : matched) {
                if (selected.size() >= targetCount) break;
                chosenIds.add(q.getId());
                selected.add(q);
            }
            for (QuizQuestionEntity q : fallback) {
                if (selected.size() >= targetCount) break;
                chosenIds.add(q.getId());
                selected.add(q);
            }
        }

        Collections.shuffle(selected);
        app.setQuizAssignedQuestionIds(joinIdCsv(selected.stream().map(QuizQuestionEntity::getId).toList()));
        if (app.getQuizStartedAt() == null) {
            app.setQuizStartedAt(Instant.now());
        }
        applicationRepository.save(app);
        return selected;
    }

    private Set<String> extractJobAndResumeTokens(CandidateApplication app) {
        Set<String> tokens = new LinkedHashSet<>();
        String combined = String.join(",",
                nullToEmpty(app.getJob().getRequiredSkills()),
                nullToEmpty(app.getJob().getPreferredSkills()),
                nullToEmpty(app.getExtractedSkills()),
                nullToEmpty(app.getJob().getDepartment()),
                nullToEmpty(app.getJob().getTitle())
        ).toLowerCase(Locale.ROOT);
        Arrays.stream(combined.split("[,/&]+"))
                .map(String::trim)
                .filter(s -> s.length() >= 2)
                .forEach(tokens::add);
        return tokens;
    }

    private boolean matchesTokens(QuizQuestionEntity q, Set<String> tokens) {
        String tagText = (nullToEmpty(q.getTags()) + "," + nullToEmpty(q.getSkillLabel()) + "," + nullToEmpty(q.getCategory()))
                .toLowerCase(Locale.ROOT);
        List<String> questionTags = Arrays.stream(tagText.split("[,/&]+"))
                .map(String::trim)
                .filter(s -> s.length() >= 2)
                .toList();
        return questionTags.stream().anyMatch(tag ->
                tokens.stream().anyMatch(tok -> tok.contains(tag) || tag.contains(tok)));
    }

    private List<QuizQuestionEntity> resolveOrderedQuestions(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        Map<Long, QuizQuestionEntity> byId = new LinkedHashMap<>();
        for (QuizQuestionEntity q : questionRepository.findByIdInAndActiveTrue(ids)) {
            byId.put(q.getId(), q);
        }
        List<QuizQuestionEntity> ordered = new ArrayList<>();
        for (Long id : ids) {
            QuizQuestionEntity found = byId.get(id);
            if (found != null) {
                ordered.add(found);
            }
        }
        return ordered;
    }

    private static List<Long> parseIdCsv(String csv) {
        if (csv == null || csv.isBlank()) {
            return List.of();
        }
        List<Long> result = new ArrayList<>();
        for (String part : csv.split(",")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty()) {
                try {
                    result.add(Long.parseLong(trimmed));
                } catch (NumberFormatException ignored) {
                    // Ignore malformed IDs defensively
                }
            }
        }
        return result;
    }

    private static String joinIdCsv(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return "";
        }
        return ids.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }
}
