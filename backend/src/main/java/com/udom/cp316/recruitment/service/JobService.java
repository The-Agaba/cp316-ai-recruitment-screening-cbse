package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.dto.JobDtos.CreateJobRequest;
import com.udom.cp316.recruitment.dto.JobDtos.JobResponse;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class JobService {

    private final JobPostingRepository jobPostingRepository;

    public JobService(JobPostingRepository jobPostingRepository) {
        this.jobPostingRepository = jobPostingRepository;
    }

    public List<JobResponse> getAllJobs() {
        return jobPostingRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(JobResponse::from)
                .toList();
    }

    public JobPosting getJobEntity(Long id) {
        return jobPostingRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job posting not found with ID: " + id));
    }

    public JobResponse createJob(CreateJobRequest req) {
        JobPosting job = new JobPosting();
        job.setTitle(req.title().trim());
        job.setDepartment(req.department().trim());
        job.setLocation(req.location().trim());
        job.setDescription(req.description().trim());
        job.setRequiredSkills(req.requiredSkills().trim());
        job.setPreferredSkills(req.preferredSkills() == null ? "" : req.preferredSkills().trim());
        job.setMinExperienceYears(req.minExperienceYears());
        String edu = (req.requiredEducation() == null || req.requiredEducation().isBlank())
                ? "Bachelor's Degree" : req.requiredEducation().trim();
        job.setRequiredEducation(edu);
        job.setRequiredEducationTier(resolveEducationTier(edu));
        job.setPreferredCertifications(req.preferredCertifications() == null ? "" : req.preferredCertifications().trim());
        return JobResponse.from(jobPostingRepository.save(job));
    }

    private int resolveEducationTier(String education) {
        String lower = education.toLowerCase(Locale.ROOT);
        if (lower.contains("phd") || lower.contains("doctor")) return 4;
        if (lower.contains("master") || lower.contains("msc") || lower.contains("m.sc")) return 3;
        if (lower.contains("bachelor") || lower.contains("bsc") || lower.contains("b.sc")) return 2;
        if (lower.contains("diploma") || lower.contains("associate")) return 1;
        return 0;
    }
}
