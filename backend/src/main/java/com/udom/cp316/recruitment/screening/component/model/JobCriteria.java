package com.udom.cp316.recruitment.screening.component.model;

import java.util.List;

/**
 * Job criteria passed into the custom Candidate Ranking Engine component.
 */
public record JobCriteria(
        Long jobId,
        String jobTitle,
        List<String> requiredSkills,
        List<String> preferredSkills,
        double minExperienceYears,
        String requiredEducation,
        int requiredEducationTier,
        List<String> preferredCertifications
) {
}
