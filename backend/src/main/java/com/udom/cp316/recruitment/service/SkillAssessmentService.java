package com.udom.cp316.recruitment.service;

import com.udom.cp316.recruitment.dto.ApplicationDtos.ApplicationResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizPaperResponse;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizQuestionDto;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizQuestionFeedback;
import com.udom.cp316.recruitment.dto.ApplicationDtos.QuizResultResponse;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Generates and server-grades concise 5-question role-specific Skill Verification quizzes
 * to confirm candidates possess the skills claimed in their resume.
 */
@Service
public class SkillAssessmentService {

    private static final int MAX_QUESTIONS = 5;

    private final CandidateApplicationRepository applicationRepository;

    private record BankQuestion(
            String id,
            List<String> tags,
            String skillLabel,
            String prompt,
            List<String> options,
            int correctIndex,
            String explanation
    ) {
    }

    private static final List<BankQuestion> QUESTION_BANK = List.of(
            new BankQuestion("java-1", List.of("java"), "Java",
                    "In Java, which modifier prevents a method from being overridden in a subclass?",
                    List.of("static", "final", "volatile", "transient"), 1,
                    "'final' prevents method overriding, whereas 'static' belongs to the class and 'volatile'/'transient' relate to concurrency and serialization."),
            new BankQuestion("java-2", List.of("java"), "Java",
                    "Which Java collection guarantees O(1) average lookup without allowing duplicate keys?",
                    List.of("ArrayList", "LinkedList", "HashMap", "PriorityQueue"), 2,
                    "HashMap indexes keys by hash bucket for O(1) average lookup and enforces unique keys."),
            new BankQuestion("spring-1", List.of("spring boot", "spring"), "Spring Boot",
                    "Which annotation marks a Spring bean that translates unhandled exceptions across all @RestController classes?",
                    List.of("@ComponentScan", "@RestControllerAdvice", "@Transactional", "@EnableWebMvc"), 1,
                    "@RestControllerAdvice combines @ControllerAdvice and @ResponseBody for centralized REST exception handling."),
            new BankQuestion("spring-sec-1", List.of("spring security"), "Spring Security",
                    "In a stateless REST API secured with JWT, which SessionCreationPolicy should be configured?",
                    List.of("ALWAYS", "IF_REQUIRED", "NEVER", "STATELESS"), 3,
                    "SessionCreationPolicy.STATELESS ensures Spring Security never creates or uses an HttpSession."),
            new BankQuestion("sql-1", List.of("postgresql", "sql", "mysql"), "PostgreSQL / SQL",
                    "Which SQL clause filters grouped aggregate rows (such as COUNT(*) > 2) after GROUP BY executes?",
                    List.of("WHERE", "HAVING", "ORDER BY", "DISTINCT"), 1,
                    "WHERE filters individual rows before grouping; HAVING filters grouped aggregate results."),
            new BankQuestion("sql-2", List.of("postgresql", "sql"), "PostgreSQL / SQL",
                    "What is the primary purpose of adding a B-tree index on a frequently queried foreign key column?",
                    List.of("Compress JSON columns", "Speed up JOIN and WHERE lookups", "Replace primary keys", "Disable ACID commits"), 1,
                    "B-tree indexes let the query planner locate matching rows without scanning the entire table."),
            new BankQuestion("docker-1", List.of("docker"), "Docker",
                    "What is the difference between COPY and ADD in a standard multi-stage Dockerfile?",
                    List.of("COPY supports only local files/directories and is preferred for clarity", "ADD runs shell commands at runtime", "COPY pushes the image to a registry", "They are identical aliases"), 0,
                    "COPY performs predictable local file copying, while ADD adds tar auto-extraction and remote URL fetching."),
            new BankQuestion("k8s-1", List.of("kubernetes"), "Kubernetes",
                    "Which Kubernetes resource ensures a specified number of identical Pod replicas stay running at all times?",
                    List.of("ConfigMap", "Ingress", "Deployment", "Secret"), 2,
                    "A Deployment manages a ReplicaSet to maintain the desired Pod replica count and handle rolling updates."),
            new BankQuestion("aws-1", List.of("aws"), "AWS",
                    "Which AWS service provides object storage with durability designed for 99.999999999% (11 nines)?",
                    List.of("Amazon EC2", "Amazon S3", "AWS Lambda", "Amazon SQS"), 1,
                    "Amazon S3 stores objects redundantly across multiple Availability Zones for 11-nines durability."),
            new BankQuestion("tf-1", List.of("terraform"), "Terraform",
                    "Which Terraform command previews infrastructure creations, updates, or deletions before applying changes?",
                    List.of("terraform init", "terraform plan", "terraform fmt", "terraform import"), 1,
                    "'terraform plan' generates an execution plan comparing configuration to current state without mutating resources."),
            new BankQuestion("linux-1", List.of("linux"), "Linux",
                    "Which command displays real-time listening TCP/UDP sockets and process ownership on modern Linux?",
                    List.of("df -h", "ss -tulpn", "chmod 755", "tar -tzf"), 1,
                    "'ss -tulpn' lists listening TCP and UDP sockets along with numeric ports and PIDs."),
            new BankQuestion("cicd-1", List.of("ci/cd", "jenkins", "git"), "CI/CD",
                    "What is the main goal of running automated unit and integration tests inside a CI pipeline?",
                    List.of("Replace production logging", "Catch regressions before changes are merged or deployed", "Encrypt database backups", "Eliminate pull requests"), 1,
                    "Continuous Integration validates every commit automatically to detect build or test failures early."),
            new BankQuestion("react-1", List.of("react"), "React",
                    "Why is passing a clean Dependency Array to React useEffect(..., [id]) important?",
                    List.of("To compile JSX faster", "To re-run side effects only when 'id' changes and avoid infinite loops", "To bypass StrictMode", "To write directly to localStorage"), 1,
                    "React compares dependencies by Object.is so the effect runs when 'id' changes rather than on every render."),
            new BankQuestion("ts-1", List.of("typescript", "javascript"), "TypeScript",
                    "In TypeScript, what distinguishes 'unknown' from 'any'?",
                    List.of("'unknown' allows arbitrary method calls without checks", "'unknown' requires type narrowing before operations, keeping type safety", "'any' throws at compile time on numbers", "They behave identically in strict mode"), 1,
                    "TypeScript forces runtime narrowing before operating on an 'unknown' value, unlike 'any'."),
            new BankQuestion("web-1", List.of("html", "css", "bootstrap", "tailwind"), "HTML & CSS",
                    "Which CSS property creates a responsive multi-column grid that automatically wraps items cleanly?",
                    List.of("grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))", "position: static", "z-index: 999", "float: inherit"), 0,
                    "repeat(auto-fit, minmax(...)) fits as many flexible tracks as viewport width allows."),
            new BankQuestion("rest-1", List.of("rest apis", "rest", "microservices"), "REST APIs",
                    "Which HTTP status code best represents a DELETE conflict when child foreign-key records still reference a resource?",
                    List.of("200 OK", "401 Unauthorized", "409 Conflict", "302 Found"), 2,
                    "409 Conflict indicates the request cannot complete due to conflicting current state on the target resource."),
            new BankQuestion("python-1", List.of("python", "fastapi", "django"), "Python",
                    "Which Python feature cleanly guarantees file handles or database connections close even when exceptions occur?",
                    List.of("lambda expressions", "Context managers using 'with'", "global variables", "list comprehensions"), 1,
                    "The 'with' statement invokes __enter__ and __exit__ automatically when leaving the block."),
            new BankQuestion("ml-1", List.of("machine learning", "nlp", "opennlp"), "Machine Learning & NLP",
                    "What is the primary goal of splitting labeled data into separate training and held-out validation sets?",
                    List.of("Increase training latency", "Measure generalization on unseen data and detect overfitting", "Reduce RAM size", "Disable feature scaling"), 1,
                    "Evaluating on held-out data checks whether a model generalizes beyond memorized training samples."),
            new BankQuestion("net-1", List.of("networking", "cybersecurity"), "Networking & Security",
                    "Why should APIs never trust unverified client-supplied email fields after JWT login?",
                    List.of("A client could spoof another user's email without server-side ownership enforcement", "JWT removes TLS", "Email headers break JSON", "BCrypt hashes need emails"), 0,
                    "The server must derive identity from the verified JWT principal rather than mutable client parameters."),
            new BankQuestion("git-1", List.of("git", "github"), "Git",
                    "Which Git command safely inspects staged and unstaged changes without modifying history?",
                    List.of("git push --force", "git reset --hard", "git diff", "git rebase -i"), 2,
                    "'git diff' reads differences cleanly without altering commits or the working tree.")
    );

