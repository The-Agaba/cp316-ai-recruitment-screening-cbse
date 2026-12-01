# Technical Report

> **Readable Markdown Edition** | [Download Official PDF Version](01_Technical_Report.pdf) | [Back to Project README](../README.md)

---

## Visual Architecture Diagrams

![UML 2.x Component Diagram](assets/uml-component-diagram.png)

![Component Interaction Sequence Diagram](assets/component-sequence-diagram.png)

---

## 1. System Identification and Requirements Analysis (Task 1)

### 1.1 Real-World Problem Statement

Human resource teams and university recruitment panels receive large volumes of candidate resumes in heterogeneous PDF formats, including both digitally authored PDFs and image-based scanned documents. Manual screening is slow, error-prone, inconsistent across reviewers, and lacks transparent auditability when ranking applicants or notifying candidates of screening outcomes. Developing PDF parsers, optical character recognition (OCR) engines, natural language processing (NLP) tokenizers, authentication frameworks, and SMTP mail clients from scratch would drastically inflate cost, schedule risk, and defect rates.

Following the Component-Based Software Engineering (CBSE) methodology covered in CP 316, Group 5 designed and implemented the AI-Assisted Recruitment Screening System by composing six mature, publicly available open-source software components with an original custom Candidate Ranking Engine and explicit CBSE interface adapters built on Spring Boot 3 (Java 21) and React 19 (TypeScript + Bootstrap 5).

### 1.2 Functional and Non-Functional Requirements

| ID | Category | Requirement Specification |
| --- | --- | --- |
| FR-1 | Functional | Role-based authentication and registration (RECRUITER and CANDIDATE) using JWT tokens. |
| FR-2 | Functional | Job posting management with required skills, preferred skills, experience, education, and certifications. |
| FR-3 | Functional | PDF resume ingestion with automatic Apache PDFBox text extraction and Tesseract OCR fallback for scanned PDFs. |
| FR-4 | Functional | NLP-driven extraction of skills, education tier, certifications, and years of experience via Apache OpenNLP. |
| FR-5 | Functional | Multi-factor candidate scoring (0-100), ranked leaderboard search/filtering, and score breakdown visualization. |
| FR-6 | Functional | Automated SMTP email notifications on candidate shortlisting/rejection plus live component trace reporting. |
| NFR-1 | Non-Functional | Modularity & Loose Coupling: All reused components sit behind Java Provides/Requires adapter interfaces. |
| NFR-2 | Non-Functional | Reliability & Fault Tolerance: Component failures throw typed ComponentExceptions with graceful SMTP degradation. |
| NFR-3 | Non-Functional | Security & License Compliance: BCrypt hashing, stateless JWT RBAC, and permissive Apache-2.0/MIT licenses. |
| NFR-4 | Non-Functional | Portability: Runs zero-config locally (H2 MODE=PostgreSQL + GreenMail) and with PostgreSQL 16 via Docker. |

### 1.3 Major Components: Reused vs. Newly Developed

Reused components handle infrastructure, document parsing, OCR, NLP, security, SMTP delivery, and UI styling: Apache PDFBox, Tesseract OCR (via Tess4J), Apache OpenNLP, Spring Security, Spring Mail, and Bootstrap 5 (supported by Spring Data JPA and PostgreSQL/H2). Newly developed components owned by Group 5 provide the domain-specific CandidateRankingEngine, pure CBSE Provides/Requires interfaces and adapter glue code, ResumeScreeningOrchestrator, and the production TalentScreen React UI (hero authentication with image carousel, Recruiter Dashboard, and isolated Candidate Portal).

## 2. Identification and Selection of Reusable Components (Task 2)

### 2.1 Catalogue of Evaluated and Selected Reused Components

