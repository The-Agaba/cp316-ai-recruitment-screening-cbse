package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.component.api.CandidateRankingComponent;
import com.udom.cp316.recruitment.component.api.EmailNotificationComponent;
import com.udom.cp316.recruitment.component.api.OcrEngineComponent;
import com.udom.cp316.recruitment.component.api.PdfTextExtractorComponent;
import com.udom.cp316.recruitment.component.api.SkillExtractionComponent;
import com.udom.cp316.recruitment.component.model.ComponentTraceEntry;
import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.component.model.JobCriteria;
import com.udom.cp316.recruitment.component.model.PdfExtractionResult;
import com.udom.cp316.recruitment.component.model.RankingResult;
import com.udom.cp316.recruitment.entity.ApplicationStatus;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.exception.EmailDeliveryException;
import com.udom.cp316.recruitment.exception.MissingResumeDataException;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import org.springframework.stereotype.Service;

import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * CBSE Composition Orchestrator.
 * Demonstrates Sequential, Hierarchical, and Additive composition across
 * reused components (PDFBox, Tesseract OCR, OpenNLP, Spring Data JPA, Spring Mail)
 * and the newly developed custom CandidateRankingEngine component.
 */
@Service
public class ResumeScreeningOrchestrator {

    private final PdfTextExtractorComponent pdfExtractor;
    private final OcrEngineComponent ocrEngine;
    private final SkillExtractionComponent skillExtractor;
    private final CandidateRankingComponent rankingEngine;
    private final EmailNotificationComponent emailNotifier;
    private final CandidateApplicationRepository applicationRepository;

    public ResumeScreeningOrchestrator(
            PdfTextExtractorComponent pdfExtractor,
            OcrEngineComponent ocrEngine,
            SkillExtractionComponent skillExtractor,
            CandidateRankingComponent rankingEngine,
            EmailNotificationComponent emailNotifier,
            CandidateApplicationRepository applicationRepository
    ) {
        this.pdfExtractor = pdfExtractor;
        this.ocrEngine = ocrEngine;
        this.skillExtractor = skillExtractor;
        this.rankingEngine = rankingEngine;
        this.emailNotifier = emailNotifier;
        this.applicationRepository = applicationRepository;
    }