    public SkillAssessmentService(CandidateApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    public QuizPaperResponse getQuizForApplication(Long appId, String requesterEmail, boolean isRecruiter) {
        CandidateApplication app = loadAuthorizedApplication(appId, requesterEmail, isRecruiter);
        List<BankQuestion> selected = selectQuestionsForJob(app);

        List<QuizQuestionDto> dtos = selected.stream()
                .map(q -> new QuizQuestionDto(q.id(), q.skillLabel(), q.prompt(), q.options()))
                .toList();

        return new QuizPaperResponse(
                app.getId(),
                app.getJob().getTitle(),
                app.getQuizCompletedAt() != null,
                app.getQuizScore(),
                app.getQuizCorrectCount(),
                app.getQuizTotalQuestions(),
                dtos
        );
    }

    public QuizResultResponse submitQuiz(
            Long appId,
            Map<String, Integer> answers,
            String requesterEmail,
            boolean isRecruiter
    ) {
        CandidateApplication app = loadAuthorizedApplication(appId, requesterEmail, isRecruiter);
        List<BankQuestion> selected = selectQuestionsForJob(app);
        Map<String, Integer> safeAnswers = answers == null ? Map.of() : answers;

        int correctCount = 0;
        List<QuizQuestionFeedback> feedback = new ArrayList<>();
        for (BankQuestion q : selected) {
            Integer chosen = safeAnswers.get(q.id());
            boolean isCorrect = chosen != null && chosen == q.correctIndex();
            if (isCorrect) {
                correctCount++;
            }
            feedback.add(new QuizQuestionFeedback(q.id(), q.skillLabel(), isCorrect, q.explanation()));
        }

        int total = selected.size();
        double score = total == 0 ? 0.0 : Math.round(((double) correctCount / total) * 1000.0) / 10.0;

        app.setQuizScore(score);
        app.setQuizCorrectCount(correctCount);
        app.setQuizTotalQuestions(total);
        app.setQuizCompletedAt(Instant.now());
        CandidateApplication saved = applicationRepository.save(app);

        return new QuizResultResponse(score, correctCount, total, feedback, ApplicationResponse.from(saved));
    }

    private CandidateApplication loadAuthorizedApplication(Long appId, String requesterEmail, boolean isRecruiter) {
        CandidateApplication app = applicationRepository.findById(appId)
                .orElseThrow(() -> new IllegalArgumentException("Application not found with ID: " + appId));
        if (!isRecruiter && !app.getCandidateEmail().equalsIgnoreCase(requesterEmail)) {
            throw new AccessDeniedException("Candidates may only take skill checks for their own applications.");
        }
        return app;
    }

    private List<BankQuestion> selectQuestionsForJob(CandidateApplication app) {
        Set<String> jobTokens = new LinkedHashSet<>();
        String combined = (app.getJob().getRequiredSkills() + "," + app.getJob().getPreferredSkills()
                + "," + app.getExtractedSkills()).toLowerCase(Locale.ROOT);
        Arrays.stream(combined.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .forEach(jobTokens::add);

        List<BankQuestion> matched = new ArrayList<>();
        for (BankQuestion q : QUESTION_BANK) {
            boolean fits = q.tags().stream().anyMatch(tag ->
                    jobTokens.stream().anyMatch(jt -> jt.contains(tag) || tag.contains(jt)));
            if (fits) {
                matched.add(q);
            }
        }
        for (BankQuestion q : QUESTION_BANK) {
            if (matched.size() >= MAX_QUESTIONS) {
                break;
            }
            if (!matched.contains(q)) {
                matched.add(q);
            }
        }
        return matched.subList(0, Math.min(MAX_QUESTIONS, matched.size()));
    }
}