| Component | Repository & Registry | Functionality | Platform / Lang | License | Version |
| --- | --- | --- | --- | --- | --- |
| Apache PDFBox | github.com/apache/pdfbox (Maven Central) | PDF text extraction & 220 DPI page rendering | Java 21 / JVM | Apache-2.0 | 3.0.3 |
| Tesseract OCR (Tess4J) | github.com/tesseract-ocr/tesseract & github.com/nguyenq/tess4j | OCR text recovery from scanned image PDFs | C++ / Java JNI | Apache-2.0 | 5.x / 5.13.0 |
| Apache OpenNLP | github.com/apache/opennlp (Maven Central) | SimpleTokenizer & DictionaryNameFinder NLP extraction | Java 21 / JVM | Apache-2.0 | 2.5.1 |
| Spring Security | github.com/spring-projects/spring-security | Authentication, BCrypt, JWT filter & RBAC | Java 21 / Spring | Apache-2.0 | 6.4.x |
| Spring Mail | github.com/spring-projects/spring-boot | Jakarta Mail SMTP notification transport | Java 21 / Spring | Apache-2.0 | 3.4.3 |
| Bootstrap 5 | github.com/twbs/bootstrap (npm) | Responsive UI grid, cards, tables, modals & alerts | TypeScript / React | MIT | 5.3.9 |

### 2.2 Component Selection Criteria and Weighted Evaluation

Candidate components from Maven Central and npm were scored on a 1-5 scale across four CBSE criteria: Compatibility (30% - Java 21 / Spring Boot 3.4.3 / React 19 support), Reusability (25% - clean API encapsulation), Reliability (25% - community adoption and release maturity), and Maintainability (20% - documentation and permissive licensing). Alternative candidates considered included Apache Tika (rejected as heavier wrapper bundling transitive parsers), Stanford CoreNLP (rejected due to >400 MB model footprint), and Tailwind CSS (rejected in favor of Bootstrap 5 + React-Bootstrap).

| Selected Component | Compatibility (30%) | Reusability (25%) | Reliability (25%) | Maintainability (20%) | Weighted Score |
| --- | --- | --- | --- | --- | --- |
| Apache PDFBox 3.0.3 | 5.0 | 4.8 | 5.0 | 4.8 | 4.91 / 5.00 |
| Tesseract OCR (Tess4J 5.13.0) | 4.2 | 4.6 | 4.8 | 4.4 | 4.49 / 5.00 |
| Apache OpenNLP 2.5.1 | 4.9 | 4.7 | 4.7 | 4.6 | 4.74 / 5.00 |
| Spring Security 6.4.x | 5.0 | 4.9 | 5.0 | 5.0 | 4.98 / 5.00 |
| Spring Mail 3.4.3 | 5.0 | 5.0 | 4.9 | 4.9 | 4.96 / 5.00 |
| Bootstrap 5.3.9 | 5.0 | 5.0 | 5.0 | 4.9 | 4.98 / 5.00 |

## 3. Component-Based System Design (Task 3)

### 3.1 UML 2.x Component Diagram (Provides / Requires Notation)

Figure 1 illustrates the system using UML 2.x component notation from CP 316 Lecture 2: every component exposes a Provides interface (ball o-) and declares explicit Requires dependencies (socket )-), composed through the ResumeScreeningOrchestrator glue layer.

Figure 1: UML 2.x Component Diagram showing reused vs. custom components and ball-and-socket interfaces.

### 3.2 Component Composition Patterns and Interface Contracts

The architecture applies all three Lecture 2 composition styles: (1) Sequential composition from Apache PDFBox -> Tesseract OCR (when embedded text < 30 chars) -> Apache OpenNLP; (2) Hierarchical composition where the orchestrator invokes CandidateRankingComponent and JPA persistence directly; and (3) Additive composition attaching Spring Mail notifications as an isolated post-scoring capability.

| Interface Name | Provider Component | Consumer Component | Exchanged Data / Protocol |
| --- | --- | --- | --- |
| PdfTextExtractorComponent | PdfBoxExtractorAdapter (PDFBox) | ResumeScreeningOrchestrator | byte[] PDF -> PdfExtractionResult / List<BufferedImage> (Java API) |
| OcrEngineComponent | TesseractOcrAdapter (Tess4J) | ResumeScreeningOrchestrator | List<BufferedImage> -> OCR text String (JNI native call) |
| SkillExtractionComponent | OpenNlpSkillExtractorAdapter (OpenNLP) | ResumeScreeningOrchestrator | String rawText -> ExtractedCandidateSignals (Java DTO) |
| CandidateRankingComponent | CandidateRankingEngine (Custom) | ResumeScreeningOrchestrator | JobCriteria + Signals -> RankingResult (Java DTO) |
| EmailNotificationComponent | SpringMailNotificationAdapter (Spring Mail) | ResumeScreeningOrchestrator | Recipient + Score + Status -> SMTP MIME message (SMTP/3025) |
| REST API + JWT | Spring Security + Controllers | React + Bootstrap 5 UI | JSON / multipart/form-data + Bearer JWT (HTTP) |

