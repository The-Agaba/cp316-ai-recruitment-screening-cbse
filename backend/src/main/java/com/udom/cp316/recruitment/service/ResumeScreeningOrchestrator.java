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
import com.udom.cp316.recruitment.exception.ComponentException;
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
        return screenAndPersist(
                job, candidateName, candidateEmail, pdfBytes, filename, sendInitialEmail, "CANDIDATE");
    }

    public ScreeningOutcome screenAndPersist(
            JobPosting job,
            String candidateName,
            String candidateEmail,
            byte[] pdfBytes,
            String filename,
            boolean sendInitialEmail,
            String submissionSource
    ) {
        List<ComponentTraceEntry> trace = new ArrayList<>();
        int step = 1;
        String safeFile = (filename == null || filename.isBlank()) ? "resume.pdf" : filename;
        int byteCount = pdfBytes == null ? 0 : pdfBytes.length;

        // 1. Sequential Step 1: Apache PDFBox text extraction
        long t1 = System.currentTimeMillis();
        PdfExtractionResult pdfResult;
        try {
            pdfResult = pdfExtractor.extractText(pdfBytes, safeFile);
        } catch (ComponentException ex) {
            trace.add(new ComponentTraceEntry(
                    step,
                    "Apache PDFBox 3.0.3",
                    "REUSED",
                    "PdfTextExtractorComponent.extractText()",
                    "Sequential",
                    String.format("%s (%d bytes)", safeFile, byteCount),
                    "Exception: " + ex.getErrorCode(),
                    System.currentTimeMillis() - t1,
                    "FAILED",
                    ex.getMessage()
            ));
            ex.setComponentTrace(trace);
            throw ex;
        }
        long d1 = System.currentTimeMillis() - t1;

        String effectiveText = pdfResult.extractedText();
        boolean hasSubstantiveDigital = pdfResult.hasSubstantiveDigitalText();
        String extractionMethod = "PDFBOX_TEXT";

        trace.add(new ComponentTraceEntry(
                step++,
                "Apache PDFBox 3.0.3",
                "REUSED",
                "PdfTextExtractorComponent.extractText()",
                "Sequential",
                String.format("%s (%d bytes)", safeFile, byteCount),
                String.format("%d page(s), %d embedded chars", pdfResult.pageCount(), effectiveText.length()),
                d1,
                "SUCCESS",
                String.format("Parsed %d page(s); scanned pages=%s, hybrid image pages=%s",
                        pdfResult.pageCount(), pdfResult.ocrPageNumbers(), pdfResult.hybridImagePageNumbers())
        ));

        // 2. Conditional Step: Targeted Tesseract OCR for scanned pages AND inline certificate scans
        if (pdfResult.hasTargetedOcrWork()) {
            long tRender = System.currentTimeMillis();
            List<BufferedImage> renderedImages;
            try {
                renderedImages = pdfExtractor.extractImagesForOcr(pdfBytes, pdfResult);
            } catch (ComponentException ex) {
                trace.add(new ComponentTraceEntry(
                        step,
                        "Apache PDFBox 3.0.3",
                        "REUSED",
                        "PdfTextExtractorComponent.extractImagesForOcr()",
                        "Sequential",
                        String.format("%s (%d page(s))", safeFile, pdfResult.pageCount()),
                        "Exception: " + ex.getErrorCode(),
                        System.currentTimeMillis() - tRender,
                        "FAILED",
                        ex.getMessage()
                ));
                ex.setComponentTrace(trace);
                throw ex;
            }
            long dRender = System.currentTimeMillis() - tRender;
            if (renderedImages.isEmpty() && hasSubstantiveDigital) {
                trace.add(new ComponentTraceEntry(
                        step++,
                        "Tesseract OCR (Tess4J 5.13.0)",
                        "REUSED",
                        "OcrEngineComponent.extractTextFromImages()",
                        "Sequential",
                        "Conditional check (no substantive raster scans found)",
                        "Skipped (digital text layer used)",
                        dRender,
                        "SKIPPED",
                        "No readable raster images required OCR; digital PDFBox text retained."
                ));
            } else {
                trace.add(new ComponentTraceEntry(
                        step++,
                        "Apache PDFBox 3.0.3",
                        "REUSED",
                        "PdfTextExtractorComponent.extractImagesForOcr()",
                        "Sequential",
                        String.format("%s (%d page(s))", safeFile, pdfResult.pageCount()),
                        String.format("%d image(s) queued for OCR", renderedImages.size()),
                        dRender,
                        "SUCCESS",
                        String.format("Prepared %d scanned page / inline image(s) for OCR", renderedImages.size())
                ));

                long tOcr = System.currentTimeMillis();
                try {
                    String ocrText = ocrEngine.extractTextFromImages(renderedImages, safeFile);
                    long dOcr = System.currentTimeMillis() - tOcr;
                    if (!hasSubstantiveDigital) {
                        effectiveText = ocrText;
                        extractionMethod = "TESSERACT_OCR";
                        trace.add(new ComponentTraceEntry(
                                step++,
                                "Tesseract OCR (Tess4J 5.13.0)",
                                "REUSED",
                                "OcrEngineComponent.extractTextFromImages()",
                                "Sequential",
                                String.format("%d rasterized image(s)", renderedImages.size()),
                                String.format("%d OCR characters", effectiveText.length()),
                                dOcr,
                                "SUCCESS",
                                String.format("Recovered %d chars from scanned PDF via Tesseract OCR", effectiveText.length())
                        ));
                    } else if (ocrText != null && !ocrText.isBlank()) {
                        effectiveText = effectiveText + System.lineSeparator() + System.lineSeparator()
                                + "--- OCR EXTRACTED TEXT FROM SCANNED PAGES & IMAGES ---" + System.lineSeparator()
                                + ocrText;
                        extractionMethod = "HYBRID_PDFBOX_OCR";
                        trace.add(new ComponentTraceEntry(
                                step++,
                                "Tesseract OCR (Tess4J 5.13.0)",
                                "REUSED",
                                "OcrEngineComponent.extractTextFromImages()",
                                "Sequential",
                                String.format("%d hybrid scan/image(s)", renderedImages.size()),
                                String.format("+%d OCR chars merged with written CV", ocrText.length()),
                                dOcr,
                                "SUCCESS",
                                String.format("Merged %d OCR chars from scanned pages/images into written PDF text", ocrText.length())
                        ));
                    } else {
                        trace.add(new ComponentTraceEntry(
                                step++,
                                "Tesseract OCR (Tess4J 5.13.0)",
                                "REUSED",
                                "OcrEngineComponent.extractTextFromImages()",
                                "Sequential",
                                String.format("%d decorative/empty image(s)", renderedImages.size()),
                                "0 additional OCR characters",
                                dOcr,
                                "SUCCESS",
                                "Embedded graphics yielded no text; retained digital PDFBox text."
                        ));
                    }
                } catch (ComponentException ex) {
                    long dOcr = System.currentTimeMillis() - tOcr;
                    if (!hasSubstantiveDigital) {
                        trace.add(new ComponentTraceEntry(
                                step,
                                "Tesseract OCR (Tess4J 5.13.0)",
                                "REUSED",
                                "OcrEngineComponent.extractTextFromImages()",
                                "Sequential",
                                String.format("%d rasterized image(s)", renderedImages.size()),
                                "Exception: " + ex.getErrorCode(),
                                dOcr,
                                "FAILED",
                                ex.getMessage()
                        ));
                        ex.setComponentTrace(trace);
                        throw ex;
                    }
                    trace.add(new ComponentTraceEntry(
                            step++,
                            "Tesseract OCR (Tess4J 5.13.0)",
                            "REUSED",
                            "OcrEngineComponent.extractTextFromImages()",
                            "Sequential",
                            String.format("%d auxiliary image(s)", renderedImages.size()),
                            "Degraded: " + ex.getErrorCode(),
                            dOcr,
                            "DEGRADED_FAILURE",
                            "OCR failed on auxiliary image; continued screening with written PDFBox text: " + ex.getMessage()
                    ));
                }
            }
        } else {
            trace.add(new ComponentTraceEntry(
                    step++,
                    "Tesseract OCR (Tess4J 5.13.0)",
                    "REUSED",
                    "OcrEngineComponent.extractTextFromImages()",
                    "Sequential",
                    "Conditional check (all pages >= 30 digital chars, no scan images)",
                    "Skipped (pure digital text layer)",
                    0,
                    "SKIPPED",
                    "Digital text extracted directly by Apache PDFBox; OCR fallback not needed."
            ));
        }

        if (effectiveText == null || effectiveText.trim().length() < 20) {
            MissingResumeDataException missingEx = new MissingResumeDataException(
                    "Resume '" + safeFile + "' produced insufficient readable text after PDF/OCR extraction.");
            trace.add(new ComponentTraceEntry(
                    step,
                    "Apache OpenNLP 2.5.1",
                    "REUSED",
                    "SkillExtractionComponent.extractSignals()",
                    "Sequential",
                    String.format("%d chars", effectiveText == null ? 0 : effectiveText.trim().length()),
                    "Exception: MISSING_RESUME_DATA",
                    0,
                    "FAILED",
                    missingEx.getMessage()
            ));
            missingEx.setComponentTrace(trace);
            throw missingEx;
        }

        // 3. Sequential Step: Apache OpenNLP skill, education, certification, and experience extraction (dynamic per job)
        JobCriteria criteria = toJobCriteria(job);
        long tNlp = System.currentTimeMillis();
        ExtractedCandidateSignals signals;
        try {
            signals = skillExtractor.extractSignals(effectiveText, criteria);
        } catch (ComponentException ex) {
            trace.add(new ComponentTraceEntry(
                    step,
                    "Apache OpenNLP 2.5.1",
                    "REUSED",
                    "SkillExtractionComponent.extractSignals()",
                    "Sequential",
                    String.format("%d chars of text", effectiveText.length()),
                    "Exception: " + ex.getErrorCode(),
                    System.currentTimeMillis() - tNlp,
                    "FAILED",
                    ex.getMessage()
            ));
            ex.setComponentTrace(trace);
            throw ex;
        }
        long dNlp = System.currentTimeMillis() - tNlp;
        trace.add(new ComponentTraceEntry(
                step++,
                "Apache OpenNLP 2.5.1",
                "REUSED",
                "SkillExtractionComponent.extractSignals()",
                "Sequential",
                String.format("%d chars of normalized resume text", effectiveText.length()),
                String.format("%d skills, %.1f yrs exp, %s, %d certs",
                        signals.skills().size(), signals.yearsOfExperience(),
                        signals.highestEducation(), signals.certifications().size()),
                dNlp,
                "SUCCESS",
                String.format("Extracted skills=%s", signals.skills())
        ));

        // 4. Hierarchical Step: Original Custom Candidate Ranking Engine
        long tRank = System.currentTimeMillis();
        RankingResult ranking = rankingEngine.rankCandidate(criteria, signals);
        long dRank = System.currentTimeMillis() - tRank;
        trace.add(new ComponentTraceEntry(
                step++,
                "Candidate Ranking Engine (Group 5)",
                "CUSTOM",
                "CandidateRankingComponent.rankCandidate()",
                "Hierarchical",
                String.format("Job '%s' + %d candidate skills", job.getTitle(), signals.skills().size()),
                String.format("%.1f / 100 (%s)", ranking.totalScore(), ranking.recommendation()),
                dRank,
                "SUCCESS",
                ranking.explanation()
        ));

        // 5. Persistence Step: Spring Data JPA (H2 PostgreSQL-mode / PostgreSQL 16)
        long tDb = System.currentTimeMillis();
        CandidateApplication app = new CandidateApplication();
        app.setJob(job);
        app.setCandidateName(candidateName);
        app.setCandidateEmail(candidateEmail);
        app.setResumeFilename(safeFile);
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
        app.setResumeContent(pdfBytes);
        app.setSubmissionSource(
                submissionSource != null && "RECRUITER".equalsIgnoreCase(submissionSource.trim())
                        ? "RECRUITER"
                        : "CANDIDATE"
        );
        app.setFullResumeText(effectiveText);
        app.setEvidenceBackedSkills(String.join(", ", signals.evidenceBackedSkills()));
        app.setClaimedOnlySkills(String.join(", ", signals.claimedOnlySkills()));
        app.setKeywordStuffingRisk(signals.keywordStuffingRisk());
        app.setVerificationNote(signals.verificationNote());
        app.setEvidenceLinks(String.join(", ", signals.evidenceLinks()));

        if (sendInitialEmail) {
            app.setNotificationStatus("PENDING");
            app.setNotificationDetail("Dispatching screening confirmation email.");
        } else {
            app.setNotificationStatus("SKIPPED");
            app.setNotificationDetail("Initial notification not requested during screening.");
        }

        CandidateApplication saved = applicationRepository.save(app);
        long dDb = System.currentTimeMillis() - tDb;
        trace.add(new ComponentTraceEntry(
                step++,
                "Spring Data JPA (PostgreSQL/H2)",
                "REUSED",
                "CandidateApplicationRepository.save()",
                "Hierarchical",
                String.format("CandidateApplication for %s", candidateEmail),
                String.format("Persisted record ID=%d", saved.getId()),
                dDb,
                "SUCCESS",
                "Stored scored application and extracted signals in relational database."
        ));

        // 6. Additive Step: Spring Mail (with graceful degradation on SMTP failure)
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
                saved.setNotificationStatus("SENT");
                saved.setNotificationDetail("Screening confirmation email sent via SMTP.");
                saved = applicationRepository.save(saved);
                trace.add(new ComponentTraceEntry(
                        step,
                        "Spring Mail (SMTP)",
                        "REUSED",
                        "EmailNotificationComponent.sendStatusNotification()",
                        "Additive",
                        String.format("Recipient=%s, Status=SCREENED", candidateEmail),
                        "MIME email delivered to SMTP relay",
                        dMail,
                        "SUCCESS",
                        "Sent screening confirmation to " + candidateEmail
                ));
            } catch (EmailDeliveryException ex) {
                long dMail = System.currentTimeMillis() - tMail;
                saved.setNotificationStatus("FAILED");
                saved.setNotificationDetail(ex.getMessage());
                saved = applicationRepository.save(saved);
                trace.add(new ComponentTraceEntry(
                        step,
                        "Spring Mail (SMTP)",
                        "REUSED",
                        "EmailNotificationComponent.sendStatusNotification()",
                        "Additive",
                        String.format("Recipient=%s, Status=SCREENED", candidateEmail),
                        "Recoverable failure: " + ex.getErrorCode(),
                        dMail,
                        "DEGRADED_FAILURE",
                        "Graceful degradation: application persisted safely despite SMTP error: " + ex.getMessage()
                ));
            }
        } else {
            trace.add(new ComponentTraceEntry(
                    step,
                    "Spring Mail (SMTP)",
                    "REUSED",
                    "EmailNotificationComponent.sendStatusNotification()",
                    "Additive",
                    "sendEmail=false",
                    "Skipped by recruiter option",
                    0,
                    "SKIPPED",
                    "Notification can be triggered later when shortlisting or rejecting."
            ));
        }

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
                    "Additive",
                    String.format("Recipient=%s, Status=%s", application.getCandidateEmail(), newStatus),
                    "MIME email delivered via SMTP",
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
                    "Additive",
                    String.format("Recipient=%s, Status=%s", application.getCandidateEmail(), newStatus),
                    "Recoverable failure: " + ex.getErrorCode(),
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
                String.format("Application ID=%d, Status=%s", application.getId(), newStatus),
                String.format("Updated record ID=%d", application.getId()),
                dDb,
                "SUCCESS",
                "Persisted updated status=" + newStatus + " and notificationStatus=" + application.getNotificationStatus()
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
