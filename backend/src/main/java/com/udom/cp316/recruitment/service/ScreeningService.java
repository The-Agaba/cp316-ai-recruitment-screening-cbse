package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.component.model.ComponentTraceEntry;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ApplicationResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ScreeningResultResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.StatusUpdateResponse;
import com.udom.cp316.recruitment.entity.ApplicationStatus;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import com.udom.cp316.recruitment.service.ResumeScreeningOrchestrator.ScreeningOutcome;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class ScreeningService {

    private final JobService jobService;
    private final ResumeScreeningOrchestrator orchestrator;
    private final CandidateApplicationRepository applicationRepository;

    public ScreeningService(
            JobService jobService,
            ResumeScreeningOrchestrator orchestrator,
            CandidateApplicationRepository applicationRepository
    ) {
        this.jobService = jobService;
        this.orchestrator = orchestrator;
        this.applicationRepository = applicationRepository;
    }

    public ScreeningResultResponse screenResume(
            Long jobId,
            String candidateName,
            String candidateEmail,
            byte[] fileBytes,
            String filename,
            boolean sendInitialEmail
    ) {
        JobPosting job = jobService.getJobEntity(jobId);
        ScreeningOutcome outcome = orchestrator.screenAndPersist(
                job, candidateName.trim(), candidateEmail.trim(), fileBytes, filename, sendInitialEmail);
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

    public StatusUpdateResponse updateStatus(Long applicationId, String statusStr) {
        CandidateApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + applicationId));

        ApplicationStatus newStatus;
        try {
            newStatus = ApplicationStatus.valueOf(statusStr.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid status '" + statusStr + "'. Allowed: SCREENED, SHORTLISTED, REJECTED.");
        }

        List<ComponentTraceEntry> trace = orchestrator.updateStatusAndNotify(app, newStatus);
        return new StatusUpdateResponse(ApplicationResponse.from(app), trace);
    }
}
