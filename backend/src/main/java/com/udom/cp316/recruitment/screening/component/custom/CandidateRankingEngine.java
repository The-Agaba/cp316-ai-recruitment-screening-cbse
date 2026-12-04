package com.udom.cp316.recruitment.screening.component.custom;

import com.udom.cp316.recruitment.screening.component.api.CandidateRankingComponent;
import com.udom.cp316.recruitment.screening.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.screening.component.model.JobCriteria;
import com.udom.cp316.recruitment.screening.component.model.RankingResult;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Original Newly Developed Component (Group 5 - CP 316).
 * Deterministic rule-based / NLP-assisted recruiter decision-support engine.
 * Weights total exactly 100.0 points:
 * - Skills Match (50.0 max points)
 * - Years of Experience (25.0 max points)
 * - Education Level (15.0 max points)
 * - Certifications (10.0 max points)
 */
@Component
public class CandidateRankingEngine implements CandidateRankingComponent {

    public static final double SKILLS_WEIGHT = 50.0;
    public static final double EXPERIENCE_WEIGHT = 25.0;
    public static final double EDUCATION_WEIGHT = 15.0;
    public static final double CERTIFICATIONS_WEIGHT = 10.0;
    private static final double CLAIMED_ONLY_SKILL_WEIGHT = 0.65;

    @Override
    public RankingResult rankCandidate(JobCriteria criteria, ExtractedCandidateSignals signals) {
        if (criteria == null || signals == null) {
            throw new IllegalArgumentException("JobCriteria and ExtractedCandidateSignals must not be null.");
        }

        List<String> rawSkills = signals.skills() == null ? List.of() : signals.skills();
        Set<String> candidateSkillsLower = toLowerSet(rawSkills);

        List<String> backedList = cleanList(signals.evidenceBackedSkills());
        List<String> claimedOnlyList = cleanList(signals.claimedOnlySkills());
        boolean hasContextualSplit = !backedList.isEmpty() || !claimedOnlyList.isEmpty();
        Set<String> backedLower = hasContextualSplit ? toLowerSet(backedList) : candidateSkillsLower;
        Set<String> claimedOnlyLower = hasContextualSplit ? toLowerSet(claimedOnlyList) : Set.of();

        List<String> required = cleanList(criteria.requiredSkills());
        List<String> preferred = cleanList(criteria.preferredSkills());

        List<String> matchedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();

        double requiredCreditSum = 0.0;
        for (String req : required) {
            if (matchesSkill(candidateSkillsLower, req)) {
                matchedSkills.add(req);
                boolean isBacked = matchesSkill(backedLower, req) || !matchesSkill(claimedOnlyLower, req);
                requiredCreditSum += isBacked ? 1.0 : CLAIMED_ONLY_SKILL_WEIGHT;
            } else {
                missingSkills.add(req);
            }
        }

        double requiredRatio = required.isEmpty() ? 1.0 : requiredCreditSum / required.size();
        double preferredBonusRatio = 0.0;
        if (!preferred.isEmpty()) {
            double prefCreditSum = 0.0;
            for (String pref : preferred) {
                if (matchesSkill(candidateSkillsLower, pref)) {
                    if (!matchedSkills.contains(pref)) {
                        matchedSkills.add(pref);
                    }
                    boolean isBacked = matchesSkill(backedLower, pref) || !matchesSkill(claimedOnlyLower, pref);
                    prefCreditSum += isBacked ? 1.0 : CLAIMED_ONLY_SKILL_WEIGHT;
                }
            }
            preferredBonusRatio = prefCreditSum / preferred.size();
        }

        // Required skills account for 42 points, preferred skills up to 8 points
        // (capped at 50)
        double skillsScore = preferred.isEmpty()
                ? clampAndRound(requiredRatio * SKILLS_WEIGHT, SKILLS_WEIGHT)
                : clampAndRound((requiredRatio * 42.0) + (preferredBonusRatio * 8.0), SKILLS_WEIGHT);

        // Experience score (25 points) with NaN/negative sanitization
        double candidateYears = sanitizeNonNegative(signals.yearsOfExperience());
        double targetYears = sanitizeNonNegative(criteria.minExperienceYears());
        double expScore;
        if (targetYears <= 0.0) {
            expScore = EXPERIENCE_WEIGHT;
        } else {
            double ratio = Math.min(1.0, candidateYears / targetYears);
            expScore = clampAndRound(ratio * EXPERIENCE_WEIGHT, EXPERIENCE_WEIGHT);
        }

        // Education score (15 points); missing education defaults neutrally when
        // unspecified
        int candidateEduTier = Math.max(0, Math.min(4, signals.educationTier()));
        int requiredEduTier = Math.max(0, Math.min(4, criteria.requiredEducationTier()));
        double eduScore;
        if (requiredEduTier <= 0) {
            eduScore = candidateEduTier > 0 ? EDUCATION_WEIGHT : 10.0;
        } else if (candidateEduTier >= requiredEduTier) {
            eduScore = EDUCATION_WEIGHT;
        } else if (candidateEduTier > 0) {
            double ratio = (double) candidateEduTier / requiredEduTier;
            eduScore = clampAndRound(ratio * EDUCATION_WEIGHT, EDUCATION_WEIGHT);
        } else {
            eduScore = 0.0;
        }

        // Certifications score (10 points)
        List<String> candidateCerts = signals.certifications() == null ? List.of() : signals.certifications();
        double certScore = clampAndRound(
                computeCertificationScore(criteria.preferredCertifications(), candidateCerts),
                CERTIFICATIONS_WEIGHT);

        // Total score equals exact sum of clamped sub-scores
        double totalScore = clampAndRound(skillsScore + expScore + eduScore + certScore, 100.0);

        String recommendation;
        if (totalScore >= 72.0) {
            recommendation = "SHORTLIST";
        } else if (totalScore >= 45.0) {
            recommendation = "REVIEW";
        } else {
            recommendation = "REJECT";
        }

        String eduLabel = (signals.highestEducation() == null || signals.highestEducation().isBlank())
                ? "Unspecified"
                : signals.highestEducation();
        String risk = (signals.keywordStuffingRisk() == null || signals.keywordStuffingRisk().isBlank())
                ? "LOW"
                : signals.keywordStuffingRisk().toUpperCase(Locale.ROOT);
        String verificationNote = signals.verificationNote() == null ? "" : signals.verificationNote();

        String warningSuffix = ("HIGH".equals(risk) || "MEDIUM".equals(risk))
                ? " Skill verification notice (" + risk + " risk): " + verificationNote
                : "";

        String explanation = String.format(Locale.ROOT,
                "Skills: %.1f/50 (%d/%d required matched), Experience: %.1f/25 (%.1f yrs vs %.1f yrs target), "
                        + "Education: %.1f/15 (%s), Certifications: %.1f/10 (%d found). "
                        + "Advisory rule-based NLP-assisted score for human recruiter review.%s",
                skillsScore, required.size() - missingSkills.size(), required.size(),
                expScore, candidateYears, targetYears,
                eduScore, eduLabel,
                certScore, candidateCerts.size(),
                warningSuffix);

        return new RankingResult(
                totalScore,
                skillsScore,
                expScore,
                eduScore,
                certScore,
                recommendation,
                matchedSkills,
                missingSkills,
                explanation,
                backedList,
                claimedOnlyList,
                risk,
                verificationNote);
    }