    public ScreeningOutcome screenAndPersist(
            JobPosting job,
            String candidateName,
            String candidateEmail,
            byte[] pdfBytes,
            String filename,
            boolean sendInitialEmail
    ) {
        List<ComponentTraceEntry> trace = new ArrayList<>();
        int step = 1;

        // 1. Sequential Step 1: Apache PDFBox text extraction
        long t1 = System.currentTimeMillis();
        PdfExtractionResult pdfResult = pdfExtractor.extractText(pdfBytes, filename);
        long d1 = System.currentTimeMillis() - t1;

        String effectiveText = pdfResult.extractedText();
        String extractionMethod = "PDFBOX_TEXT";

        trace.add(new ComponentTraceEntry(
                step++,
                "Apache PDFBox 3.0.3",
                "REUSED",
                "PdfTextExtractorComponent.extractText()",
                "Sequential",
                d1,
                "SUCCESS",
                String.format("Parsed %d page(s); extracted %d chars; OCR fallback needed: %s",
                        pdfResult.pageCount(), effectiveText.length(), pdfResult.requiresOcrFallback())
        ));

        // 2. Conditional Hierarchical + Sequential Step: Render pages & invoke Tesseract OCR (Tess4J)
        if (pdfResult.requiresOcrFallback()) {
            long tRender = System.currentTimeMillis();
            List<BufferedImage> renderedImages = pdfExtractor.renderPagesAsImages(pdfBytes);
            long dRender = System.currentTimeMillis() - tRender;
            trace.add(new ComponentTraceEntry(
                    step++,
                    "Apache PDFBox 3.0.3",
                    "REUSED",
                    "PdfTextExtractorComponent.renderPagesAsImages()",
                    "Sequential",
                    dRender,
                    "SUCCESS",
                    String.format("Rendered %d scanned page image(s) at 220 DPI for OCR", renderedImages.size())
            ));

            long tOcr = System.currentTimeMillis();
            effectiveText = ocrEngine.extractTextFromImages(renderedImages, filename);
            long dOcr = System.currentTimeMillis() - tOcr;
            extractionMethod = "TESSERACT_OCR";

            trace.add(new ComponentTraceEntry(
                    step++,
                    "Tesseract OCR (Tess4J 5.13.0)",
                    "REUSED",
                    "OcrEngineComponent.extractTextFromImages()",
                    "Sequential",
                    dOcr,
                    "SUCCESS",
                    String.format("Extracted %d chars from scanned PDF via Tesseract OCR", effectiveText.length())
            ));
        }

        if (effectiveText == null || effectiveText.trim().length() < 20) {
            throw new MissingResumeDataException(
                    "Resume '" + filename + "' produced insufficient readable text after PDF/OCR extraction.");
        }

        // 3. Sequential Step: Apache OpenNLP skill, education, certification, and experience extraction
        long tNlp = System.currentTimeMillis();
        ExtractedCandidateSignals signals = skillExtractor.extractSignals(effectiveText);
        long dNlp = System.currentTimeMillis() - tNlp;
        trace.add(new ComponentTraceEntry(
                step++,
                "Apache OpenNLP 2.5.1",
                "REUSED",
                "SkillExtractionComponent.extractSignals()",
                "Sequential",
                dNlp,
                "SUCCESS",
                String.format("Skills=%s | Exp=%.1f yrs | Edu=%s | Certs=%d",
                        signals.skills(), signals.yearsOfExperience(),
                        signals.highestEducation(), signals.certifications().size())
        ));

        // 4. Hierarchical + Additive Step: Original Custom Candidate Ranking Engine
        JobCriteria criteria = toJobCriteria(job);
        long tRank = System.currentTimeMillis();
        RankingResult ranking = rankingEngine.rankCandidate(criteria, signals);
        long dRank = System.currentTimeMillis() - tRank;
        trace.add(new ComponentTraceEntry(
                step++,
                "Candidate Ranking Engine (Group 5)",
                "CUSTOM",
                "CandidateRankingComponent.rankCandidate()",
                "Hierarchical",
                dRank,
                "SUCCESS",
                String.format("Composite Score=%.1f/100 (%s) | %s",
                        ranking.totalScore(), ranking.recommendation(), ranking.explanation())
        ));

        // 5. Persistence Step: Spring Data JPA (H2 PostgreSQL-mode / PostgreSQL 16)
        long tDb = System.currentTimeMillis();
        CandidateApplication app = new CandidateApplication();
        app.setJob(job);
        app.setCandidateName(candidateName);
        app.setCandidateEmail(candidateEmail);
        app.setResumeFilename(filename);
        app.setExtractionMethod(extractionMethod);
        app.setPageCount(pdfResult.pageCount());
        app.setExtractedSkills(String.join(", ", signals.skills()));
        app.setMatchedSkills(String.join(", ", ranking.matchedSkills()));
        app.setMissingSkills(String.join(", ", ranking.missingSkills()));
        app.setHighestEducation(signals.highestEducation());
        app.setCertifications(String.join(", ", signals.certifications()));
        app.setYearsOfExperience(signals.yearsOfExperience());
        app.setTotalScore(ranking.totalScore());
        app.setSkillsScore(ranking.skillsScore());
        app.setExperienceScore(ranking.experienceScore());
        app.setEducationScore(ranking.educationScore());
        app.setCertificationsScore(ranking.certificationsScore());
        app.setRecommendation(ranking.recommendation());
        app.setRankingExplanation(ranking.explanation());
        app.setStatus(ApplicationStatus.SCREENED);
        app.setResumeExcerpt(signals.summaryExcerpt());

        // 6. Optional Notification Step: Spring Mail (with graceful degradation on SMTP failure)
        if (sendInitialEmail) {
            long tMail = System.currentTimeMillis();
            try {
                emailNotifier.sendStatusNotification(
                        candidateEmail,
                        candidateName,
                        job.getTitle(),
                        ApplicationStatus.SCREENED.name(),
                        ranking.totalScore(),
                        ranking.explanation()
                );
                long dMail = System.currentTimeMillis() - tMail;
                app.setNotificationStatus("SENT");
                app.setNotificationDetail("Screening confirmation email sent via SMTP.");
                trace.add(new ComponentTraceEntry(
                        step++,
                        "Spring Mail (SMTP)",
                        "REUSED",
                        "EmailNotificationComponent.sendStatusNotification()",
                        "Additive",
                        dMail,
                        "SUCCESS",
                        "Sent screening confirmation to " + candidateEmail
                ));
            } catch (EmailDeliveryException ex) {
                long dMail = System.currentTimeMillis() - tMail;
                app.setNotificationStatus("FAILED");
                app.setNotificationDetail(ex.getMessage());
                trace.add(new ComponentTraceEntry(
                        step++,
                        "Spring Mail (SMTP)",
                        "REUSED",
                        "EmailNotificationComponent.sendStatusNotification()",
                        "Additive",
                        dMail,
                        "DEGRADED_FAILURE",
                        "Graceful degradation: application persisted despite SMTP error: " + ex.getMessage()
                ));
            }
        } else {
            app.setNotificationStatus("SKIPPED");
            app.setNotificationDetail("Initial notification not requested during screening.");
        }

        CandidateApplication saved = applicationRepository.save(app);
        long dDb = System.currentTimeMillis() - tDb;
        trace.add(new ComponentTraceEntry(
                step,
                "Spring Data JPA (PostgreSQL/H2)",
                "REUSED",
                "CandidateApplicationRepository.save()",
                "Hierarchical",
                dDb,
                "SUCCESS",
                "Persisted application ID=" + saved.getId()
        ));

        return new ScreeningOutcome(saved, trace);
    }