Figure 2: End-to-end component interaction sequence including OCR fallback and exception paths.

## 4. Component Download, Integration, and Implementation (Task 4)

### 4.1 Component Acquisition and Verification

Backend components were resolved from Maven Central via backend/pom.xml (Spring Boot 3.4.3, Apache PDFBox 3.0.3, Tess4J 5.13.0, Apache OpenNLP 2.5.1, Spring Security 6.4.x, Spring Mail 3.4.3, GreenMail 2.1.2), and official English OCR language data (eng.traineddata, 4,113,088 bytes) was installed from tesseract-ocr/tessdata_fast. Frontend UI components (bootstrap 5.3.9, react-bootstrap 2.10.10, react 19.3.1) were installed from npm.

### 4.2 Custom Component: CandidateRankingEngine

Developed originally by Group 5, CandidateRankingEngine is a deterministic rule-based and NLP-assisted decision-support component (not a trained machine-learning model or autonomous hiring decision maker). It evaluates extracted candidate signals against job criteria using a 100-point rubric: Skills Match (50 points: 42 required + 8 preferred), Years of Experience (25 points, clamped and sanitized against NaN/negative inputs), Education Tier (15 points across Diploma/Bachelor/Master/PhD), and Industry Certifications (10 points). Advisory recommendations (SHORTLIST >= 72, REVIEW 45-71.99, REJECT < 45) always require human recruiter review.

### 4.3 Compatibility, Security, and Integration Challenges Resolved

| Challenge Encountered | Root Cause | CBSE Resolution Implemented |
| --- | --- | --- |
| PDFBox 2.x vs 3.x classpath conflict | Tess4J 5.13.0 pulls transitive PDFBox 2.x jars that clash with PDFBox 3.0.3. | Added explicit Maven <exclusions> for pdfbox, fontbox, and pdfbox-tools inside the tess4j dependency. |
| PDFBox 3.x breaking API change | PDDocument.load(byte[]) was removed in PDFBox 3.0 in favor of Loader.loadPDF(byte[]). | Encapsulated Loader.loadPDF() and Standard14Fonts inside PdfBoxExtractorAdapter so callers remain isolated. |
| Windows Tesseract tessdata discovery | Tess4J requires a local tessdata folder containing eng.traineddata. | Bundled eng.traineddata and added multi-path resolution (./tessdata and ./backend/tessdata) in TesseractOcrAdapter. |
| OpenNLP compound token duplication | SimpleTokenizer splits 'CI/CD' into tokens, producing duplicate 'CI / CD' and 'CI/CD' entries. | Normalized joined token spans in OpenNlpSkillExtractorAdapter so compound skills deduplicate cleanly. |
| RBAC & candidate isolation hardening | Public registration and candidate endpoints needed strict privilege boundaries. | Restricted self-registration to CANDIDATE, enforced authenticated email ownership, and externalized secrets via env vars. |

## 5. Component Testing and Exception Handling (Task 5)

### 5.1 Published Exception Hierarchy and Graceful Degradation

Following Lecture 2 exception principles, adapter components publish typed ComponentException subclasses rather than swallowing failures silently: InvalidResumeFormatException (HTTP 400, Apache PDFBox), OcrProcessingException (HTTP 502, Tesseract OCR), MissingResumeDataException (HTTP 422, Apache OpenNLP), EmailDeliveryException (HTTP 503, Spring Mail), and AuthenticationFailureException (HTTP 401, Spring Security). GlobalExceptionHandler serializes component attribution and partial componentTrace arrays into structured JSON. For additive email notifications, ResumeScreeningOrchestrator applies graceful degradation: if SMTP fails, application state still persists while recording notificationStatus = FAILED and emitting a DEGRADED_FAILURE trace entry.

### 5.2 Automated Unit & Integration Test Execution Summary (18 / 18 Passed)

