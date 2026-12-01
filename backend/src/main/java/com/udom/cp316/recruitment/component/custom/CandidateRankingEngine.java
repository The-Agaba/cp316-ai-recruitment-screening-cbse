package com.udom.cp316.recruitment.component.custom;

import com.udom.cp316.recruitment.component.api.CandidateRankingComponent;
import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.component.model.JobCriteria;
import com.udom.cp316.recruitment.component.model.RankingResult;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Original Newly Developed Component (Group 5 - CP 316).
 * Implements deterministic multi-factor candidate scoring across:
 *   - Skills Match (50.0 max points)
 *   - Years of Experience (25.0 max points)
 *   - Education Level (15.0 max points)
 *   - Certifications (10.0 max points)
 */
@Component
public class CandidateRankingEngine implements CandidateRankingComponent {

    public static final double SKILLS_WEIGHT = 50.0;
    public static final double EXPERIENCE_WEIGHT = 25.0;
    public static final double EDUCATION_WEIGHT = 15.0;
    public static final double CERTIFICATIONS_WEIGHT = 10.0;

    @Override
    public RankingResult rankCandidate(JobCriteria criteria, ExtractedCandidateSignals signals) {
        Set<String> candidateSkillsLower = signals.skills().stream()
                .map(s -> s.toLowerCase(Locale.ROOT).trim())
                .collect(Collectors.toCollection(LinkedHashSet::new));

        List<String> required = cleanList(criteria.requiredSkills());
        List<String> preferred = cleanList(criteria.preferredSkills());

        List<String> matchedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();

        for (String req : required) {
            if (matchesSkill(candidateSkillsLower, req)) {
                matchedSkills.add(req);
            } else {
                missingSkills.add(req);
            }
        }

        double requiredRatio = required.isEmpty() ? 1.0 : (double) matchedSkills.size() / required.size();
        double preferredBonusRatio = 0.0;
        if (!preferred.isEmpty()) {
            long prefMatched = preferred.stream()
                    .filter(p -> matchesSkill(candidateSkillsLower, p))
                    .peek(p -> {
                        if (!matchedSkills.contains(p)) {
                            matchedSkills.add(p);
                        }
                    })
                    .count();
            preferredBonusRatio = (double) prefMatched / preferred.size();
        }

        // Required skills account for 42 points, preferred skills up to 8 points (capped at 50)
        double skillsScore = preferred.isEmpty()
                ? round2(requiredRatio * SKILLS_WEIGHT)
                : round2(Math.min(SKILLS_WEIGHT, (requiredRatio * 42.0) + (preferredBonusRatio * 8.0)));

        // Experience score (25 points)
        double expScore;
        if (criteria.minExperienceYears() <= 0) {
            expScore = EXPERIENCE_WEIGHT;
        } else {
            double ratio = Math.min(1.0, signals.yearsOfExperience() / criteria.minExperienceYears());
            expScore = round2(ratio * EXPERIENCE_WEIGHT);
        }

        // Education score (15 points)
        double eduScore;
        if (criteria.requiredEducationTier() <= 0) {
            eduScore = signals.educationTier() > 0 ? EDUCATION_WEIGHT : 10.0;
        } else if (signals.educationTier() >= criteria.requiredEducationTier()) {
            eduScore = EDUCATION_WEIGHT;
        } else if (signals.educationTier() > 0) {
            double ratio = (double) signals.educationTier() / criteria.requiredEducationTier();
            eduScore = round2(ratio * EDUCATION_WEIGHT);
        } else {
            eduScore = 0.0;
        }

        // Certifications score (10 points)
        double certScore = computeCertificationScore(criteria.preferredCertifications(), signals.certifications());

        double totalScore = round2(Math.min(100.0, skillsScore + expScore + eduScore + certScore));

        String recommendation;
        if (totalScore >= 72.0) {
            recommendation = "SHORTLIST";
        } else if (totalScore >= 45.0) {
            recommendation = "REVIEW";
        } else {
            recommendation = "REJECT";
        }

        String explanation = String.format(Locale.ROOT,
                "Skills: %.1f/50 (%d/%d required matched), Experience: %.1f/25 (%.1f yrs vs %.1f yrs target), "
                        + "Education: %.1f/15 (%s), Certifications: %.1f/10 (%d found).",
                skillsScore, required.size() - missingSkills.size(), required.size(),
                expScore, signals.yearsOfExperience(), criteria.minExperienceYears(),
                eduScore, signals.highestEducation(),
                certScore, signals.certifications().size());

        return new RankingResult(
                totalScore,
                skillsScore,
                expScore,
                eduScore,
                certScore,
                recommendation,
                matchedSkills,
                missingSkills,
                explanation
        );
    }

    private double computeCertificationScore(List<String> preferredCerts, List<String> candidateCerts) {
        if (candidateCerts == null || candidateCerts.isEmpty()) {
            return 0.0;
        }
        List<String> cleanPreferred = cleanList(preferredCerts);
        if (cleanPreferred.isEmpty()) {
            return Math.min(CERTIFICATIONS_WEIGHT, candidateCerts.size() * 5.0);
        }
        Set<String> candidateLower = candidateCerts.stream()
                .map(c -> c.toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());
        long matched = cleanPreferred.stream()
                .filter(req -> candidateLower.stream().anyMatch(c -> c.contains(req.toLowerCase(Locale.ROOT))
                        || req.toLowerCase(Locale.ROOT).contains(c)))
                .count();
        if (matched > 0) {
            return round2(Math.min(CERTIFICATIONS_WEIGHT, 5.0 + ((double) matched / cleanPreferred.size()) * 5.0));
        }
        // Candidate has valid industry certifications even if not explicitly listed
        return 4.0;
    }

    private boolean matchesSkill(Set<String> candidateSkillsLower, String target) {
        String needle = target.toLowerCase(Locale.ROOT).trim();
        if (candidateSkillsLower.contains(needle)) {
            return true;
        }
        for (String cand : candidateSkillsLower) {
            if (cand.equals(needle) || (needle.length() >= 4 && (cand.contains(needle) || needle.contains(cand)))) {
                return true;
            }
        }
        return false;
    }

    private List<String> cleanList(List<String> input) {
        if (input == null) {
            return List.of();
        }
        return input.stream()
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .toList();
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
