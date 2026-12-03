package com.udom.cp316.recruitment.controller;

import com.udom.cp316.recruitment.dto.ApplicationDtos.ApplicationResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.CandidateDirectoryEntry;
import com.udom.cp316.recruitment.dto.ApplicationDtos.GithubVerificationResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.JobCandidateReviewOption;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizPaperResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizResultResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizSubmissionRequest;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ScreeningResultResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.StatusUpdateRequest;
import com.udom.cp316.recruitment.dto.ApplicationDtos.StatusUpdateResponse;
import com.udom.cp316.recruitment.service.GithubVerificationService;
import com.udom.cp316.recruitment.service.ScreeningService;
import com.udom.cp316.recruitment.service.ScreeningService.ResumeDownload;
import com.udom.cp316.recruitment.service.SkillAssessmentService;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

        private final ScreeningService screeningService;
    private final SkillAssessmentService skillAssessmentService;
    private final GithubVerificationService githubVerificationService;

    public ApplicationController(
            ScreeningService screeningService,
            SkillAssessmentService skillAssessmentService,
            GithubVerificationService githubVerificationService
    ) {
        this.screeningService = screeningService;
        this.skillAssessmentService = skillAssessmentService;
        this.githubVerificationService = githubVerificationService;
    }

        @PostMapping(value = "/screen", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        public ResponseEntity<ScreeningResultResponse> screenUploadedResume(
                        @RequestParam("jobId") Long jobId,
                        @RequestParam("candidateName") String candidateName,
                        @RequestParam("candidateEmail") String candidateEmail,
                        @RequestParam(value = "sendEmail", defaultValue = "false") boolean sendEmail,
                        @RequestParam("file") MultipartFile file,
                        Authentication authentication) throws IOException {
                boolean isRecruiter = isRecruiter(authentication);
                // Enforce candidate email isolation: non-recruiters can only submit
                // applications under their authenticated email
                String effectiveEmail = isRecruiter ? candidateEmail : authentication.getName();
                String effectiveName = (candidateName == null || candidateName.isBlank())
                                ? authentication.getName()
                                : candidateName;

                ScreeningResultResponse result = screeningService.screenResume(
                                jobId,
                                effectiveName,
                                effectiveEmail,
                                file.getBytes(),
                                file.getOriginalFilename(),
                                sendEmail,
                                isRecruiter ? "RECRUITER" : "CANDIDATE");
                return ResponseEntity.status(HttpStatus.CREATED).body(result);
        }

        @GetMapping
        @PreAuthorize("hasRole('RECRUITER')")
        public ResponseEntity<List<ApplicationResponse>> searchRankedApplications(
                        @RequestParam(value = "jobId", required = false) Long jobId,
                        @RequestParam(value = "status", required = false) String status,
                        @RequestParam(value = "query", required = false) String query) {
                return ResponseEntity.ok(screeningService.searchApplications(jobId, status, query));
        }

        @GetMapping("/my")
        public ResponseEntity<List<ApplicationResponse>> myApplications(Principal principal) {
                return ResponseEntity.ok(screeningService.getCandidateApplications(principal.getName()));
        }

        @GetMapping("/candidates")
        @PreAuthorize("hasRole('RECRUITER')")
        public ResponseEntity<List<CandidateDirectoryEntry>> listCandidateDirectory() {
                return ResponseEntity.ok(screeningService.listCandidateDirectory());
        }

        @GetMapping("/review-options")
        @PreAuthorize("hasRole('RECRUITER')")
        public ResponseEntity<List<JobCandidateReviewOption>> listReviewOptionsByJob(
                        @RequestParam("jobId") Long jobId) {
                return ResponseEntity.ok(screeningService.listReviewOptionsByJob(jobId));
        }

        @GetMapping("/{id}")
        public ResponseEntity<ApplicationResponse> getApplicationById(
                        @PathVariable Long id,
                        Authentication authentication) {
                return ResponseEntity.ok(
                                screeningService.getApplicationById(id, authentication.getName(),
                                                isRecruiter(authentication)));
        }

        @GetMapping("/{id}/resume")
        public ResponseEntity<byte[]> downloadResume(
                        @PathVariable Long id,
                        @RequestParam(value = "inline", defaultValue = "false") boolean inline,
                        Authentication authentication) {
                ResumeDownload download = screeningService.getResumeDownload(
                                id, authentication.getName(), isRecruiter(authentication));
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_PDF);
                ContentDisposition disposition = inline
                                ? ContentDisposition.inline().filename(download.filename()).build()
                                : ContentDisposition.attachment().filename(download.filename()).build();
                headers.setContentDisposition(disposition);
                return new ResponseEntity<>(download.content(), headers, HttpStatus.OK);
        }

        @PatchMapping("/{id}/status")
        @PreAuthorize("hasRole('RECRUITER')")
        public ResponseEntity<StatusUpdateResponse> updateStatus(
                        @PathVariable Long id,
                        @Valid @RequestBody StatusUpdateRequest request) {
                return ResponseEntity.ok(screeningService.updateStatus(id, request.status()));
        }

    @GetMapping("/{id}/quiz")
    public ResponseEntity<QuizPaperResponse> getSkillQuiz(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                skillAssessmentService.getQuizForApplication(id, authentication.getName(), isRecruiter(authentication))
        );
    }

    @PostMapping("/{id}/quiz")
    public ResponseEntity<QuizResultResponse> submitSkillQuiz(
            @PathVariable Long id,
            @RequestBody QuizSubmissionRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                skillAssessmentService.submitQuiz(
                        id,
                        request != null ? request.answers() : null,
                        authentication.getName(),
                        isRecruiter(authentication),
                        request != null ? request.submissionReason() : null
                )
        );
    }

    @GetMapping("/{id}/verify-github")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<GithubVerificationResponse> verifyGithub(@PathVariable Long id) {
        return ResponseEntity.ok(githubVerificationService.verifyCandidateGithub(id));
    }

        private boolean isRecruiter(Authentication authentication) {
                return authentication != null && authentication.getAuthorities().stream()
                                .anyMatch(a -> "ROLE_RECRUITER".equals(a.getAuthority()));
        }
}