| Test ID | Test Case Description | Components Verified | Outcome |
| --- | --- | --- | --- |
| TC-01 | Valid recruiter login issues JWT & accesses protected endpoint | Spring Security + JJWT + JPA | PASSED |
| TC-02 | Wrong password returns 401 AUTHENTICATION_FAILURE | Spring Security + GlobalExceptionHandler | PASSED |
| TC-03 | Digital PDF parsed; OCR step marked SKIPPED in trace | PDFBox + OpenNLP + Orchestrator | PASSED |
| TC-04 | Image-only scanned PDF triggers OCR fallback & extracts skills | PDFBox + Tess4J + OpenNLP | PASSED |
| TC-05 | Senior candidate ranked above junior candidate in DB | CandidateRankingEngine + JPA | PASSED |
| TC-06 | Shortlisting delivers real SMTP email to GreenMail | Spring Mail + GreenMail SMTP | PASSED |
| TC-07 | Non-PDF text file triggers InvalidResumeFormatException + trace | PDFBox Adapter + Handler | PASSED |
| TC-08 | Blank PDF triggers MissingResumeDataException (422) | PDFBox + OpenNLP + Handler | PASSED |
| TC-09 | Missing OCR tessdata returns 502 OcrProcessingException + trace | TesseractOcrAdapter + Handler | PASSED |
| TC-10 | Unavailable SMTP relay degrades gracefully; status persists | GreenMail + Spring Mail + JPA | PASSED |
| TC-11 | Public registration blocks RECRUITER (403) and allows CANDIDATE | AuthService + Spring Security | PASSED |
| TC-12 | CANDIDATE blocked from recruiter endpoints (403); demo removed (404) | MethodSecurity + SecurityConfig | PASSED |
| TC-13 | Candidate email ownership enforced; cross-read blocked (403) | ApplicationController + ScreeningService | PASSED |
| TC-14 | Job CRUD (create, update, delete) and 409 conflict on linked job | JobController + JobService + JPA | PASSED |
| TC-15 | Large 8-page digital PDF parsed cleanly within page bounds | PdfBoxExtractorAdapter + OpenNLP | PASSED |
| TC-16 | OpenNLP deduplicates compound skills (CI/CD without CI / CD) | OpenNlpSkillExtractorAdapter | PASSED |
| TC-17 | Corrupt %PDF-1.7 stream rejected cleanly (HTTP 400 + FAILED trace) | PdfBoxExtractorAdapter + Handler | PASSED |
| TC-18 | RankingEngine weights sum 100%, deterministic, NaN/negative clamped | CandidateRankingEngine (Unit) | PASSED |

## 6. Documentation, Verification, and Demonstration Summary (Task 6)