    private Set<String> toLowerSet(List<String> items) {
        return items.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(s -> s.toLowerCase(Locale.ROOT).trim())
                .collect(Collectors.toCollection(LinkedHashSet::new));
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
                .filter(c -> c != null && !c.isBlank())
                .map(c -> c.toLowerCase(Locale.ROOT).trim())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        long matchedPreferred = cleanPreferred.stream()
                .filter(req -> candidateLower.stream().anyMatch(
                        c -> c.contains(req.toLowerCase(Locale.ROOT)) || req.toLowerCase(Locale.ROOT).contains(c)))
                .count();
        long otherCerts = candidateLower.stream()
                .filter(c -> cleanPreferred.stream().noneMatch(
                        req -> c.contains(req.toLowerCase(Locale.ROOT)) || req.toLowerCase(Locale.ROOT).contains(c)))
                .count();

        if (matchedPreferred > 0) {
            double primaryScore = 5.0 + ((double) matchedPreferred / cleanPreferred.size()) * 5.0;
            double otherBonus = Math.min(2.0, otherCerts * 1.0);
            return Math.min(CERTIFICATIONS_WEIGHT, primaryScore + otherBonus);
        }
        // Unlisted / general certificates still receive small credit compared to
        // job-required certs
        return Math.min(3.5, otherCerts * 1.5);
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
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .distinct()
                .toList();
    }

    private double sanitizeNonNegative(double value) {
        if (Double.isNaN(value) || Double.isInfinite(value) || value < 0.0) {
            return 0.0;
        }
        return value;
    }

    private double clampAndRound(double value, double max) {
        if (Double.isNaN(value) || Double.isInfinite(value)) {
            return 0.0;
        }
        double clamped = Math.max(0.0, Math.min(max, value));
        return Math.round(clamped * 100.0) / 100.0;
    }
}