    public List<ComponentTraceEntry> updateStatusAndNotify(CandidateApplication application, ApplicationStatus newStatus) {
        List<ComponentTraceEntry> trace = new ArrayList<>();
        application.setStatus(newStatus);

        long tMail = System.currentTimeMillis();
        try {
            emailNotifier.sendStatusNotification(
                    application.getCandidateEmail(),
                    application.getCandidateName(),
                    application.getJob().getTitle(),
                    newStatus.name(),
                    application.getTotalScore(),
                    application.getRankingExplanation()
            );
            long dMail = System.currentTimeMillis() - tMail;
            application.setNotificationStatus("SENT");
            application.setNotificationDetail("Status email (" + newStatus + ") sent to " + application.getCandidateEmail());
            trace.add(new ComponentTraceEntry(
                    1,
                    "Spring Mail (SMTP)",
                    "REUSED",
                    "EmailNotificationComponent.sendStatusNotification()",
                    "Hierarchical",
                    dMail,
                    "SUCCESS",
                    "Dispatched " + newStatus + " notification email via SMTP"
            ));
        } catch (EmailDeliveryException ex) {
            long dMail = System.currentTimeMillis() - tMail;
            application.setNotificationStatus("FAILED");
            application.setNotificationDetail(ex.getMessage());
            trace.add(new ComponentTraceEntry(
                    1,
                    "Spring Mail (SMTP)",
                    "REUSED",
                    "EmailNotificationComponent.sendStatusNotification()",
                    "Hierarchical",
                    dMail,
                    "DEGRADED_FAILURE",
                    "Status updated in DB; email delivery failed safely: " + ex.getMessage()
            ));
        }

        long tDb = System.currentTimeMillis();
        applicationRepository.save(application);
        long dDb = System.currentTimeMillis() - tDb;
        trace.add(new ComponentTraceEntry(
                2,
                "Spring Data JPA (PostgreSQL/H2)",
                "REUSED",
                "CandidateApplicationRepository.save()",
                "Sequential",
                dDb,
                "SUCCESS",
                "Updated application ID=" + application.getId() + " status=" + newStatus
        ));

        return trace;
    }

    private JobCriteria toJobCriteria(JobPosting job) {
        return new JobCriteria(
                job.getId(),
                job.getTitle(),
                splitCsv(job.getRequiredSkills()),
                splitCsv(job.getPreferredSkills()),
                job.getMinExperienceYears(),
                job.getRequiredEducation(),
                job.getRequiredEducationTier(),
                splitCsv(job.getPreferredCertifications())
        );
    }

    private List<String> splitCsv(String csv) {
        if (csv == null || csv.isBlank()) {
            return List.of();
        }
        return Arrays.stream(csv.split("[,;\\r\\n]+"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public record ScreeningOutcome(
            CandidateApplication application,
            List<ComponentTraceEntry> componentTrace
    ) {
    }
}
