package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.dto.JobDtos.CreateJobRequest;
import com.udom.cp316.recruitment.dto.JobDtos.JobResponse;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class JobService {

    private final JobPostingRepository jobPostingRepository;
    private final CandidateApplicationRepository applicationRepository;

    public JobService(
            JobPostingRepository jobPostingRepository,
            CandidateApplicationRepository applicationRepository
    ) {
        this.jobPostingRepository = jobPostingRepository;
        this.applicationRepository = applicationRepository;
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
        applyFields(job, req);
        return JobResponse.from(jobPostingRepository.save(job));
    }

    public JobResponse updateJob(Long id, CreateJobRequest req) {
        JobPosting job = getJobEntity(id);
        applyFields(job, req);
        return JobResponse.from(jobPostingRepository.save(job));
    }

    public void deleteJob(Long id) {
        JobPosting job = getJobEntity(id);
        long linkedApplications = applicationRepository.countByJobId(id);
        if (linkedApplications > 0) {
            throw new IllegalStateException(
                    "Cannot delete job posting '" + job.getTitle() + "' because it has "
                            + linkedApplications + " screened application(s).");
        }
        jobPostingRepository.delete(job);
    }

    private void applyFields(JobPosting job, CreateJobRequest req) {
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
