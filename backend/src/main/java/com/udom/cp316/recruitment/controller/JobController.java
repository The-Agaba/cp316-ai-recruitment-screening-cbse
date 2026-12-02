package com.udom.cp316.recruitment.controller;

import com.udom.cp316.recruitment.dto.JobDtos.CreateJobRequest;
import com.udom.cp316.recruitment.dto.JobDtos.JobResponse;
import com.udom.cp316.recruitment.dto.QuizBankDtos.JobQuizConfigRequest;
import com.udom.cp316.recruitment.dto.QuizBankDtos.JobQuizConfigResponse;
import com.udom.cp316.recruitment.service.JobService;
import com.udom.cp316.recruitment.service.SkillAssessmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final JobService jobService;
    private final SkillAssessmentService skillAssessmentService;

    public JobController(JobService jobService, SkillAssessmentService skillAssessmentService) {
        this.jobService = jobService;
        this.skillAssessmentService = skillAssessmentService;
    }

    @GetMapping
    public ResponseEntity<List<JobResponse>> listJobs() {
        return ResponseEntity.ok(jobService.getAllJobs());
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobResponse> getJob(@PathVariable Long id) {
        return ResponseEntity.ok(JobResponse.from(jobService.getJobEntity(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<JobResponse> createJob(@Valid @RequestBody CreateJobRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.createJob(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<JobResponse> updateJob(
            @PathVariable Long id,
            @Valid @RequestBody CreateJobRequest request
    ) {
        return ResponseEntity.ok(jobService.updateJob(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<Void> deleteJob(@PathVariable Long id) {
        jobService.deleteJob(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/quiz-config")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<JobQuizConfigResponse> getJobQuizConfig(@PathVariable Long id) {
        return ResponseEntity.ok(skillAssessmentService.getJobQuizConfig(id));
    }

    @PutMapping("/{id}/quiz-config")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<JobQuizConfigResponse> updateJobQuizConfig(
            @PathVariable Long id,
            @Valid @RequestBody JobQuizConfigRequest request
    ) {
        return ResponseEntity.ok(skillAssessmentService.updateJobQuizConfig(id, request));
    }
}