Following final production hardening, all non-user-facing demo/inspector endpoints (/api/demo/**, /api/components/**) and test-only toggles inside adapters were removed, leaving pure standard CBSE adapters, GET /api/health, and a responsive TalentScreen React 19 Progressive Web App (Space Grotesk + JetBrains Mono + Kalam resume preview typography, Light/Dark themes with Twilight Indigo-Amethyst-Teal dark palette and 500ms Aurora transition, and an 11-slide shuffled hero Login page). The /jobs and /open-roles board allows unauthenticated browsing across 6 roles in 5 departments while gating application submission to authenticated candidates. On the Recruiter workspace, Review Uploaded Resumes queries GET /api/applications/review-options?jobId=<id> to list applicants who applied under the selected role along with a dynamic single-file or multi-document resume selector, routing directly to /resumes/<id> Full Resume Reader with live inline PDF rendering and RECRUITER vs CANDIDATE provenance badges ('Added by Recruiter'). PWA installability is powered by manifest.webmanifest (desktop/mobile screenshots + maskable icons), sw.js (network-first cache + offline.html), and a 5-second bottom-right PwaInstallBanner. All 18 JUnit tests pass and live PostgreSQL 18 (recruitdb) verification confirmed RBAC isolation (HTTP 401/403), 12 ranked applications spanning SHORTLISTED/SCREENED/REJECTED, and multi-document retrieval.

Appendix A: Component Installation Evidence (Maven & npm Excerpts)

```text
[INFO] com.udom.cp316:recruitment-screening-system:jar:1.0.0 [INFO] +- org.springframework.boot:spring-boot-starter-web:jar:3.4.3:compile [INFO] |  +- org.springframework.boot:spring-boot-starter:jar:3.4.3:compile [INFO] |  |  +- org.springframework.boot:spring-boot:jar:3.4.3:compile [INFO] |  |  +- org.springframework.boot:spring-boot-autoconfigure:jar:3.4.3:compile [INFO] |  |  +- org.springframework.boot:spring-boot-starter-logging:jar:3.4.3:compile [INFO] |  |  |  +- ch.qos.logback:logback-classic:jar:1.5.16:compile [INFO] |  |  |  |  \- ch.qos.logback:logback-core:jar:1.5.16:compile [INFO] |  |  |  +- org.apache.logging.log4j:log4j-to-slf4j:jar:2.24.3:compile [INFO] |  |  |  |  \- org.apache.logging.log4j:log4j-api:jar:2.24.3:compile [INFO] |  |  |  \- org.slf4j:jul-to-slf4j:jar:2.0.16:compile [INFO] |  |  +- jakarta.annotation:jakarta.annotation-api:jar:2.1.1:compile [INFO] |  |  \- org.yaml:snakeyaml:jar:2.3:compile [INFO] |  +- org.springframework.boot:spring-boot-starter-json:jar:3.4.3:compile [INFO] |  |  +- com.fasterxml.jackson.datatype:jackson-datatype-jdk8:jar:2.18.2:compile [INFO] |  |  +- com.fasterxml.jackson.datatype:jackson-datatype-jsr310:jar:2.18.2:compile [INFO] |  |  \- com.fasterxml.jackson.module:jackson-module-parameter-names:jar:2.18.2:compile [INFO] |  +- org.springframework.boot:spring-boot-starter-tomcat:jar:3.4.3:compile [INFO] |  |  +- org.apache.tomcat.embed:tomcat-embed-core:jar:10.1.36:compile [INFO] |  |  \- org.apache.tomcat.embed:tomcat-embed-websocket:jar:10.1.36:compile [INFO] |  +- org.springframework:spring-web:jar:6.2.3:compile [INFO] |  |  +- org.springframework:spring-beans:jar:6.2.3:compile [INFO] |  |  \- io.micrometer:micrometer-observation:jar:1.14.4:compile [INFO] |  |     \- io.micrometer:micrometer-commons:jar:1.14.4:compile [INFO] |  \- org.springframework:spring-webmvc:jar:6.2.3:compile [INFO] |     +- org.springframework:spring-context:jar:6.2.3:compile [INFO] |     \- org.springframework:spring-expression:jar:6.2.3:compile [INFO] +- org.springframework.boot:spring-boot-starter-validation:jar:3.4.3:compile [INFO] |  +- org.apache.tomcat.embed:tomcat-embed-el:jar:10.1.36:compile [INFO] |  \- org.hibernate.validator:hibernate-validator:jar:8.0.2.Final:compile [INFO] |     +- jakarta.validation:jakarta.validation-api:jar:3.0.2:compile [INFO] |     +- org.jboss.logging:jboss-logging:jar:3.6.1.Final:compile [INFO] |     \- com.fasterxml:classmate:jar:1.7.0:compile [INFO] +- org.springframework.boot:spring-boot-starter-data-jpa:jar:3.4.3:compile [INFO] |  +- org.springframework.boot:spring-boot-starter-jdbc:jar:3.4.3:compile [INFO] |  |  +- com.zaxxer:HikariCP:jar:5.1.0:compile [INFO] |  |  \- org.springframework:spring-jdbc:jar:6.2.3:compile [INFO] |  +- org.hibernate.orm:hibernate-core:jar:6.6.8.Final:compile [INFO] |  |  +- jakarta.persistence:jakarta.persistence-api:jar:3.1.0:compile [INFO] |  |  +- jakarta.transaction:jakarta.transaction-api:jar:2.0.1:compile [INFO] |  |  +- org.hibernate.common:hibernate-commons-annotations:jar:7.0.3.Final:runtime [INFO] |  |  +- io.smallrye:jandex:jar:3.2.0:runtime [INFO] |  |  +- net.bytebuddy:byte-buddy:jar:1.15.11:runtime [INFO] |  |  +- org.glassfish.jaxb:jaxb-runtime:jar:4.0.5:runtime [INFO] |  |  |  \- org.glassfish.jaxb:jaxb-core:jar:4.0.5:runtime [INFO] |  |  |     +- org.glassfish.jaxb:txw2:jar:4.0.5:runtime [INFO] |  |  |     \- com.sun.istack:istack-commons-runtime:jar:4.1.2:runtime [INFO] |  |  +- jakarta.inject:jakarta.inject-api:jar:2.0.1:runtime
```

### npm Registry Check: Frontend npm package verification (npm --prefix frontend ls --depth=0)

```text
recruitment-screening-frontend@1.0.0 C:\Users\colli\Desktop\LECTURES\CP316 - Selected Topics in  SE\project\frontend +-- @types/react-dom@19.3.0 +-- @types/react@19.3.3 +-- @vitejs/plugin-react@4.7.0 +-- axios@1.21.1 +-- bootstrap@5.3.9 +-- lucide-react@0.474.0 +-- react-bootstrap@2.10.10 +-- react-dom@19.3.1 +-- react-router-dom@7.18.7 +-- react@19.3.1 +-- typescript@5.7.3 `-- vite@6.4.6
```

Appendix B: Integration Test Execution Log & Live API Smoke Test

```text
[INFO] [stdout] 2026-12-02T01:56:01.631+03:00  INFO 9208 --- [           main] t.c.s.AnnotationConfigContextLoaderUtils : Could not detect default configuration classes for test class [com.udom.cp316.recruitment.CandidateRankingIntegrationTest]: CandidateRankingIntegrationTest does not declare any static, non-private, non-final, nested classes annotated with @Configuration. [INFO] [stdout] 2026-12-02T01:56:01.637+03:00  INFO 9208 --- [           main] .b.t.c.SpringBootTestContextBootstrapper : Found @SpringBootConfiguration com.udom.cp316.recruitment.RecruitmentApplication for test class com.udom.cp316.recruitment.CandidateRankingIntegrationTest [INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.300 s -- in com.udom.cp316.recruitment.CandidateRankingIntegrationTest [INFO] Running com.udom.cp316.recruitment.EmailNotificationIntegrationTest [INFO] [stdout] 2026-12-02T01:56:01.934+03:00  INFO 9208 --- [           main] t.c.s.AnnotationConfigContextLoaderUtils : Could not detect default configuration classes for test class [com.udom.cp316.recruitment.EmailNotificationIntegrationTest]: EmailNotificationIntegrationTest does not declare any static, non-private, non-final, nested classes annotated with @Configuration. [INFO] [stdout] 2026-12-02T01:56:01.937+03:00  INFO 9208 --- [           main] .b.t.c.SpringBootTestContextBootstrapper : Found @SpringBootConfiguration com.udom.cp316.recruitment.RecruitmentApplication for test class com.udom.cp316.recruitment.EmailNotificationIntegrationTest [INFO] [stdout] 2026-12-02T01:56:02.352+03:00  INFO 9208 --- [/127.0.0.1:9620] c.icegreen.greenmail.user.UserManager    : Created user login grace.neema@example.com for address grace.neema@example.com with password grace.neema@example.com because it didn't exist before. [INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.498 s -- in com.udom.cp316.recruitment.EmailNotificationIntegrationTest [INFO] Running com.udom.cp316.recruitment.ExceptionHandlingIntegrationTest [INFO] [stdout] 2026-12-02T01:56:02.439+03:00  INFO 9208 --- [           main] t.c.s.AnnotationConfigContextLoaderUtils : Could not detect default configuration classes for test class [com.udom.cp316.recruitment.ExceptionHandlingIntegrationTest]: ExceptionHandlingIntegrationTest does not declare any static, non-private, non-final, nested classes annotated with @Configuration. [INFO] [stdout] 2026-12-02T01:56:02.443+03:00  INFO 9208 --- [           main] .b.t.c.SpringBootTestContextBootstrapper : Found @SpringBootConfiguration com.udom.cp316.recruitment.RecruitmentApplication for test class com.udom.cp316.recruitment.ExceptionHandlingIntegrationTest [INFO] Tests run: 5, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 2.014 s -- in com.udom.cp316.recruitment.ExceptionHandlingIntegrationTest [INFO] Running com.udom.cp316.recruitment.JobManagementIntegrationTest [INFO] [stdout] 2026-12-02T01:56:04.455+03:00  INFO 9208 --- [           main] t.c.s.AnnotationConfigContextLoaderUtils : Could not detect default configuration classes for test class [com.udom.cp316.recruitment.JobManagementIntegrationTest]: JobManagementIntegrationTest does not declare any static, non-private, non-final, nested classes annotated with @Configuration. [INFO] [stdout] 2026-12-02T01:56:04.460+03:00  INFO 9208 --- [           main] .b.t.c.SpringBootTestContextBootstrapper : Found @SpringBootConfiguration com.udom.cp316.recruitment.RecruitmentApplication for test class com.udom.cp316.recruitment.JobManagementIntegrationTest [INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.282 s -- in com.udom.cp316.recruitment.JobManagementIntegrationTest [INFO] Running com.udom.cp316.recruitment.ResumeParsingIntegrationTest [INFO] [stdout] 2026-12-02T01:56:04.741+03:00  INFO 9208 --- [           main] t.c.s.AnnotationConfigContextLoaderUtils : Could not detect default configuration classes for test class [com.udom.cp316.recruitment.ResumeParsingIntegrationTest]: ResumeParsingIntegrationTest does not declare any static, non-private, non-final, nested classes annotated with @Configuration. [INFO] [stdout] 2026-12-02T01:56:04.744+03:00  INFO 9208 --- [           main] .b.t.c.SpringBootTestContextBootstrapper : Found @SpringBootConfiguration com.udom.cp316.recruitment.RecruitmentApplication for test class com.udom.cp316.recruitment.ResumeParsingIntegrationTest [WARNING] [stderr] Estimating resolution as 389 [INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 1.636 s -- in com.udom.cp316.recruitment.ResumeParsingIntegrationTest [INFO]  [INFO] Results: [INFO]  [INFO] Tests run: 18, Failures: 0, Errors: 0, Skipped: 0 [INFO]  [INFO] ------------------------------------------------------------------------ [INFO] BUILD SUCCESS [INFO] ------------------------------------------------------------------------ [INFO] Total time:  31.664 s [INFO] Finished at: 2026-12-02T01:56:06+03:00 [INFO] ------------------------------------------------------------------------
```

### End-to-End Probe: Live Spring Boot REST API + SMTP verification output

```text
=== TalentScreen Live API Verification Output (PostgreSQL 18 recruitdb) === GET /api/health (Public) -> HTTP 200 {"status":"UP"} GET /api/jobs (Public, No Auth) -> 6 open positions:   - #6: Mobile & Progressive Web App Engineer [Digital Platforms | Remote (East Africa) | minExp=2.0 yrs]   - #5: Cybersecurity & IAM Analyst [Cybersecurity | Arusha / Hybrid | minExp=3.0 yrs]   - #4: Data & Machine Learning Engineer [Data & AI | Dar es Salaam / Hybrid | minExp=3.0 yrs]   - #3: Cloud & DevOps Systems Engineer [Infrastructure | Dodoma | minExp=3.0 yrs]   - #2: Full-Stack React & Spring Developer [Digital Platforms | Dar es Salaam / Remote | minExp=2.0 yrs]   - #1: Senior Java & Spring Boot Engineer [Software Engineering | Dodoma / Hybrid | minExp=4.0 yrs] GET /api/applications (Recruiter JWT) -> 14 ranked applications:   - ID=5 | Demo Candidate | Full-Stack React & Spring Developer | Score=100.0 | Status=SHORTLISTED | Source=CANDIDATE | File=demo_candidate_fullstack.pdf   - ID=4 | Alice Mwita | Senior Java & Spring Boot Engineer | Score=100.0 | Status=SHORTLISTED | Source=CANDIDATE | File=alice_senior_java_dev.pdf   - ID=7 | Neema Kessy | Data & Machine Learning Engineer | Score=95.5 | Status=SHORTLISTED | Source=CANDIDATE | File=neema_kessy_ml_engineer.pdf   - ID=6 | Demo Candidate | Mobile & Progressive Web App Engineer | Score=95.5 | Status=SCREENED | Source=CANDIDATE | File=demo_candidate_pwa.pdf   - ID=1 | Alice Mwita | Cloud & DevOps Systems Engineer | Score=92.17 | Status=SHORTLISTED | Source=CANDIDATE | File=alice_senior_java_dev.pdf   - ID=9 | Fatuma Rashid | Mobile & Progressive Web App Engineer | Score=90.0 | Status=SCREENED | Source=RECRUITER | File=fatuma_rashid_mobile_cv.pdf   - ID=8 | David Mbowe | Cybersecurity & IAM Analyst | Score=87.0 | Status=SCREENED | Source=RECRUITER | File=david_mbowe_security_cv.pdf   - ID=13 | Alice Mwita | Senior Java & Spring Boot Engineer | Score=75.0 | Status=SCREENED | Source=RECRUITER | File=alice_mwita_updated_2026_cv.pdf   - ID=10 | Kelvin Nkomo | Senior Java & Spring Boot Engineer | Score=71.35 | Status=SCREENED | Source=CANDIDATE | File=kelvin_nkomo_java_cv.pdf   - ID=14 | Carol Kiluvia | Cloud & DevOps Systems Engineer | Score=69.0 | Status=SCREENED | Source=RECRUITER | File=carol_devops_ocr.pdf   - ID=2 | Carol Kiluvia | Cloud & DevOps Systems Engineer | Score=53.67 | Status=SCREENED | Source=RECRUITER | File=carol_scanned_resume.pdf   - ID=11 | Grace Mushi | Data & Machine Learning Engineer | Score=34.33 | Status=REJECTED | Source=RECRUITER | File=grace_mushi_junior_data.pdf   - ID=12 | Bob Juma | Full-Stack React & Spring Developer | Score=29.67 | Status=REJECTED | Source=CANDIDATE | File=bob_junior_cv.pdf   - ID=3 | Bob Juma | Cloud & DevOps Systems Engineer | Score=26.0 | Status=SCREENED | Source=CANDIDATE | File=bob_junior_dev.pdf GET /api/applications/review-options?jobId=1 -> 2 applicant groups:   - Alice Mwita (alice.mwita@example.com): 2 document(s)       * appId=4 file=alice_senior_java_dev.pdf score=100.0 source=CANDIDATE       * appId=13 file=alice_mwita_updated_2026_cv.pdf score=75.0 source=RECRUITER   - Kelvin Nkomo (kelvin.nkomo@example.com): 1 document(s)       * appId=10 file=kelvin_nkomo_java_cv.pdf score=71.35 source=CANDIDATE GET /api/applications/13/resume?inline=true -> HTTP 200 application/pdf inline; filename="alice_mwita_updated_2026_cv.pdf" (1248 bytes) GET /api/applications/my (Candidate JWT) -> 2 applications for candidate@udom.ac.tz GET /api/applications (No Auth) -> HTTP 401 Unauthorized
```

Appendix C: Third-Party License Compliance Summary

All six primary reused components use permissive licenses: Apache-2.0 (Apache PDFBox 3.0.3, Tesseract OCR / Tess4J 5.13.0, Apache OpenNLP 2.5.1, Spring Security 6.4.x, Spring Mail 3.4.3) and MIT (Bootstrap 5.3.9, React 19.3.1, React-Bootstrap 2.10.10). Full attribution notices are maintained in THIRD_PARTY_LICENSES.md in the repository root.

Appendix D: Verified User Interface & PWA Screenshots

Figure D.1: Hero Login & Registration Portal with 11-Slide Organic Blob Carousel (Dark Mode).

Figure D.2: Public Open Positions Board (/jobs) with Department Filters and 5s Bottom-Right PWA Install Banner.

Figure D.3: Recruiter Pipeline Showing Added by Recruiter Badges, KPI Strip, and Review Uploaded Resumes CTA.

Figure D.4: Job-Scoped Review Uploaded Resumes Modal with Multi-Document Resume Selector.

Figure D.5: Dedicated Full Resume Reader (/resumes/:id) with Inline PDF Viewer and Recruiter Moderation Actions.

Figure D.6: Isolated Candidate Portal Showing Personal Submissions, Match Gauges, and Application Form.

Figure D.7: Responsive Mobile PWA Shell (< 768px) with Fixed Bottom Tab Navigation.

## Verified UI & PWA Screenshots

![Hero Login Dark](../docs/screenshots/01_login_dark.png)

![Public Open Positions Board](../docs/screenshots/01c_jobs_public.png)

![Recruiter Dashboard Dark](../docs/screenshots/02b_recruiter_dashboard_dark.png)

![Review Uploaded Resumes Modal](../docs/screenshots/02f_review_resumes_modal.png)

![Full Resume Reader](../docs/screenshots/02g_full_resume_reader.png)

![Candidate Portal](../docs/screenshots/03_candidate_portal.png)

![Mobile Phone PWA Shell](../docs/screenshots/05_mobile_recruiter_app.png)
