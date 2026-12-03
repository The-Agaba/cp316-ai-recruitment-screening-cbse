package com.udom.cp316.recruitment.component.adapter;

import com.udom.cp316.recruitment.component.api.SkillExtractionComponent;
import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.component.model.JobCriteria;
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
 * behind SkillExtractionComponent, supporting multi-domain dictionaries, dynamic job-criteria
 * term matching across any industry, contextual evidence verification, and link extraction.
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
    private static final Pattern URL_PATTERN = Pattern.compile(
            "(https?://[\\w\\-._~:/?#\\[\\]@!$&'()*+,;=%]+|(?:github\\.com|linkedin\\.com|gitlab\\.com|credly\\.com)/[\\w\\-._~/%]+)",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern SKILL_LIST_PREFIX = Pattern.compile(
            "^(?:skills?|technical skills|core skills|core competencies|competencies|areas of expertise|expertise|core stack|technologies|tech stack|tools|tools & software|stack|frontend(?: & ui)?|backend(?: & ops)?|data(?: & cloud| & ai)?|cloud(?: & engineering)?|systems?|security(?: & systems)?|devops|devsecops|mobile(?: & web)?|languages(?: & frameworks)?|analytics|integration|tooling|finance & accounting|clinical skills|operations|management|teaching)\\s*:",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern EVIDENCE_VERB_PATTERN = Pattern.compile(
            "\\b(?:built|designed|developed|led|engineered|implemented|deployed|delivered|managed|automated|maintained|created|architected|configured|migrated|integrated|tested|analyzed|administered|hardened|shipped|worked|audited|reconciled|prepared|supervised|coordinated|treated|diagnosed|taught|trained|mentored|negotiated|procured|budgeted|forecasted|facilitated|oversaw|inspected|planned|executed|documented)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final List<String> SKILL_DICTIONARY_ENTRIES = List.of(
            "java", "spring boot", "spring security", "spring", "hibernate", "jpa",
            "python", "fastapi", "django", "flask", "javascript", "typescript",
            "react", "angular", "vue", "node.js", "express", "html", "css",
            "bootstrap", "tailwind", "sql", "postgresql", "mysql", "mongodb", "redis",
            "docker", "kubernetes", "aws", "azure", "gcp", "terraform", "jenkins",
            "git", "github", "gitlab", "ci/cd", "devops", "linux", "rest", "microservices",
            "junit", "maven", "gradle", "pdfbox", "tesseract", "opennlp", "machine learning",
            "nlp", "spark", "networking",
            // Cross-industry & general professional competencies
            "project management", "agile", "scrum", "financial modeling", "accounting",
            "auditing", "budgeting", "ifrs", "excel", "power bi", "data analysis",
            "crm", "sales", "procurement", "supply chain", "logistics",
            "hr management", "recruitment", "customer service", "risk management",
            "compliance", "ui/ux", "figma", "autocad", "clinical care",
            "curriculum design", "communication"
    );

    private static final Map<String, String> SKILL_DISPLAY_NAMES = createSkillDisplayMap();

    private static final List<String> CERTIFICATION_ENTRIES = List.of(
            "aws certified solutions architect", "aws certified developer", "aws certified machine learning",
            "aws certified", "oracle certified professional", "oracle certified",
            "certified kubernetes administrator", "cka", "ckad", "azure fundamentals", "azure administrator",
            "google cloud certified", "google associate android developer", "tensorflow developer",
            "comptia security+", "comptia network+", "cissp", "ccna", "pmp", "scrum master", "psm", "togaf",
            "linux foundation certified system administrator",
            // General / Business / Healthcare / Operations certifications
            "cpa", "acca", "cfa", "shrm-cp", "phr", "prince2", "itil",
            "lean six sigma", "nebosh", "registered nurse"
    );

    private final DictionaryNameFinder skillNameFinder;
    private final DictionaryNameFinder certificationNameFinder;

    public OpenNlpSkillExtractorAdapter() {
        this.skillNameFinder = new DictionaryNameFinder(buildDictionary(SKILL_DICTIONARY_ENTRIES), "SKILL");
        this.certificationNameFinder = new DictionaryNameFinder(buildDictionary(CERTIFICATION_ENTRIES), "CERTIFICATION");
    }

    @Override
    public ExtractedCandidateSignals extractSignals(String rawText) {
        return extractSignals(rawText, null);
    }

    @Override
    public ExtractedCandidateSignals extractSignals(String rawText, JobCriteria criteria) {
        if (rawText == null || rawText.trim().length() < 20) {
            throw new MissingResumeDataException(
                    "Resume text is empty or too short (< 20 characters) for NLP feature extraction.");
        }

        String normalized = rawText.replaceAll("\\s+", " ").trim();
        String lower = normalized.toLowerCase(Locale.ROOT);

        Map<String, String> dynamicSkills = collectDynamicTerms(criteria == null ? null : criteria.requiredSkills());
        dynamicSkills.putAll(collectDynamicTerms(criteria == null ? null : criteria.preferredSkills()));
        Map<String, String> dynamicCerts = collectDynamicTerms(criteria == null ? null : criteria.preferredCertifications());

        Set<String> extractedSkills = extractSkillSet(lower, dynamicSkills);
        Set<String> certifications = extractCertificationSet(lower, dynamicCerts);

        if (extractedSkills.isEmpty() && lower.length() < 40) {
            throw new MissingResumeDataException(
                    "Unable to identify recognizable skills or qualifications in the uploaded resume.");
        }

        // Partition resume lines into narrative context vs. bare skill-list blocks
        ContextSplit split = splitNarrativeVsSkillList(rawText);
        Set<String> narrativeSkills = split.narrativeText().isBlank()
                ? Set.of()
                : extractSkillSet(split.narrativeText().toLowerCase(Locale.ROOT), dynamicSkills);

        List<String> evidenceBacked = new ArrayList<>();
        List<String> claimedOnly = new ArrayList<>();
        for (String skill : extractedSkills) {
            if (narrativeSkills.contains(skill)) {
                evidenceBacked.add(skill);
            } else {
                claimedOnly.add(skill);
            }
        }

        int maxRepetitions = detectMaxSkillRepetitions(lower, extractedSkills);
        VerificationAssessment assessment = assessVerificationRisk(
                extractedSkills.size(), evidenceBacked.size(), claimedOnly.size(), maxRepetitions);

        List<String> evidenceLinks = extractEvidenceLinks(rawText);
        EducationMatch education = detectEducation(lower);
        double yearsExp = detectYearsOfExperience(lower);

        String structuredPreview = buildStructuredPreview(
                normalized,
                extractedSkills,
                education.label(),
                certifications,
                yearsExp,
                evidenceBacked,
                claimedOnly,
                evidenceLinks,
                assessment.risk()
        );

        return new ExtractedCandidateSignals(
                new ArrayList<>(extractedSkills),
                education.label(),
                education.tier(),
                new ArrayList<>(certifications),
                yearsExp,
                structuredPreview,
                evidenceBacked,
                claimedOnly,
                evidenceLinks,
                assessment.risk(),
                assessment.note()
        );
    }

    private Map<String, String> collectDynamicTerms(List<String> terms) {
        Map<String, String> collected = new LinkedHashMap<>();
        if (terms == null) {
            return collected;
        }
        for (String term : terms) {
            if (term != null && !term.isBlank()) {
                String clean = term.trim();
                collected.putIfAbsent(clean.toLowerCase(Locale.ROOT), clean);
            }
        }
        return collected;
    }

    private Set<String> extractSkillSet(String lowerText, Map<String, String> dynamicSkills) {
        Set<String> skills = extractDictionaryTerms(
                lowerText,
                skillNameFinder,
                "JOB_SKILL",
                dynamicSkills,
                SKILL_DISPLAY_NAMES,
                List.of("c++", "c#", "node.js", "ci/cd", "spring boot", "spring security", "machine learning", "ui/ux")
        );
        return skills;
    }

    private Set<String> extractCertificationSet(String lowerText, Map<String, String> dynamicCerts) {
        return extractDictionaryTerms(
                lowerText,
                certificationNameFinder,
                "JOB_CERT",
                dynamicCerts,
                Map.of(),
                List.of("comptia security+", "comptia network+", "shrm-cp")
        );
    }

    private Set<String> extractDictionaryTerms(
            String lowerText,
            DictionaryNameFinder baseFinder,
            String dynamicType,
            Map<String, String> dynamicTerms,
            Map<String, String> displayOverrides,
            List<String> specialTokens
    ) {
        String[] tokens = SimpleTokenizer.INSTANCE.tokenize(lowerText);
        Set<String> matched = new LinkedHashSet<>();

        synchronized (baseFinder) {
            for (Span span : baseFinder.find(tokens)) {
                String phrase = joinSpan(tokens, span)
                        .replace(" / ", "/")
                        .replace(" . ", ".");
                matched.add(displayOverrides.getOrDefault(phrase, capitalizePhrase(phrase)));
            }
            baseFinder.clearAdaptiveData();
        }

        for (String special : specialTokens) {
            if (containsBoundaryTerm(lowerText, special)) {
                matched.add(displayOverrides.getOrDefault(special, capitalizePhrase(special)));
            }
        }

        if (dynamicTerms != null && !dynamicTerms.isEmpty()) {
            DictionaryNameFinder dynamicFinder = new DictionaryNameFinder(
                    buildDictionary(new ArrayList<>(dynamicTerms.keySet())), dynamicType);
            for (Span span : dynamicFinder.find(tokens)) {
                String phrase = joinSpan(tokens, span)
                        .replace(" / ", "/")
                        .replace(" . ", ".")
                        .replace(" & ", "&");
                String label = dynamicTerms.getOrDefault(phrase,
                        displayOverrides.getOrDefault(phrase, capitalizePhrase(phrase)));
                matched.add(label);
            }
            // Also catch punctuated / slash / ampersand phrases such as "P&L", "B2B", "UI/UX", "Six Sigma"
            for (Map.Entry<String, String> entry : dynamicTerms.entrySet()) {
                if (containsBoundaryTerm(lowerText, entry.getKey())) {
                    String label = displayOverrides.getOrDefault(entry.getKey(), entry.getValue());
                    matched.add(label);
                }
            }
        }
        return matched;
    }

    private boolean containsBoundaryTerm(String lowerText, String lowerTerm) {
        if (lowerTerm == null || lowerTerm.isBlank()) {
            return false;
        }
        Pattern boundary = Pattern.compile("(?<![a-z0-9])" + Pattern.quote(lowerTerm) + "(?![a-z0-9])");
        return boundary.matcher(lowerText).find();
    }

    private ContextSplit splitNarrativeVsSkillList(String rawText) {
        String[] lines = rawText.replace("\r", "").split("\n");
        StringBuilder narrative = new StringBuilder();
        StringBuilder skillList = new StringBuilder();
        boolean inSkillsSection = false;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                continue;
            }
            String upper = line.toUpperCase(Locale.ROOT);
            if (upper.equals("TECHNICAL SKILLS") || upper.equals("SKILLS") || upper.equals("CORE SKILLS")
                    || upper.equals("CORE COMPETENCIES") || upper.equals("COMPETENCIES")
                    || upper.equals("KEY SKILLS")) {
                inSkillsSection = true;
                continue;
            }
            if (upper.startsWith("EXPERIENCE") || upper.startsWith("WORK HISTORY")
                    || upper.startsWith("CLINICAL EXPERIENCE") || upper.startsWith("TEACHING EXPERIENCE")
                    || upper.startsWith("PROJECTS") || upper.startsWith("RECENT SYSTEM")
                    || upper.startsWith("SUMMARY") || upper.startsWith("PROFESSIONAL SUMMARY")
                    || upper.startsWith("EDUCATION") || upper.startsWith("CERTIFICATIONS")) {
                inSkillsSection = false;
            }

            boolean hasVerb = EVIDENCE_VERB_PATTERN.matcher(line).find();
            boolean looksLikeBareList = SKILL_LIST_PREFIX.matcher(line).find()
                    || (inSkillsSection && !hasVerb);

            if (looksLikeBareList) {
                skillList.append(line).append('\n');
            } else {
                narrative.append(line).append('\n');
            }
        }
        return new ContextSplit(narrative.toString().trim(), skillList.toString().trim());
    }

    private int detectMaxSkillRepetitions(String lowerText, Set<String> extractedSkills) {
        int maxCount = 0;
        for (String skill : extractedSkills) {
            String needle = skill.toLowerCase(Locale.ROOT).trim();
            if (needle.length() < 3 || "rest apis".equals(needle)) {
                continue;
            }
            Pattern p = Pattern.compile("(?<![a-z0-9])" + Pattern.quote(needle) + "(?![a-z0-9])", Pattern.CASE_INSENSITIVE);
            Matcher m = p.matcher(lowerText);
            int count = 0;
            while (m.find()) {
                count++;
            }
            maxCount = Math.max(maxCount, count);
        }
        return maxCount;
    }

    private VerificationAssessment assessVerificationRisk(
            int totalSkills,
            int backedCount,
            int claimedOnlyCount,
            int maxRepetitions
    ) {
        if (totalSkills == 0) {
            return new VerificationAssessment("LOW", "No domain skills extracted for context check.");
        }
        double backedRatio = (double) backedCount / totalSkills;
        if (maxRepetitions >= 5 || (claimedOnlyCount >= 4 && backedRatio < 0.25)) {
            String reason = maxRepetitions >= 5
                    ? "Repeated keyword stuffing detected (skill repeated " + maxRepetitions + "x) with "
                    + backedCount + "/" + totalSkills + " skills backed by work/project descriptions."
                    : claimedOnlyCount + " of " + totalSkills
                    + " claimed skills appear only in a skills list with little experience context.";
            return new VerificationAssessment("HIGH", reason);
        }
        if (claimedOnlyCount >= 2 && backedRatio < 0.5) {
            return new VerificationAssessment(
                    "MEDIUM",
                    backedCount + "/" + totalSkills + " skills verified in experience/projects; "
                            + claimedOnlyCount + " listed without project context."
            );
        }
        return new VerificationAssessment(
                "LOW",
                backedCount + "/" + totalSkills + " skills corroborated in resume experience or project context."
        );
    }

    private List<String> extractEvidenceLinks(String rawText) {
        Set<String> links = new LinkedHashSet<>();
        Matcher matcher = URL_PATTERN.matcher(rawText);
        while (matcher.find()) {
            String candidate = matcher.group(1).replaceAll("[.,;)]+$", "");
            if (!candidate.toLowerCase(Locale.ROOT).startsWith("http")) {
                candidate = "https://" + candidate;
            }
            links.add(candidate);
        }
        return new ArrayList<>(links);
    }

    private String buildStructuredPreview(
            String normalized,
            Set<String> skills,
            String educationLabel,
            Set<String> certifications,
            double yearsExp,
            List<String> backed,
            List<String> claimedOnly,
            List<String> links,
            String risk
    ) {
        StringBuilder sb = new StringBuilder();
        String skillsText = skills.isEmpty() ? "Not specified" : String.join(", ", skills);
        String certsText = certifications.isEmpty() ? "None detected" : String.join(", ", certifications);
        String expText = yearsExp > 0 ? String.format(Locale.ROOT, "%.1f years detected", yearsExp) : "Entry level";

        String headline = normalized.length() > 110
                ? trimAtWordBoundary(normalized, 110)
                : normalized;

        String summaryBody = trimAtWordBoundary(normalized, 460);

        sb.append("Headline: ").append(headline).append('\n');
        sb.append("Key Skills: ").append(skillsText).append('\n');
        sb.append("Skill Verification: ").append(backed.size()).append(" context-backed, ")
                .append(claimedOnly.size()).append(" claimed-only (Risk: ").append(risk).append(")").append('\n');
        sb.append("Experience: ").append(expText).append('\n');
        sb.append("Education: ").append(educationLabel).append('\n');
        sb.append("Certifications: ").append(certsText).append('\n');
        if (!links.isEmpty()) {
            sb.append("Evidence Links: ").append(String.join(", ", links)).append('\n');
        }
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
        if (containsAnyBoundary(lowerText, "ph.d", "phd", "doctor of philosophy", "doctorate", "md", "mbbs")) {
            return new EducationMatch("PhD / Doctorate", 4);
        }
        if (containsAnyBoundary(lowerText, "m.sc", "msc", "master of science", "master of engineering",
                "master of arts", "master of business administration", "m.a", "m.ed", "ll.m", "llm",
                "masters", "mba", "m.tech")) {
            return new EducationMatch("Master's Degree", 3);
        }
        if (containsAnyBoundary(lowerText, "b.sc", "bsc", "bachelor of science", "bachelor of engineering",
                "bachelor of arts", "bachelor of commerce", "bachelor of education",
                "b.a", "b.com", "b.ed", "ll.b", "llb", "bachelor", "b.tech", "b.eng")) {
            return new EducationMatch("Bachelor's Degree", 2);
        }
        if (containsAnyBoundary(lowerText, "diploma", "associate degree", "higher national diploma", "hnd")) {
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

    private boolean containsAnyBoundary(String text, String... needles) {
        for (String needle : needles) {
            if (containsBoundaryTerm(text, needle)) {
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
        map.put("spark", "Spark");
        map.put("networking", "Networking");
        map.put("c++", "C++");
        map.put("c#", "C#");
        map.put("project management", "Project Management");
        map.put("agile", "Agile");
        map.put("scrum", "Scrum");
        map.put("financial modeling", "Financial Modeling");
        map.put("accounting", "Accounting");
        map.put("auditing", "Auditing");
        map.put("budgeting", "Budgeting");
        map.put("ifrs", "IFRS");
        map.put("excel", "Excel");
        map.put("power bi", "Power BI");
        map.put("data analysis", "Data Analysis");
        map.put("crm", "CRM");
        map.put("sales", "Sales");
        map.put("procurement", "Procurement");
        map.put("supply chain", "Supply Chain");
        map.put("logistics", "Logistics");
        map.put("hr management", "HR Management");
        map.put("recruitment", "Recruitment");
        map.put("customer service", "Customer Service");
        map.put("risk management", "Risk Management");
        map.put("compliance", "Compliance");
        map.put("ui/ux", "UI/UX");
        map.put("figma", "Figma");
        map.put("autocad", "AutoCAD");
        map.put("clinical care", "Clinical Care");
        map.put("curriculum design", "Curriculum Design");
        map.put("communication", "Communication");
        return map;
    }

    private record EducationMatch(String label, int tier) {
    }

    private record ContextSplit(String narrativeText, String skillListText) {
    }

    private record VerificationAssessment(String risk, String note) {
    }
}
