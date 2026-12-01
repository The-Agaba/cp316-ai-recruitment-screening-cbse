package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.SkillExtractionComponent;
import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.exception.MissingResumeDataException;
import opennlp.tools.dictionary.Dictionary;
import opennlp.tools.namefind.DictionaryNameFinder;
import opennlp.tools.tokenize.SimpleTokenizer;
import opennlp.tools.util.Span;
import opennlp.tools.util.StringList;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * CBSE Adapter (Glue Code) wrapping Apache OpenNLP 2.x (SimpleTokenizer + DictionaryNameFinder)
 * behind SkillExtractionComponent.
 */
@Component
public class OpenNlpSkillExtractorAdapter implements SkillExtractionComponent {

    private static final Pattern YEARS_PATTERN = Pattern.compile(
            "(\\d{1,2}(?:\\.\\d)?)\\s*\\+?\\s*(?:years?|yrs?)\\s+(?:of\\s+)?(?:[a-z]+\\s+){0,3}(?:experience|exp\\b)",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern GENERIC_YEARS_PATTERN = Pattern.compile(
            "(?:experience|worked|career)\\s*[:\\-]?\\s*(\\d{1,2}(?:\\.\\d)?)\\s*\\+?\\s*(?:years?|yrs?)",
            Pattern.CASE_INSENSITIVE
    );

    private static final List<String> SKILL_DICTIONARY_ENTRIES = List.of(
            "java", "spring boot", "spring security", "spring", "hibernate", "jpa",
            "python", "fastapi", "django", "flask", "javascript", "typescript",
            "react", "angular", "vue", "node.js", "express", "html", "css",
            "bootstrap", "tailwind", "sql", "postgresql", "mysql", "mongodb", "redis",
            "docker", "kubernetes", "aws", "azure", "gcp", "terraform", "jenkins",
            "git", "github", "gitlab", "ci/cd", "devops", "linux", "rest", "microservices",
            "junit", "maven", "gradle", "pdfbox", "tesseract", "opennlp", "machine learning", "nlp"
    );

    private static final Map<String, String> SKILL_DISPLAY_NAMES = createSkillDisplayMap();

    private static final List<String> CERTIFICATION_ENTRIES = List.of(
            "aws certified solutions architect", "aws certified developer", "aws certified",
            "oracle certified professional", "oracle certified", "certified kubernetes administrator",
            "cka", "ckad", "azure fundamentals", "azure administrator", "google cloud certified",
            "comptia security+", "comptia network+", "ccna", "pmp", "scrum master", "psm", "togaf"
    );

    private final DictionaryNameFinder skillNameFinder;
    private final DictionaryNameFinder certificationNameFinder;

    public OpenNlpSkillExtractorAdapter() {
        this.skillNameFinder = new DictionaryNameFinder(buildDictionary(SKILL_DICTIONARY_ENTRIES), "SKILL");
        this.certificationNameFinder = new DictionaryNameFinder(buildDictionary(CERTIFICATION_ENTRIES), "CERTIFICATION");
    }

    @Override
    public ExtractedCandidateSignals extractSignals(String rawText) {
        if (rawText == null || rawText.trim().length() < 20) {
            throw new MissingResumeDataException(
                    "Resume text is empty or too short (< 20 characters) for NLP feature extraction.");
        }

        String normalized = rawText.replaceAll("\\s+", " ").trim();
        String lower = normalized.toLowerCase(Locale.ROOT);

        // Tokenize using Apache OpenNLP SimpleTokenizer
        String[] tokens = SimpleTokenizer.INSTANCE.tokenize(lower);

        // Extract skills via Apache OpenNLP DictionaryNameFinder
        Set<String> extractedSkills = new LinkedHashSet<>();
        Span[] skillSpans = skillNameFinder.find(tokens);
        for (Span span : skillSpans) {
            String phrase = joinSpan(tokens, span)
                    .replace(" / ", "/")
                    .replace(" . ", ".");
            extractedSkills.add(SKILL_DISPLAY_NAMES.getOrDefault(phrase, capitalizePhrase(phrase)));
        }
        skillNameFinder.clearAdaptiveData();

        // Supplement compound token forms such as "c++", "c#", "node.js", "ci/cd"
        for (String special : List.of("c++", "c#", "node.js", "ci/cd", "spring boot", "spring security")) {
            if (lower.contains(special)) {
                extractedSkills.add(SKILL_DISPLAY_NAMES.getOrDefault(special, capitalizePhrase(special)));
            }
        }

        // Extract certifications via Apache OpenNLP DictionaryNameFinder
        Set<String> certifications = new LinkedHashSet<>();
        Span[] certSpans = certificationNameFinder.find(tokens);
        for (Span span : certSpans) {
            String phrase = joinSpan(tokens, span);
            certifications.add(capitalizePhrase(phrase));
        }
        certificationNameFinder.clearAdaptiveData();

        if (extractedSkills.isEmpty() && lower.length() < 40) {
            throw new MissingResumeDataException(
                    "Unable to identify recognizable skills or qualifications in the uploaded resume.");
        }

        EducationMatch education = detectEducation(lower);
        double yearsExp = detectYearsOfExperience(lower);

        String structuredPreview = buildStructuredPreview(
                normalized,
                extractedSkills,
                education.label(),
                certifications,
                yearsExp
        );

        return new ExtractedCandidateSignals(
                new ArrayList<>(extractedSkills),
                education.label(),
                education.tier(),
                new ArrayList<>(certifications),
                yearsExp,
                structuredPreview
        );
    }

    private String buildStructuredPreview(
            String normalized,
            Set<String> skills,
            String educationLabel,
            Set<String> certifications,
            double yearsExp
    ) {
        StringBuilder sb = new StringBuilder();
        String skillsText = skills.isEmpty() ? "Not specified" : String.join(", ", skills);
        String certsText = certifications.isEmpty() ? "None detected" : String.join(", ", certifications);
        String expText = yearsExp > 0 ? String.format(Locale.ROOT, "%.1f years detected", yearsExp) : "Entry level";

        String headline = normalized.length() > 110
                ? trimAtWordBoundary(normalized, 110)
                : normalized;

        String summaryBody = trimAtWordBoundary(normalized, 480);

        sb.append("Headline: ").append(headline).append('\n');
        sb.append("Key Skills: ").append(skillsText).append('\n');
        sb.append("Experience: ").append(expText).append('\n');
        sb.append("Education: ").append(educationLabel).append('\n');
        sb.append("Certifications: ").append(certsText).append('\n');
        sb.append("Highlights: ").append(summaryBody);
        return sb.toString();
    }

    private String trimAtWordBoundary(String text, int maxChars) {
        if (text.length() <= maxChars) {
            return text;
        }
        int cut = text.lastIndexOf(' ', maxChars);
        if (cut < maxChars / 2) {
            cut = maxChars;
        }
        return text.substring(0, cut).trim() + "...";
    }

    private Dictionary buildDictionary(List<String> entries) {
        Dictionary dict = new Dictionary(false);
        for (String entry : entries) {
            String[] entryTokens = SimpleTokenizer.INSTANCE.tokenize(entry.toLowerCase(Locale.ROOT));
            if (entryTokens.length > 0) {
                dict.put(new StringList(entryTokens));
            }
        }
        return dict;
    }

    private String joinSpan(String[] tokens, Span span) {
        StringBuilder sb = new StringBuilder();
        for (int i = span.getStart(); i < span.getEnd(); i++) {
            if (i > span.getStart()) {
                sb.append(' ');
            }
            sb.append(tokens[i]);
        }
        return sb.toString();
    }

    private EducationMatch detectEducation(String lowerText) {
        if (containsAny(lowerText, "ph.d", "phd", "doctor of philosophy", "doctorate")) {
            return new EducationMatch("PhD / Doctorate", 4);
        }
        if (containsAny(lowerText, "m.sc", "msc", "master of science", "master of engineering", "masters", "mba", "m.tech")) {
            return new EducationMatch("Master's Degree", 3);
        }
        if (containsAny(lowerText, "b.sc", "bsc", "bachelor of science", "bachelor of engineering", "bachelor", "b.tech", "b.eng")) {
            return new EducationMatch("Bachelor's Degree", 2);
        }
        if (containsAny(lowerText, "diploma", "associate degree", "higher national diploma", "hnd")) {
            return new EducationMatch("Diploma / Associate", 1);
        }
        return new EducationMatch("Unspecified", 0);
    }

    private double detectYearsOfExperience(String lowerText) {
        double maxYears = 0.0;
        Matcher m1 = YEARS_PATTERN.matcher(lowerText);
        while (m1.find()) {
            maxYears = Math.max(maxYears, Double.parseDouble(m1.group(1)));
        }
        Matcher m2 = GENERIC_YEARS_PATTERN.matcher(lowerText);
        while (m2.find()) {
            maxYears = Math.max(maxYears, Double.parseDouble(m2.group(1)));
        }
        return Math.min(maxYears, 40.0);
    }

    private boolean containsAny(String text, String... needles) {
        for (String needle : needles) {
            if (text.contains(needle)) {
                return true;
            }
        }
        return false;
    }

    private String capitalizePhrase(String input) {
        String[] parts = input.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            if (i > 0) sb.append(' ');
            String p = parts[i];
            if (p.length() <= 3 && !p.equals("git") && !p.equals("sql")) {
                sb.append(p.toUpperCase(Locale.ROOT));
            } else {
                sb.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1));
            }
        }
        return sb.toString();
    }

    private static Map<String, String> createSkillDisplayMap() {
        Map<String, String> map = new LinkedHashMap<>();
        map.put("java", "Java");
        map.put("spring boot", "Spring Boot");
        map.put("spring security", "Spring Security");
        map.put("spring", "Spring");
        map.put("hibernate", "Hibernate");
        map.put("jpa", "JPA");
        map.put("python", "Python");
        map.put("fastapi", "FastAPI");
        map.put("django", "Django");
        map.put("flask", "Flask");
        map.put("javascript", "JavaScript");
        map.put("typescript", "TypeScript");
        map.put("react", "React");
        map.put("angular", "Angular");
        map.put("vue", "Vue");
        map.put("node.js", "Node.js");
        map.put("express", "Express");
        map.put("html", "HTML");
        map.put("css", "CSS");
        map.put("bootstrap", "Bootstrap");
        map.put("tailwind", "Tailwind CSS");
        map.put("sql", "SQL");
        map.put("postgresql", "PostgreSQL");
        map.put("mysql", "MySQL");
        map.put("mongodb", "MongoDB");
        map.put("redis", "Redis");
        map.put("docker", "Docker");
        map.put("kubernetes", "Kubernetes");
        map.put("aws", "AWS");
        map.put("azure", "Azure");
        map.put("gcp", "GCP");
        map.put("terraform", "Terraform");
        map.put("jenkins", "Jenkins");
        map.put("git", "Git");
        map.put("github", "GitHub");
        map.put("gitlab", "GitLab");
        map.put("ci/cd", "CI/CD");
        map.put("devops", "DevOps");
        map.put("linux", "Linux");
        map.put("rest", "REST APIs");
        map.put("microservices", "Microservices");
        map.put("junit", "JUnit");
        map.put("maven", "Maven");
        map.put("gradle", "Gradle");
        map.put("pdfbox", "Apache PDFBox");
        map.put("tesseract", "Tesseract OCR");
        map.put("opennlp", "Apache OpenNLP");
        map.put("machine learning", "Machine Learning");
        map.put("nlp", "NLP");
        map.put("c++", "C++");
        map.put("c#", "C#");
        return map;
    }

    private record EducationMatch(String label, int tier) {
    }
}
