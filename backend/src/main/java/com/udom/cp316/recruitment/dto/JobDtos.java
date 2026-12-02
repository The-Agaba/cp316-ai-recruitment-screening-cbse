package com.udom.cp316.recruitment.dto;

import com.udom.cp316.recruitment.entity.JobPosting;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.util.Arrays;
import java.util.List;

public final class JobDtos {

    private JobDtos() {
    }

    public record CreateJobRequest(
            @NotBlank(message = "Job title is required")
            String title,

            @NotBlank(message = "Department is required")
            String department,

            @NotBlank(message = "Location is required")
            String location,

            @NotBlank(message = "Description is required")
            String description,

            @NotBlank(message = "Required skills are required")
            String requiredSkills,

            String preferredSkills,

            @Min(value = 0, message = "Minimum experience years cannot be negative")
            double minExperienceYears,

            String requiredEducation,

            String preferredCertifications
    ) {
    }

    public record JobResponse(
            Long id,
            String title,
            String department,
            String location,
            String description,
            String requiredSkills,
            String preferredSkills,
            double minExperienceYears,
            String requiredEducation,
            int requiredEducationTier,
            String preferredCertifications,
            List<Long> quizQuestionIds,
            int quizQuestionCount,
            int quizTimeLimitSeconds
    ) {
        public static JobResponse from(JobPosting job) {
            return new JobResponse(
                    job.getId(),
                    job.getTitle(),
                    job.getDepartment(),
                    job.getLocation(),
                    job.getDescription(),
                    job.getRequiredSkills(),
                    job.getPreferredSkills(),
                    job.getMinExperienceYears(),
                    job.getRequiredEducation(),
                    job.getRequiredEducationTier(),
                    job.getPreferredCertifications(),
                    parseIdCsv(job.getQuizQuestionIds()),
                    job.getQuizQuestionCount(),
                    job.getQuizTimeLimitSeconds()
            );
        }

        private static List<Long> parseIdCsv(String csv) {
            if (csv == null || csv.isBlank()) {
                return List.of();
            }
            return Arrays.stream(csv.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(Long::parseLong)
                    .toList();
        }
    }
}
