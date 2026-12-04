# Technical Report (Deliverable 1)

> **Readable Markdown Edition** | [Download Official PDF Version](01_Technical_Report.pdf) | [Consolidated Deliverables (PDF)](02_Consolidated_Deliverables.pdf) | [Third-Party Licenses](../THIRD_PARTY_LICENSES.md) | [Back to Project README](../README.md)

---

## Table of Contents

1. [System Identification and Requirements Analysis](#1-system-identification-and-requirements-analysis)
2. [Identification and Selection of Reusable Components](#2-identification-and-selection-of-reusable-components)
3. [Component-Based System Design](#3-component-based-system-design)
4. [Component Download, Integration, and Implementation](#4-component-download-integration-and-implementation)
5. [Component Testing and Exception Handling](#5-component-testing-and-exception-handling)
6. [Deployment Portability and Conclusion](#6-deployment-portability-and-conclusion)
7. [References](#references)
8. [Appendices](#appendices)

---

## 1. System Identification and Requirements Analysis

### 1.1 Real-World Problem Statement

Recruitment teams and university hiring panels routinely process large volumes of applicant resumes submitted as heterogeneous PDF documents, including both digitally authored PDFs and image-based scanned files. Manual screening is time-consuming, inconsistent across reviewers, vulnerable to resume keyword stuffing, and lacks transparent audit trails for ranking decisions and candidate notifications.

Applying the Component-Based Software Engineering (CBSE) methodology in CP 316, Group 5 designed and implemented **TalentScreen**, an AI-Assisted Recruitment Screening System that composes six mature open-source software components behind explicit Java Provides/Requires adapter interfaces alongside original domain components built on Spring Boot 3.4.3 (Java 21), PostgreSQL, and React 19 (TypeScript + Bootstrap 5 Progressive Web App).

### 1.2 Functional and Non-Functional Requirements

| ID | Category | Requirement Specification |
| --- | --- | --- |
| FR-1 | Functional | Role-based authentication, registration, and 24-hour email verification using stateless JWT tokens (RECRUITER and CANDIDATE). |
| FR-2 | Functional | Public job board browsing (`/jobs`, `/open-roles`) without login; authenticated job posting CRUD and per-job quiz configuration. |
| FR-3 | Functional | PDF resume ingestion (PostgreSQL `bytea`) with per-page Apache PDFBox extraction and targeted Tesseract OCR for scanned pages & inline certificate scans (`HYBRID_PDFBOX_OCR`, up to 15 OCR images at 220 DPI). |
| FR-4 | Functional | Apache OpenNLP multi-domain extraction (built-in + dynamic per-job skills/certs), structured `Certificate Info` summary, contextual experience corroboration, education tier, and evidence links. |
| FR-5 | Functional | Multi-factor candidate scoring (0-100) including minor credit (`<= 3.5/10`) for unlisted general certificates, anti-keyword-stuffing risk flags, ranked leaderboard filtering, and Full Resume Reader. |
| FR-6 | Functional | PostgreSQL 60-question multi-domain Skill Assessment Bank, per-job quiz pinning, timed randomized candidate quizzes, proctored focus/navigation lock, screen-switch auto-submission (`SCREEN_SWITCH`), and one-attempt lock. |
| FR-7 | Functional | Live GitHub repository language verification and complementary Shortlist/Reject moderation with app-themed HTML SMTP notifications. |
| FR-8 | Functional | Responsive Progressive Web App (PWA) with dedicated mobile Candidate Profile pages (`/candidates/:id`) and offline shell fallback. |
| NFR-1 | Non-Functional | Modularity & Loose Coupling: All reused backend components sit behind clean Java Provides/Requires adapter interfaces with zero direct vendor leakage into controllers. |
| NFR-2 | Non-Functional | Performance & Responsiveness: Digital PDF screening completes in under 3 seconds per resume (`<= 25` pages); REST queries respond under 500 ms; SPA renders cleanly across 390px, 768px, and 1440px viewports. |
| NFR-3 | Non-Functional | Fault Tolerance: Typed `ComponentException` hierarchy with structured JSON attribution (`timestamp`, `status`, `errorCode`, `component`, `componentTrace`) and graceful SMTP degradation (`DEGRADED_FAILURE`). |
| NFR-4 | Non-Functional | Security & License Compliance: BCrypt cost-10 hashing, stateless HMAC-SHA JWT RBAC (`401`/`403` isolation), strict per-candidate ownership checks, and permissive Apache-2.0 / MIT / BSD / ISC licenses with zero GPL conflicts. |
| NFR-5 | Non-Functional | Portability: Runs consistently locally (PostgreSQL or H2 `MODE=PostgreSQL`), via Docker Compose, and on Render + Vercel cloud infrastructure. |

### 1.3 Major System Components: Reused vs. Newly Developed

| Component Name | Classification | Source / Origin | Primary Architectural Role |
| --- | --- | --- | --- |
| Apache PDFBox `3.0.3` | Reused Component | Apache Software Foundation (Maven Central) | Digital PDF text stripping, `%PDF-` validation, and 220 DPI rasterization |
| Tesseract OCR (`Tess4J 5.13.0`) | Reused Component | Tesseract / Nguyenq (`eng.traineddata`, Maven Central) | LSTM neural OCR extraction for scanned image-only PDF resumes |
| Apache OpenNLP `2.5.1` | Reused Component | Apache Software Foundation (Maven Central) | `SimpleTokenizer` and `DictionaryNameFinder` NLP entity extraction |
| Spring Security `6.4.x` (+ JJWT `0.12.6`) | Reused Component | Broadcom / Spring Team (Maven Central) | Stateless JWT verification, BCrypt hashing, RBAC (`RECRUITER`/`CANDIDATE`), CORS |
| Spring Mail `3.4.3` | Reused Component | Broadcom / Spring Team (Maven Central) | Jakarta Mail SMTP MIME transport for HTML emails and verification tokens |
| Bootstrap `5.3.9` (+ React-Bootstrap `2.10.10`) | Reused Component | Bootstrap Authors (npm Registry) | Responsive grid, cards, tables, modals, forms, progress bars, Light/Dark styling |
| `CandidateRankingEngine` | Newly Developed (Group 5) | Custom Java Component | Deterministic 100-point scoring rubric (`50/25/15/10`) and anti-stuffing risk analysis |
| `SkillAssessmentService` | Newly Developed (Group 5) | Custom Java + React Component | PostgreSQL 60-question bank, per-job pinning, timer, proctored focus lock & `SCREEN_SWITCH` auto-submit |
| `GithubVerificationService` | Newly Developed (Group 5) | Custom Java Component | Extracts GitHub profile URLs and cross-checks public repo languages |
| `ResumeScreeningOrchestrator` & Adapters | Newly Developed Glue Layer | Custom Java Component | Connects Provides/Requires interfaces via Sequential, Hierarchical, and Additive patterns |
| TalentScreen React 19 PWA | Newly Developed UI | Custom TypeScript / PWA App | Public `/jobs`, Recruiter Dashboard, Full Resume Reader (`/resumes/:id`), Candidate Portal, Mobile Profiles |

---

## 2. Identification and Selection of Reusable Components

| Component | Source Repository & Registry | Functionality | Platform | License | Version |
| --- | --- | --- | --- | --- | --- |
| Apache PDFBox | github.com/apache/pdfbox (Maven Central) | PDF text extraction and 220 DPI page rendering for OCR fallback | Java 21 / JVM | Apache-2.0 | 3.0.3 |
| Tesseract OCR (Tess4J) | github.com/tesseract-ocr/tesseract & github.com/nguyenq/tess4j | Optical Character Recognition for scanned image-based PDF resumes | C++ / Java JNI | Apache-2.0 | 5.x / 5.13.0 |
| Apache OpenNLP | github.com/apache/opennlp (Maven Central) | SimpleTokenizer and DictionaryNameFinder NLP skill and credential extraction | Java 21 / JVM | Apache-2.0 | 2.5.1 |
| Spring Security | github.com/spring-projects/spring-security (Maven Central) | Stateless JWT authentication, BCrypt password hashing, RBAC, and CORS | Java 21 / Spring | Apache-2.0 | 6.4.x |
| Spring Mail | github.com/spring-projects/spring-boot (Maven Central) | Jakarta Mail SMTP MIME transport for HTML candidate notifications | Java 21 / Spring | Apache-2.0 | 3.4.3 |
| Bootstrap 5 | github.com/twbs/bootstrap (npm) | Responsive layout grid, cards, tables, modals, progress bars, and theming | TypeScript / React | MIT | 5.3.9 |

### Weighted Component Compatibility Valuation (`30% / 25% / 25% / 20%`)

Candidate components from Maven Central and npm were scored on a `1.00` to `5.00` scale across four weighted CBSE criteria summing strictly to `100%` (`1.00`):
- **Compatibility (`C`, 30% = `0.30`):** Direct compilation and runtime alignment with Java 21, Spring Boot 3.4.3 / Jakarta EE 10, PostgreSQL, and React 19.
- **Reusability (`Ru`, 25% = `0.25`):** Clean encapsulation behind `Provides`/`Requires` interfaces without vendor leakage.
- **Reliability (`Rl`, 25% = `0.25`):** Production stability, adoption maturity, and deterministic APIs.
- **Maintainability (`M`, 20% = `0.20`):** Documentation clarity, release cadence, and permissive licensing.

$$\text{Weighted Score } (S) = (0.30 \times C) + (0.25 \times Ru) + (0.25 \times Rl) + (0.20 \times M), \qquad \text{Compatibility Index (\%)} = \left(\frac{S}{5.00}\right) \times 100\%$$

| Selected Component | Raw Scores (`C / Ru / Rl / M`) | Step-by-Step Arithmetic (`0.30C + 0.25Ru + 0.25Rl + 0.20M`) | Final Score & Index |
| --- | --- | --- | --- |
| Apache PDFBox `3.0.3` | `5.0 / 4.8 / 5.0 / 4.8` | `1.500 + 1.200 + 1.250 + 0.960` | `4.91 / 5.00 (98.2%)` |
| Tesseract OCR (`Tess4J 5.13.0`) | `4.2 / 4.6 / 4.8 / 4.4` | `1.260 + 1.150 + 1.200 + 0.880` | `4.49 / 5.00 (89.8%)` |
| Apache OpenNLP `2.5.1` | `4.9 / 4.7 / 4.7 / 4.6` | `1.470 + 1.175 + 1.175 + 0.920` | `4.74 / 5.00 (94.8%)` |
| Spring Security `6.4.x` | `5.0 / 4.9 / 5.0 / 5.0` | `1.500 + 1.225 + 1.250 + 1.000 = 4.975` | `4.98 / 5.00 (99.5%)` |
| Spring Mail `3.4.3` | `5.0 / 5.0 / 4.9 / 4.9` | `1.500 + 1.250 + 1.225 + 0.980 = 4.955` | `4.96 / 5.00 (99.1%)` |
| Bootstrap `5.3.9` | `5.0 / 5.0 / 5.0 / 4.9` | `1.500 + 1.250 + 1.250 + 0.980` | `4.98 / 5.00 (99.6%)` |

---

## 3. Component-Based System Design

Following CBSE principles (CP 316 Lecture 2), the backend is organized by **vertical feature slices** (`auth/`, `job/`, `screening/`, `assessment/`, `notification/`, `health/`, `shared/`) where each component operates as an independent service provider hiding internal state behind explicit `Provides (-o)` interfaces (`screening/component/api/` and `notification/EmailNotificationComponent`) and declaring external dependencies via `Requires ()-` interfaces. Adapter glue inside `ResumeScreeningOrchestrator` combines **Sequential**, **Hierarchical**, and **Additive** composition while resolving Lecture 2 interface incompatibilities (parameter, operation, and operation-incompleteness mismatches) across `PostgreSQL 18 / H2`, `SkillAssessmentService`, and `GithubVerificationService`, alongside Lecture 3 stateless SOSE REST contracts.

![UML 2.x Component Diagram](assets/uml-component-diagram.png)

![Component Interaction Sequence Diagram](assets/component-sequence-diagram.png)

---

## 4. Component Download, Integration, and Implementation

- **CandidateRankingEngine & General Certificate Weighting:** 100-point explainable rubric (Skills 50, Experience 25, Education 15, Certifications 10) with contextual experience-backed (`1.0x`) vs. claimed-only (`0.65x`) anti-keyword-stuffing weighting and `LOW`/`MEDIUM`/`HIGH` verification risk badges. Required/preferred certificates carry primary weight (`5.0-10.0` pts), while unlisted general certificates (summarized cleanly in `Certificate Info`, e.g. `Leadership Certificate: Best in leadership`) receive small credit (`<= 3.5/10`).
- **SkillAssessmentService:** PostgreSQL-backed 60-question multi-domain bank across 10 categories, recruiter custom MCQ builder, per-job quiz pinning, shuffled papers, server-backed countdown timer with auto-submission, frontend proctored focus/navigation lock (`visibilitychange`, `blur`, `pagehide`, `popstate`, `beforeunload`) that blocks page switches and auto-submits immediately on screen/tab switch (`SCREEN_SWITCH`), and `409 Conflict` one-attempt lock.
- **GithubVerificationService & HTML SMTP:** Verifies extracted GitHub links against public repository languages and sends app-themed HTML notifications for screening, shortlisting, rejection, and email verification.
- **TalentScreen React 19 PWA:** Zero-scroll `/login` and `/jobs` discovery views, complementary Shortlist/Reject controls, 3-column zero-scroll Candidate Detail Modal (`>= 1200x820`) with automatic dedicated Candidate Profile pages (`/candidates/:id`) on smaller screens, Full Unsummarized Resume Reader (`/resumes/:id`), and unified `6px` arrowless custom scrollbars.

---

## 5. Component Testing and Exception Handling

### 5.1 Exception Handling & Invalid Input Response

All reused component adapters wrap library failures in typed `ComponentException` subclasses handled centrally by `GlobalExceptionHandler`:
- **Invalid or corrupt PDF upload:** Apache PDFBox throws `InvalidResumeFormatException` -> HTTP `400 Bad Request` (`INVALID_RESUME_FORMAT`).
- **Unreadable / blank content:** Apache OpenNLP throws `MissingResumeDataException` -> HTTP `422 Unprocessable Entity` (`MISSING_RESUME_DATA`).
- **SMTP relay unavailable:** Spring Mail logs `EmailDeliveryException` and catches it inside `ResumeScreeningOrchestrator`, persisting the application with `notificationStatus = FAILED` (graceful degradation).

Sample JSON response returned by `GlobalExceptionHandler` on invalid PDF upload:

```json
{
  "timestamp": "2026-12-03T07:30:12.418Z",
  "status": 400,
  "error": "Bad Request",
  "errorCode": "INVALID_RESUME_FORMAT",
  "component": "Apache PDFBox",
  "message": "Invalid PDF header: uploaded file is not a valid PDF document.",
  "path": "/api/applications/screen",
  "componentTrace": ["Apache PDFBox -> FAILED"]
}
```

### 5.2 Automated & Live Verification Summary

All **28 / 28** automated unit and Spring Boot MockMvc integration tests across 8 vertical feature test suites passed with zero failures and zero errors (`BUILD SUCCESS`), validating digital PDFBox parsing, hybrid PDF+OCR extraction (`HYBRID_PDFBOX_OCR` across pages and inline embedded images), concise `Certificate Info` summary extraction, minor credit for unlisted certificates (`<= 3.5/10`), dynamic multi-domain NLP skill/cert extraction (`TC-22`, `TC-23`), anti-stuffing ranking, RBAC isolation, SMTP HTML delivery, graceful degradation, job CRUD conflict protection, and the 60-question timed quiz lifecycle. Live verification scripts (`scripts/verify-live-api.ps1` and `scripts/verify-ui-e2e.mjs`) passed `100%` across PostgreSQL REST APIs (`8` jobs, `17` screened applications) and `24` desktop/tablet/mobile UI & scrollbar checks. Complete test scripts, source excerpts, and terminal screenshots are consolidated in [02_Consolidated_Deliverables.pdf](02_Consolidated_Deliverables.pdf).

---

## 6. Deployment Portability and Conclusion

TalentScreen runs identically across local development (Vite proxy + PostgreSQL 18 / H2), Docker Compose (`--profile full`), and Render + Vercel cloud hosting (`render.yaml`, `backend/Dockerfile`, `frontend/vercel.json`), with uploaded PDF resumes stored safely in PostgreSQL `bytea` columns across container restarts. By encapsulating six permissive open-source components behind explicit `Provides/Requires` interfaces alongside original ranking, proctored assessment, and GitHub verification services, the project achieves rapid delivery through reuse, zero vendor leakage, deterministic verification (`28 / 28` JUnit tests passing), and clean component replaceability.

---

## References

1. I. Sommerville, *Software Engineering*, 10th ed. Boston, MA, USA: Pearson, 2016, ch. 15-18 (Software Reuse, CBSE & Service-Oriented Software Engineering).
2. C. Szyperski, D. Gruntz, and S. Murer, *Component Software: Beyond Object-Oriented Programming*, 2nd ed. ACM Press / Addison-Wesley, 2002.
3. Apache Software Foundation, "Apache PDFBox 3.0.3," https://pdfbox.apache.org/
4. Tesseract OCR Contributors and Q. Nguyen, "Tesseract 5.x & Tess4J 5.13.0," https://github.com/tesseract-ocr/tesseract
5. Apache Software Foundation, "Apache OpenNLP 2.5.1," https://opennlp.apache.org/
6. Broadcom / Spring Team, "Spring Boot 3.4.3, Spring Security 6.4, and Spring Mail," https://docs.spring.io/spring-boot/index.html
7. Bootstrap Authors, "Bootstrap 5.3.9," https://getbootstrap.com/
8. PostgreSQL Global Development Group, "PostgreSQL 16/18 Documentation," https://www.postgresql.org/docs/
9. Meta Platforms, Inc., "React 19 Documentation," https://react.dev/
10. Object Management Group (OMG), "OMG UML 2.5.1 Specification," https://www.omg.org/spec/UML/
11. W3C Web Applications Working Group, "Web App Manifest & Service Workers," https://www.w3.org/TR/appmanifest/
12. OWASP Foundation, "OWASP API Security Top 10," https://owasp.org/

---

## Appendices

- **Appendix A:** Key System Interface Visuals (see `01_Technical_Report.pdf`)
- **Appendix B:** Live Maven Surefire (`28 / 28 PASS`) & Frontend Build Terminal Evidence (`assets/term_mvn_test_results.png`, `assets/term_tessdata_and_npm.png`)
- **Appendix C:** Complete REST API Endpoint & Security Access Matrix
