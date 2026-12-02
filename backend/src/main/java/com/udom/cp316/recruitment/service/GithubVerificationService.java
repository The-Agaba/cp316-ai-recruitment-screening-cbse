package com.udom.cp316.recruitment.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.udom.cp316.recruitment.dto.ApplicationDtos.GithubVerificationResponse;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Verifies extracted GitHub profile links against public GitHub repository languages
 * with fast timeout and graceful offline degradation.
 */
@Service
public class GithubVerificationService {

    private static final Pattern GITHUB_USER_PATTERN = Pattern.compile(
            "github\\.com/([A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38})(?=[/?#\\s,)]|$)",
            Pattern.CASE_INSENSITIVE
    );

    private final CandidateApplicationRepository applicationRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GithubVerificationService(
            CandidateApplicationRepository applicationRepository,
            ObjectMapper objectMapper
    ) {
        this.applicationRepository = applicationRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .build();
    }

    public GithubVerificationResponse verifyCandidateGithub(Long applicationId) {
        CandidateApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + applicationId));

        String sources = (app.getEvidenceLinks() == null ? "" : app.getEvidenceLinks())
                + "\n" + (app.getFullResumeText() == null ? "" : app.getFullResumeText());
        Matcher matcher = GITHUB_USER_PATTERN.matcher(sources);
        if (!matcher.find()) {
            return new GithubVerificationResponse(
                    false,
                    null,
                    null,
                    0,
                    List.of(),
                    List.of(),
                    "No GitHub profile URL was found inside the uploaded resume."
            );
        }

        String username = matcher.group(1);
        String profileUrl = "https://github.com/" + username;

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.github.com/users/" + username + "/repos?per_page=15&sort=updated"))
                    .timeout(Duration.ofSeconds(3))
                    .header("Accept", "application/vnd.github+json")
                    .header("User-Agent", "TalentScreen-CBSE-Verifier")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 404) {
                return new GithubVerificationResponse(
                        false, username, profileUrl, 0, List.of(), List.of(),
                        "GitHub user '" + username + "' returned HTTP 404 (account not found or private)."
                );
            }
            if (response.statusCode() != 200) {
                return new GithubVerificationResponse(
                        false, username, profileUrl, 0, List.of(), List.of(),
                        "GitHub API unavailable right now (HTTP " + response.statusCode() + "); inspect profile link manually."
                );
            }

            JsonNode repos = objectMapper.readTree(response.body());
            if (!repos.isArray()) {
                return new GithubVerificationResponse(
                        false, username, profileUrl, 0, List.of(), List.of(),
                        "Unexpected response format from GitHub API."
                );
            }

            Set<String> detectedLanguages = new LinkedHashSet<>();
            for (JsonNode repo : repos) {
                JsonNode langNode = repo.get("language");
                if (langNode != null && !langNode.isNull()) {
                    String lang = langNode.asText().trim();
                    if (!lang.isEmpty()) {
                        detectedLanguages.add(lang);
                    }
                }
            }

            List<String> claimedSkills = app.getExtractedSkills() == null ? List.of()
                    : Arrays.stream(app.getExtractedSkills().split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();

            List<String> overlap = new ArrayList<>();
            for (String skill : claimedSkills) {
                String lowerSkill = skill.toLowerCase(Locale.ROOT);
                boolean matchesRepoLang = detectedLanguages.stream().anyMatch(lang -> {
                    String lowerLang = lang.toLowerCase(Locale.ROOT);
                    return lowerSkill.equals(lowerLang)
                            || lowerSkill.contains(lowerLang)
                            || (lowerLang.equals("java") && lowerSkill.contains("spring"))
                            || ((lowerLang.equals("typescript") || lowerLang.equals("javascript")) && lowerSkill.contains("react"));
                });
                if (matchesRepoLang) {
                    overlap.add(skill);
                }
            }

            int repoCount = repos.size();
            String note = repoCount == 0
                    ? "GitHub account verified (" + username + "), but zero public repositories were found."
                    : "Verified " + repoCount + " public repo(s) for '" + username + "'; detected languages overlap with "
                    + overlap.size() + " claimed skill(s).";

            return new GithubVerificationResponse(
                    true,
                    username,
                    profileUrl,
                    repoCount,
                    new ArrayList<>(detectedLanguages),
                    overlap,
                    note
            );
        } catch (Exception ex) {
            return new GithubVerificationResponse(
                    false,
                    username,
                    profileUrl,
                    0,
                    List.of(),
                    List.of(),
                    "Unable to reach GitHub API (offline/timeout); open " + profileUrl + " manually."
            );
        }
    }
}
