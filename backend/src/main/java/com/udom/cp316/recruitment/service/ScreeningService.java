package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.component.model.ComponentTraceEntry;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ApplicationResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.CandidateDirectoryEntry;
import com.udom.cp316.recruitment.dto.ApplicationDtos.JobCandidateReviewOption;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ResumeDocumentOption;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ScreeningResultResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.StatusUpdateResponse;
import com.udom.cp316.recruitment.entity.ApplicationStatus;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.entity.User;
import com.udom.cp316.recruitment.entity.UserRole;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import com.udom.cp316.recruitment.repository.UserRepository;
import com.udom.cp316.recruitment.service.ResumeScreeningOrchestrator.ScreeningOutcome;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ScreeningService {

    public record ResumeDownload(byte[] content, String filename) {
    }

    private final JobService jobService;
    private final ResumeScreeningOrchestrator orchestrator;
    private final CandidateApplicationRepository applicationRepository;
    private final UserRepository userRepository;

    public ScreeningService(
            JobService jobService,
            ResumeScreeningOrchestrator orchestrator,
            CandidateApplicationRepository applicationRepository,
            UserRepository userRepository) {
        this.jobService = jobService;
        this.orchestrator = orchestrator;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
    }

    public ScreeningResultResponse screenResume(
            Long jobId,
            String candidateName,
            String candidateEmail,
            byte[] fileBytes,
            String filename,
            boolean sendInitialEmail) {
        return screenResume(
                jobId, candidateName, candidateEmail, fileBytes, filename, sendInitialEmail, "CANDIDATE");
    }

    public ScreeningResultResponse screenResume(
            Long jobId,
            String candidateName,
            String candidateEmail,
            byte[] fileBytes,
            String filename,
            boolean sendInitialEmail,
            String submissionSource) {
        JobPosting job = jobService.getJobEntity(jobId);
        ScreeningOutcome outcome = orchestrator.screenAndPersist(
                job, candidateName.trim(), candidateEmail.trim(), fileBytes, filename, sendInitialEmail,
                submissionSource);
        return new ScreeningResultResponse(ApplicationResponse.from(outcome.application()), outcome.componentTrace());
    }

    public List<ApplicationResponse> searchApplications(Long jobId, String statusStr, String query) {
        ApplicationStatus status = null;
        if (statusStr != null && !statusStr.isBlank() && !"ALL".equalsIgnoreCase(statusStr.trim())) {
            try {
                status = ApplicationStatus.valueOf(statusStr.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException("Invalid application status filter: " + statusStr);
            }
        }
        String cleanQuery = (query == null || query.isBlank()) ? null : query.trim();
        return applicationRepository.searchRankedApplications(jobId, status, cleanQuery).stream()
                .map(ApplicationResponse::from)
                .toList();
    }

    public List<ApplicationResponse> getCandidateApplications(String candidateEmail) {
        return applicationRepository.findByCandidateEmailIgnoreCaseOrderBySubmittedAtDesc(candidateEmail).stream()
                .map(ApplicationResponse::from)
                .toList();
    }

    public ApplicationResponse getApplicationById(Long id, String requesterEmail, boolean isRecruiter) {
        CandidateApplication app = applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + id));
        if (!isRecruiter && !app.getCandidateEmail().equalsIgnoreCase(requesterEmail)) {
            throw new AccessDeniedException("Candidates may only access their own application records.");
        }
        return ApplicationResponse.from(app);
    }

    public ResumeDownload getResumeDownload(Long id, String requesterEmail, boolean isRecruiter) {
        CandidateApplication app = applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + id));
        if (!isRecruiter && !app.getCandidateEmail().equalsIgnoreCase(requesterEmail)) {
            throw new AccessDeniedException("Candidates may only download their own resume documents.");
        }

        String safeFilename = Path.of(app.getResumeFilename()).getFileName().toString();
        byte[] bytes = app.getResumeContent();
        if (bytes != null && bytes.length > 0) {
            return new ResumeDownload(bytes, safeFilename);
        }

        // Safe fallback for pre-seeded sample-resumes PDFs when database row predates
        // binary storage
        List<Path> candidateRoots = List.of(
                Path.of("sample-resumes").toAbsolutePath().normalize(),
                Path.of("..", "sample-resumes").toAbsolutePath().normalize());
        for (Path root : candidateRoots) {
            Path resolved = root.resolve(safeFilename).normalize();
            if (resolved.startsWith(root) && Files.isRegularFile(resolved)) {
                try {
                    return new ResumeDownload(Files.readAllBytes(resolved), safeFilename);
                } catch (IOException ex) {
                    throw new IllegalStateException("Unable to read stored resume file.", ex);
                }
            }
        }
        throw new IllegalArgumentException("Original PDF file is not available for download on this record.");
    }

    public List<CandidateDirectoryEntry> listCandidateDirectory() {
        Map<String, CandidateDirectoryEntry> directory = new LinkedHashMap<>();

        for (User user : userRepository.findAll()) {
            if (user.getRole() == UserRole.CANDIDATE && user.getEmail() != null) {
                String key = user.getEmail().trim().toLowerCase(Locale.ROOT);
                directory.putIfAbsent(key,
                        new CandidateDirectoryEntry(user.getFullName().trim(), user.getEmail().trim()));
            }
        }

        for (CandidateApplication app : applicationRepository.findAllByOrderByTotalScoreDescSubmittedAtDesc()) {
            if (app.getCandidateEmail() != null) {
                String key = app.getCandidateEmail().trim().toLowerCase(Locale.ROOT);
                directory.putIfAbsent(key,
                        new CandidateDirectoryEntry(app.getCandidateName().trim(), app.getCandidateEmail().trim()));
            }
        }

        return directory.values().stream()
                .sorted(Comparator.comparing(CandidateDirectoryEntry::fullName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public List<JobCandidateReviewOption> listReviewOptionsByJob(Long jobId) {
        jobService.getJobEntity(jobId);
        Map<String, List<CandidateApplication>> grouped = new LinkedHashMap<>();
        for (CandidateApplication app : applicationRepository.findByJobIdOrderByTotalScoreDescSubmittedAtDesc(jobId)) {
            if (app.getCandidateEmail() == null) {
                continue;
            }
            String key = app.getCandidateEmail().trim().toLowerCase(Locale.ROOT);
            grouped.computeIfAbsent(key, ignored -> new ArrayList<>()).add(app);
        }

        List<JobCandidateReviewOption> options = new ArrayList<>();
        for (List<CandidateApplication> candidateApps : grouped.values()) {
            CandidateApplication primary = candidateApps.get(0);
            List<ResumeDocumentOption> docs = candidateApps.stream()
                    .map(ResumeDocumentOption::from)
                    .toList();
            options.add(new JobCandidateReviewOption(
                    primary.getCandidateName().trim(),
                    primary.getCandidateEmail().trim(),
                    docs));
        }
        return options;
    }

    public StatusUpdateResponse updateStatus(Long applicationId, String statusStr) {
        CandidateApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + applicationId));

        ApplicationStatus newStatus;
        try {
            newStatus = ApplicationStatus.valueOf(statusStr.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Invalid status '" + statusStr + "'. Allowed: SCREENED, SHORTLISTED, REJECTED.");
        }

        List<ComponentTraceEntry> trace = orchestrator.updateStatusAndNotify(app, newStatus);
        return new StatusUpdateResponse(ApplicationResponse.from(app), trace);
    }
}
