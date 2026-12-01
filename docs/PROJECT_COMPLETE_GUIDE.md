# AI-Assisted Recruitment Screening System: Complete Project Audit, Architecture & Presentation Guide

**Institution:** The University of Dodoma (College of Informatics and Virtual Education, Department of Computer Science and Engineering)  
**Course:** CP 316 - Selected Topics in Software Engineering  
**Assignment:** Assignment 1 - Component-Based Software Engineering (CBSE)  
**Group:** Group 5  
**Repository:** https://github.com/The-Agaba/cp316-ai-recruitment-screening-cbse  

| S/N | Name | Registration Number |
| --- | --- | --- |
| 1 | DANIEL ELIAS | T24-03-10359 |
| 2 | WITNESS JOSHUA | T24-03-16219 |
| 3 | GEORGE MWALUKO | T24-03-20754 |
| 4 | COLLIN AGABA | T24-03-13894 |
| 5 | DOMINIC NAZARETH | T24-03-15493 |

---

## 1. Executive Summary: What This Project Is About

In plain terms, the **AI-Assisted Recruitment Screening System** is a full-stack web application that helps recruiters screen candidate PDF resumes automatically, rank candidates transparently against job requirements, and notify applicants by email.

From an academic **Component-Based Software Engineering (CBSE)** perspective, the core purpose of this project is to demonstrate how a real software system can be engineered by **reusing proven, open-source third-party software components** instead of building everything from scratch, while developing **one original custom business-logic component** (`CandidateRankingEngine`) and connecting all pieces through clean **Provides/Requires interfaces** and **Adapter (glue code) wrappers**.

### The Problem It Solves
1. Recruiters receive resumes in mixed formats: some are digital PDFs with selectable text, some are scanned image-only PDFs, and some are corrupted or non-PDF files.
2. Manually reading every resume to check skills, experience, education, and certifications is slow and inconsistent.
3. Candidates rarely get timely updates when their application is screened, shortlisted, or rejected.

### How Our System Solves It (End-to-End Flow)
1. A recruiter (or candidate) uploads a PDF resume for a specific job posting through the React + Bootstrap web UI.
2. **Apache PDFBox** validates the `%PDF-` file header and attempts direct digital text extraction.
3. If PDFBox finds fewer than 30 characters of embedded text (meaning it is a scanned image-only PDF), PDFBox renders up to 5 pages at 220 DPI and hands the images to **Tesseract OCR (via Tess4J)** using the local `eng.traineddata` model. If digital text is already present, Tesseract OCR is cleanly marked `SKIPPED`.
4. **Apache OpenNLP** tokenizes the text (`SimpleTokenizer`) and extracts technical skills and certifications (`DictionaryNameFinder`), along with education tier and years of experience.
5. Group 5's original **Candidate Ranking Engine** computes a transparent, deterministic score out of 100 points: **Skills (50%)**, **Experience (25%)**, **Education (15%)**, and **Certifications (10%)**, and produces an advisory recommendation (`SHORTLIST`, `REVIEW`, or `REJECT`) plus a human-readable explanation.
6. **Spring Data JPA** persists the scored application in a relational database (H2 in PostgreSQL 16 compatibility mode locally, or native PostgreSQL 16 via Docker Compose).
7. **Spring Mail** sends an SMTP notification email (captured locally by embedded **GreenMail** on port 3025, or routed to an external SMTP server). If SMTP fails, the system degrades gracefully (`DEGRADED_FAILURE`): the candidate's application is still saved and ranked safely.
8. Every screening call returns a live **CBSE Component Trace** showing the exact step order, component name, interface invoked, composition pattern (`Sequential`, `Hierarchical`, or `Additive`), input/output summaries, latency in milliseconds, and status (`SUCCESS`, `SKIPPED`, `FAILED`, or `DEGRADED_FAILURE`).

---

## 2. System Architecture & Diagrams

### 2.1 High-Level Full-Stack Architecture

```mermaid
flowchart TB
    subgraph Client["Presentation Tier (React 19 + TypeScript + Vite + Bootstrap 5)"]
        LP["LoginPage (/login)"]
        DP["DashboardPage (/dashboard - RECRUITER)"]
        CP["CandidatePortalPage (/candidate - Authenticated)"]
        AP["ArchitecturePage (/architecture - Public)"]
        CT["ComponentTracePanel (Visual Stepper)"]
        DP --> CT
        CP --> CT
    end

    subgraph API["REST API & Security Tier (Spring Boot 3.4.3 / Java 21)"]
        SEC["Spring Security 6 + JwtAuthenticationFilter (BCrypt + Stateless JWT + RBAC)"]
        AC["AuthController (/api/auth)"]
        JC["JobController (/api/jobs)"]
        APC["ApplicationController (/api/applications)"]
        DC["DemoController (/api/demo)"]
        CIC["ComponentInfoController (/api/components/registry)"]
        GEH["GlobalExceptionHandler (Structured JSON + Partial Trace)"]
    end

    subgraph CBSE["CBSE Orchestration & Component Layer"]
        ORCH["ResumeScreeningOrchestrator (Sequential / Hierarchical / Additive)"]
        PDF["PdfBoxExtractorAdapter (Apache PDFBox 3.0.3)"]
        OCR["TesseractOcrAdapter (Tess4J 5.13.0 / Tesseract 5.x)"]
        NLP["OpenNlpSkillExtractorAdapter (Apache OpenNLP 2.5.1)"]
        RANK["CandidateRankingEngine (Custom Group 5 Component)"]
        MAIL["SpringMailNotificationAdapter (Spring Mail 3.4.3)"]
    end

    subgraph Infra["Persistence & Local Infrastructure"]
        DB[("H2 PostgreSQL-Mode / PostgreSQL 16")]
        SMTP["Embedded GreenMail SMTP (Port 3025)"]
        TESS["backend/tessdata/eng.traineddata"]
    end

    Client -->|"HTTP/JSON + Bearer JWT (Vite Proxy /api -> :8080)"| SEC
    SEC --> AC
    SEC --> JC
    SEC --> APC
    SEC --> DC
    SEC --> CIC
    APC --> ORCH
    DC --> ORCH
    ORCH --> PDF
    ORCH --> OCR
    ORCH --> NLP
    ORCH --> RANK
    ORCH --> MAIL
    ORCH --> DB
    OCR --> TESS
    MAIL --> SMTP
```

### 2.2 UML Component Diagram (Repository Asset)

The project includes a formal UML 2.x Component Diagram generated in `deliverables/assets/uml-component-diagram.png` (and SVG/PlantUML sources):

![UML Component Diagram](../deliverables/assets/uml-component-diagram.png)

### 2.3 CBSE Composition Patterns & Interface Wiring

A key CP 316 CBSE requirement is demonstrating the three classic composition patterns:
1. **Sequential Composition:** The output of one component becomes the direct input of the next (`PDFBox -> [Conditional Tesseract OCR] -> OpenNLP`).
2. **Hierarchical Composition:** A higher-level component (`ResumeScreeningOrchestrator`) delegates business evaluation and persistence to subordinate components (`CandidateRankingEngine`, `CandidateApplicationRepository`) and aggregates their results.
3. **Additive Composition:** An independent cross-cutting notification component (`SpringMailNotificationAdapter`) extends the workflow without breaking core screening if SMTP is unavailable.

```mermaid
flowchart LR
    U["Uploaded PDF Bytes"] -->|"PdfTextExtractorComponent.extractText()"| P["Apache PDFBox 3.0.3 (REUSED)"]
    P -->|"Digital text >= 30 chars (OCR SKIPPED)"| N["Apache OpenNLP 2.5.1 (REUSED)"]
    P -->|"Text < 30 chars -> renderPagesAsImages()"| O["Tesseract OCR / Tess4J 5.13.0 (REUSED)"]
    O -->|"OcrEngineComponent.extractTextFromImages()"| N
    N -->|"SkillExtractionComponent.extractSignals()"| R["CandidateRankingEngine (CUSTOM - Group 5)"]
    J["JobCriteria"] --> R
    R -->|"CandidateRankingComponent.rankCandidate()"| D["Spring Data JPA (REUSED)"]
    D -->|"Persisted CandidateApplication"| M["Spring Mail SMTP (REUSED - Additive)"]
    M -.->|"SMTP Error -> DEGRADED_FAILURE (App Still Saved)"| OUT["ScreeningResultResponse + ComponentTrace"]
    M -->|"MIME Sent -> SUCCESS"| OUT
```

### 2.4 End-to-End Screening Sequence Diagram

```mermaid
sequenceDiagram
    actor User as Recruiter / Candidate
    participant UI as React + Bootstrap UI
    participant Sec as Spring Security (JWT)
    participant Orch as ResumeScreeningOrchestrator
    participant PDF as PdfBoxExtractorAdapter
    participant OCR as TesseractOcrAdapter
    participant NLP as OpenNlpSkillExtractorAdapter
    participant Rank as CandidateRankingEngine
    participant DB as Spring Data JPA (H2/Postgres)
    participant Mail as SpringMailNotificationAdapter

    User->>UI: Upload PDF Resume + Select Job
    UI->>Sec: POST /api/applications/screen (Bearer JWT)
    Sec->>Orch: screenAndPersist(job, candidate, bytes, filename)
    Orch->>PDF: extractText(bytes, filename)
    alt Invalid / Non-PDF File
        PDF-->>Orch: throws InvalidResumeFormatException (HTTP 400)
        Orch-->>UI: Error JSON + Partial Trace (PDFBox=FAILED)
    else Scanned Image-Only PDF (< 30 chars)
        PDF-->>Orch: PdfExtractionResult(requiresOcrFallback=true)
        Orch->>PDF: renderPagesAsImages(bytes)
        PDF-->>Orch: List<BufferedImage> (220 DPI, max 5 pages)
        Orch->>OCR: extractTextFromImages(images, filename)
        OCR-->>Orch: OCR extracted text
    else Digital PDF (>= 30 chars)
        PDF-->>Orch: PdfExtractionResult(requiresOcrFallback=false)
        Note over Orch,OCR: Record Tesseract OCR trace as SKIPPED (0 ms)
    end
    Orch->>NLP: extractSignals(effectiveText)
    NLP-->>Orch: ExtractedCandidateSignals (skills, education, certs, yrs)
    Orch->>Rank: rankCandidate(jobCriteria, signals)
    Rank-->>Orch: RankingResult (0-100 score, breakdown, recommendation)
    Orch->>DB: save(CandidateApplication)
    DB-->>Orch: Saved entity with ID
    opt sendInitialEmail == true
        Orch->>Mail: sendStatusNotification(...)
        alt SMTP Available
            Mail-->>Orch: Delivered (SUCCESS)
        else SMTP Failure / Simulated Fault
            Mail-->>Orch: throws EmailDeliveryException
            Note over Orch: Catch & mark DEGRADED_FAILURE (application remains saved)
        end
    end
    Orch-->>UI: 201 Created (ApplicationResponse + ComponentTrace)
```

Also see the formal rendered sequence diagram in `deliverables/assets/component-sequence-diagram.png`:

![Component Sequence Diagram](../deliverables/assets/component-sequence-diagram.png)

### 2.5 Security & Role-Based Access Control (RBAC) Flow

```mermaid
flowchart TD
    REQ["Incoming HTTP Request"] --> PUB{"Public Endpoint? /api/auth/**, /api/components/**, GET /api/jobs/**"}
    PUB -- Yes --> CTRL["Allow Directly to Controller"]
    PUB -- No --> JWT["JwtAuthenticationFilter: Validate Bearer JWT Signature & Expiry"]
    JWT -- Missing or Invalid --> E401["HTTP 401 Unauthorized (AUTHENTICATION_FAILURE)"]
    JWT -- Valid --> AUTH["Set SecurityContext with ROLE_RECRUITER or ROLE_CANDIDATE"]
    AUTH --> RBAC{"@PreAuthorize('hasRole(RECRUITER)')?"}
    RBAC -- Recruiter Only & User is CANDIDATE --> E403["HTTP 403 Forbidden (ACCESS_DENIED)"]
    RBAC -- Permitted --> ISO{"Candidate Submitting or Viewing Application?"}
    ISO -- Yes --> CHECK["Enforce email == authenticated user email"]
    ISO -- No --> EXEC["Execute Controller & Service Logic"]
    CHECK --> EXEC
```

### 2.6 Database Entity-Relationship Diagram (JPA Schema)

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar role
    }
    JOB_POSTINGS {
        bigint id PK
        varchar title
        varchar department
        varchar location
        text description
        text required_skills
        text preferred_skills
        double min_experience_years
        varchar required_education
        int required_education_tier
        text preferred_certifications
    }
    CANDIDATE_APPLICATIONS {
        bigint id PK
        bigint job_id FK
        varchar candidate_name
        varchar candidate_email
        varchar resume_filename
        varchar extraction_method
        int page_count
        text extracted_skills
        text matched_skills
        text missing_skills
        varchar highest_education
        text certifications
        double years_of_experience
        double total_score
        double skills_score
        double experience_score
        double education_score
        double certifications_score
        varchar recommendation
        text ranking_explanation
        varchar status
        varchar notification_status
        text notification_detail
        text resume_excerpt
        timestamp submitted_at
    }
    JOB_POSTINGS ||--o{ CANDIDATE_APPLICATIONS : "receives"
```

---

## 3. Reused Components vs. Custom Components (CBSE Inventory)

Every third-party component in this system is a real, verifiable open-source library installed via Maven (`backend/pom.xml`) or npm (`frontend/package.json`), wrapped behind explicit Java interfaces in `com.udom.cp316.recruitment.component.api`.

| Component | Category | Version | License | Official Repository | Role in System |
| --- | --- | --- | --- | --- | --- |
| **Apache PDFBox** | Reused | `3.0.3` | Apache-2.0 | https://github.com/apache/pdfbox | Validates `%PDF-` magic header, extracts text (bounded to 25 pages), and renders scanned pages at 220 DPI (up to 5 pages) for OCR. |
| **Tesseract OCR (via Tess4J)** | Reused | `5.13.0` (Tesseract 5.x) | Apache-2.0 | https://github.com/tesseract-ocr/tesseract | Performs offline OCR on rasterized PDF images using `backend/tessdata/eng.traineddata` when PDFBox finds `< 30` characters. |
| **Apache OpenNLP** | Reused | `2.5.1` | Apache-2.0 | https://github.com/apache/opennlp | Tokenizes resume text (`SimpleTokenizer`) and extracts technical skills and certifications (`DictionaryNameFinder`). |
| **Spring Security** | Reused | `6.4.x` (Boot `3.4.3`) | Apache-2.0 | https://github.com/spring-projects/spring-security | Stateless JWT authentication (`JJWT 0.12.6`), BCrypt password hashing, CORS configuration, and method-level RBAC (`@PreAuthorize`). |
| **Spring Mail** | Reused | `3.4.3` | Apache-2.0 | https://github.com/spring-projects/spring-boot | Sends candidate screening, shortlist, and rejection emails via `JavaMailSender` over SMTP (captured locally by GreenMail `2.1.2`). |
| **Bootstrap 5 & React-Bootstrap** | Reused | `5.3.3` | MIT | https://github.com/twbs/bootstrap | Responsive UI layout, cards, tables, modals, badges, alerts, and form controls for the React 19 + TypeScript frontend. |
| **Candidate Ranking Engine** | **Custom (Group 5)** | `1.0.0` | Academic Project | `backend/.../component/custom/CandidateRankingEngine.java` | Deterministic weighted scoring algorithm (Skills 50%, Experience 25%, Education 15%, Certifications 10%) with explainable output. |
| **Adapters & Screening Orchestrator** | **Custom (Group 5)** | `1.0.0` | Academic Project | `backend/.../service/ResumeScreeningOrchestrator.java` | Glue code implementing Provides/Requires interfaces, orchestrating Sequential/Hierarchical/Additive composition, and recording live execution traces. |

### Why Use Adapters (Glue Code)?
If you are asked in your presentation why we created `PdfBoxExtractorAdapter`, `TesseractOcrAdapter`, `OpenNlpSkillExtractorAdapter`, and `SpringMailNotificationAdapter` instead of calling PDFBox or Tesseract directly inside the controller:
* **Substitutability (Loose Coupling):** `ResumeScreeningOrchestrator` depends ONLY on our interfaces (`PdfTextExtractorComponent`, `OcrEngineComponent`, `SkillExtractionComponent`, `CandidateRankingComponent`, `EmailNotificationComponent`). You could swap Apache PDFBox for another PDF parser or swap Spring Mail for SendGrid without modifying the orchestrator or ranking engine.
* **Uniform Error Attribution:** Each adapter translates third-party library exceptions (`IOException`, `TesseractException`, `MailException`) into our typed `ComponentException` hierarchy (`InvalidResumeFormatException`, `OcrProcessingException`, `MissingResumeDataException`, `EmailDeliveryException`) so `GlobalExceptionHandler` reports exactly which component failed.

---

## 4. Deep Dive: How the Custom `CandidateRankingEngine` Works

File: `backend/src/main/java/com/udom/cp316/recruitment/component/custom/CandidateRankingEngine.java`

This is Group 5's original business logic component. It is a **deterministic, rule-based, NLP-assisted recruiter decision-support engine** (not an opaque machine-learning black box), meaning every score is 100% reproducible and explainable to a human recruiter.

### 4.1 Exact Scoring Formula (Total = 100.0 Points)

1. **Skills Match (Max 50.0 points):**
   * Compares candidate skills extracted by OpenNLP against the job's `requiredSkills` and `preferredSkills` (case-insensitive, plus safe substring matching for terms of length >= 4).
   * If the job specifies preferred skills:
     * `requiredSkills` contribute up to **42.0 points** (`(matchedRequired / totalRequired) * 42.0`).
     * `preferredSkills` contribute up to **8.0 bonus points** (`(matchedPreferred / totalPreferred) * 8.0`).
   * If no preferred skills are listed, `requiredSkills` scale across the full **50.0 points**.
2. **Years of Experience (Max 25.0 points):**
   * Sanitizes `NaN`, infinite, or negative values to `0.0`.
   * If `minExperienceYears <= 0`, awards full `25.0` points.
   * Otherwise: `min(1.0, candidateYears / targetYears) * 25.0`.
3. **Education Level (Max 15.0 points):**
   * OpenNLP maps resume education keywords to 5 discrete tiers:
     * Tier `4`: PhD / Doctorate
     * Tier `3`: Master's Degree (MSc, MBA, M.Eng, M.Tech)
     * Tier `2`: Bachelor's Degree (BSc, B.Eng, B.Tech)
     * Tier `1`: Diploma / Associate / HND
     * Tier `0`: Unspecified
   * If `candidateEduTier >= requiredEduTier`, awards full `15.0` points.
   * If `0 < candidateEduTier < requiredEduTier`, awards proportional `(candidateEduTier / requiredEduTier) * 15.0`.
   * If `requiredEduTier == 0` and candidate education is unspecified, awards a neutral `10.0` points.
4. **Certifications (Max 10.0 points):**
   * If the candidate has no certifications: `0.0` points.
   * If the job has preferred certifications and the candidate matches one or more: `min(10.0, 5.0 + (matched / totalPreferred) * 5.0)`.
   * If the candidate holds certifications that do not match preferred ones: `4.0` baseline points.
   * If no preferred certifications are listed: `min(10.0, candidateCertCount * 5.0)`.

### 4.2 Recommendation Thresholds
* `totalScore >= 72.0` -> `SHORTLIST`
* `45.0 <= totalScore < 72.0` -> `REVIEW`
* `totalScore < 45.0` -> `REJECT`

Every result includes an explicit advisory note: `"Advisory rule-based NLP-assisted score for human recruiter review."`

---

## 5. Complete Codebase Audit (Backend & Frontend)

### 5.1 Backend Structure (`backend/src/main/java/com/udom/cp316/recruitment/`)
* **50 Java production source files** organized cleanly by architectural responsibility:
  * `component/api/` (5 interfaces): `PdfTextExtractorComponent`, `OcrEngineComponent`, `SkillExtractionComponent`, `CandidateRankingComponent`, `EmailNotificationComponent`.
  * `component/adapter/` (4 adapters): `PdfBoxExtractorAdapter`, `TesseractOcrAdapter`, `OpenNlpSkillExtractorAdapter`, `SpringMailNotificationAdapter`.
  * `component/custom/` (1 custom engine): `CandidateRankingEngine`.
  * `component/model/` (5 immutable Java records): `ComponentTraceEntry`, `ExtractedCandidateSignals`, `JobCriteria`, `PdfExtractionResult`, `RankingResult`.
  * `controller/` (5 REST controllers): `AuthController`, `JobController`, `ApplicationController`, `DemoController`, `ComponentInfoController`.
  * `service/` (5 services): `ResumeScreeningOrchestrator`, `ScreeningService`, `JobService`, `AuthService`, `FaultSimulationState`.
  * `security/` (4 classes): `SecurityConfig`, `JwtTokenProvider`, `JwtAuthenticationFilter`, `CustomUserDetailsService`.
  * `entity/` & `repository/` (5 entities/enums, 3 JPA repositories): `User`, `UserRole`, `JobPosting`, `CandidateApplication`, `ApplicationStatus`.
  * `exception/` (7 classes): `ComponentException` base class + 5 specific exceptions + `GlobalExceptionHandler`.
  * `config/` (2 classes): `DataSeeder` (seeds 2 demo accounts and 3 realistic UDOM/industry job postings), `EmbeddedSmtpConfig` (starts local GreenMail SMTP server on port `3025` and exposes captured emails).

### 5.2 Frontend Structure (`frontend/src/`)
* **React 19 + TypeScript + Vite 6 + Bootstrap 5 + React-Bootstrap + Lucide Icons** (`10` source files):
  * `App.tsx`: Top navigation bar, role-based routing (`/login`, `/dashboard`, `/candidate`, `/architecture`), persistent JWT session in `localStorage` (`cp316_auth`).
  * `pages/LoginPage.tsx`: Login and Candidate registration form, plus quick-fill demo credential buttons for Recruiter and Candidate.
  * `pages/DashboardPage.tsx`: Recruiter workspace with Job Management (Create, Edit, Delete with 409 conflict guard), Resume Upload & One-Click Sample Resume Screening, Ranked Candidates table with score breakdowns and Shortlist/Reject actions, GreenMail Email Outbox viewer, and CBSE Fault Simulator toggles (OCR failure / SMTP failure).
  * `pages/CandidatePortalPage.tsx`: Candidate self-service portal to browse open jobs, upload a PDF resume (strictly scoped to the logged-in candidate's email), and inspect personal application statuses and screening trace.
  * `pages/ArchitecturePage.tsx`: Live CBSE Component Registry fetched from `GET /api/components/registry`, displaying each component's version, license, GitHub repository link, Provides interfaces, and Requires interfaces.
  * `components/ComponentTracePanel.tsx`: Visual pipeline stepper rendering the real backend `componentTrace` array with color-coded badges (`SUCCESS`, `SKIPPED`, `FAILED`, `DEGRADED_FAILURE`), timing in ms, composition pattern, and input/output summaries.
  * `api.ts` & `types.ts`: Typed fetch client with automatic `Authorization: Bearer <token>` injection and structured error propagation.

### 5.3 REST API Reference

| Method & Endpoint | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/login` | Public | Authenticate user (`email`, `password`) and receive JWT + role. |
| `POST /api/auth/register` | Public | Register a new `CANDIDATE` account (`RECRUITER` self-registration is blocked with HTTP `403`). |
| `GET /api/auth/me` | Authenticated | Return current authenticated user email. |
| `GET /api/components/registry` | Public | Return metadata, licenses, GitHub links, and Provides/Requires interfaces for all CBSE components. |
| `GET /api/jobs` / `GET /api/jobs/{id}` | Public | List all job postings or fetch one by ID. |
| `POST /api/jobs` | `RECRUITER` | Create a new job posting (`201 Created`). |
| `PUT /api/jobs/{id}` | `RECRUITER` | Update an existing job posting (`200 OK`). |
| `DELETE /api/jobs/{id}` | `RECRUITER` | Delete an unused job posting (`204 No Content`; returns `409 Conflict` if applications reference it). |
| `POST /api/applications/screen` | Authenticated | Upload a PDF resume (`multipart/form-data`) to run the full CBSE screening pipeline (`201 Created`). Candidates can only submit under their own authenticated email. |
| `GET /api/applications` | `RECRUITER` | Search and list all ranked applications (filterable by `jobId`, `status`, `query`). |
| `GET /api/applications/my` | Authenticated | List applications belonging to the logged-in candidate. |
| `GET /api/applications/{id}` | Authenticated | View a single application (candidates can only view their own; others get `403`). |
| `PATCH /api/applications/{id}/status` | `RECRUITER` | Update application status (`SCREENED`, `SHORTLISTED`, `REJECTED`) and dispatch SMTP email. |
| `GET /api/demo/samples` | `RECRUITER` | List the 4 bundled demo resumes in `sample-resumes/`. |
| `POST /api/demo/samples/screen` | `RECRUITER` | Screen one of the bundled sample resumes in one click. |
| `GET /api/demo/emails` / `DELETE /api/demo/emails` | `RECRUITER` | View or clear emails captured by the embedded GreenMail SMTP server. |
| `GET /api/demo/faults` / `POST /api/demo/faults` | `RECRUITER` | Inspect or toggle simulated OCR (`502`) and SMTP (`DEGRADED_FAILURE`) faults. |

---

## 6. Verification, Testing & Security Audit Summary

### 6.1 Automated Test Suite (18/18 Passing)
Located in `backend/src/test/java/com/udom/cp316/recruitment/`:
1. `AuthIntegrationTest.java`: Login, JWT generation, invalid credentials (`401`), `RECRUITER` self-registration block (`403`), and candidate RBAC isolation (`403`).
2. `JobManagementIntegrationTest.java`: Job listing, creation, editing, deletion, and HTTP `409 Conflict` guard when applications exist.
3. `ResumeParsingIntegrationTest.java`: Digital PDF extraction (`PDFBOX_TEXT` with `SKIPPED` OCR) and scanned image-only PDF fallback (`TESSERACT_OCR`).
4. `CandidateRankingEngineUnitTest.java`: Deterministic weighted scoring math, education tiers, certification bonuses, `NaN`/negative guards, and score clamping.
5. `CandidateRankingIntegrationTest.java`: End-to-end ranking order (Alice > Carol > Bob) and candidate search/filtering.
6. `EmailNotificationIntegrationTest.java`: Real SMTP delivery captured by GreenMail on screening and status updates.
7. `ExceptionHandlingIntegrationTest.java`: Corrupt/non-PDF (`400`), simulated OCR failure (`502` with partial trace), and simulated SMTP failure (`201` with `DEGRADED_FAILURE`).

### 6.2 Security Hardening Verified
* Passwords hashed with **BCrypt** (`BCryptPasswordEncoder`).
* Stateless JWT tokens signed via `JJWT 0.12.6`; secrets externalized via environment variables (`APP_JWT_SECRET`, `SPRING_DATASOURCE_PASSWORD`, `SPRING_MAIL_PASSWORD`) with `.env.example` providing safe placeholders only.
* Strict RBAC: `@EnableMethodSecurity` + `@PreAuthorize("hasRole('RECRUITER')")` protects job mutations, all-candidate listings, status updates, and demo/fault endpoints.
* Candidate data isolation: non-recruiter users cannot spoof another email when submitting resumes (`effectiveEmail = authentication.getName()`) and cannot read another candidate's application by ID.
* Upload safety: 10 MB multipart limit, strict `%PDF-` header check, PDFBox text extraction bounded to 25 pages, and OCR rendering bounded to 5 pages.

### 6.3 Live Browser Verification & UI Screenshots
Full end-to-end verification was executed in Google Chrome (via Chrome DevTools MCP) against the live Vite frontend (`http://localhost:5173`) and Spring Boot backend (`http://127.0.0.1:8080`):
* **Login & Auth Workflows:** Recruiter and Candidate login, sign out, and Candidate RBAC redirect from `/dashboard` to `/candidate` all passed with `0` unexpected JS console errors and `0` unexpected failed network requests (`1` intentional HTTP `400` triggered by the `invalid_corrupt_resume.txt` exception demo).
* **Recruiter Workflows:** Job CRUD (create, edit, delete), digital PDF screening (`Alice Mwita`, `92.2/100`, `PDFBOX_TEXT`, OCR `SKIPPED`), scanned OCR PDF screening (`Carol Kiluvia`, `53.7/100`, `TESSERACT_OCR`), invalid PDF rejection (`INVALID_RESUME_FORMAT`), Shortlist/Reject status updates, GreenMail SMTP Outbox inspection, Fault Simulator SMTP degradation (`DEGRADED_FAILURE` on `Bob Juma`) with reset, and the 8-component Registry page (`/architecture`) all passed.
* **UI Bugs Discovered & Fixed:**
  1. Fixed horizontal navbar overflow on `390x844` mobile viewports and desktop link wrapping at `1440x900` in `frontend/src/App.tsx`.
  2. Fixed `Min Experience (Years)` form state persistence, `max={50}` bound, and `<Form.Group controlId>` accessibility associations in the Job Posting modal in `frontend/src/pages/DashboardPage.tsx`.
  3. Post-fix regression tests confirmed single-row navbars on both Mobile (`390x844`) and Desktop (`1440x900`), persisted `Min Experience (25%): 3 yrs` on newly created jobs, `18/18` passing backend tests, and a clean frontend production build.

#### 1. Login Page (`Desktop 1440x900`)
![Login Page](screenshots/01_login_page.png)

#### 2. Recruiter Workspace Dashboard (`Desktop 1440x900`, Post-Fix)
![Recruiter Dashboard](screenshots/02_recruiter_dashboard.png)

#### 3. Resume Screening Result & Live CBSE Component Trace (`Alice Mwita Digital PDF`)
![Screening Trace](screenshots/03_screening_trace.png)

#### 4. CBSE Component Registry (`/architecture`)
![CBSE Component Registry](screenshots/04_component_registry.png)

#### 5. Candidate Portal (`/candidate`)
![Candidate Portal](screenshots/05_candidate_portal.png)

#### 6. Tablet Responsiveness Check (`768x1024`)
![Tablet Responsive Layout](screenshots/06_tablet_responsive.png)

#### 7. Mobile Responsiveness Check (`390x844`, Post-Fix)
![Mobile Responsive Layout](screenshots/07_mobile_responsive.png)

---

## 7. Step-by-Step Live Demonstration Script (For Your Presentation)

### Demo Credentials
* **Recruiter:** `recruiter@udom.ac.tz` / `Recruiter123!`
* **Candidate:** `candidate@udom.ac.tz` / `Candidate123!`

### Recommended 5-Minute Live Demo Flow
1. **Start on the CBSE Component Registry (`/architecture`):** Point out the 6 reused open-source components (with real versions, licenses, and GitHub URLs) alongside Group 5's custom `CandidateRankingEngine` and `ResumeScreeningOrchestrator`.
2. **Sign in as Recruiter (`/login` -> `/dashboard`):** Show the 3 seeded job postings and demonstrate creating/editing a job posting.
3. **Screen a Digital PDF (`alice_senior_java_dev.pdf`):** Show that Alice scores ~`92.17/100` (`SHORTLIST`). Open the **Component Trace Panel** and point out that `Apache PDFBox` succeeded (`PDFBOX_TEXT`) and `Tesseract OCR` was cleanly `SKIPPED` (`0 ms`).
4. **Screen a Scanned Image-Only PDF (`carol_scanned_resume.pdf`):** Open the **Component Trace Panel** again and show that PDFBox detected `< 30` embedded characters, rendered the page at 220 DPI, and invoked `Tesseract OCR` (`SUCCESS`), allowing OpenNLP and the Ranking Engine to score Carol (~`53.67/100`).
5. **Trigger an Exception (`invalid_corrupt_resume.txt`):** Show the HTTP `400` structured error response attributing the failure to `Apache PDFBox` with a partial trace (`FAILED`).
6. **Demonstrate Fault Tolerance (Fault Simulator):**
   * Toggle **Simulate Email Failure** ON and screen `bob_junior_dev.pdf`. Show that the application STILL succeeds (`201 Created`) while `Spring Mail` reports `DEGRADED_FAILURE` (graceful degradation in Additive composition).
   * Reset faults to OFF, click **Shortlist** on Alice, and open the **Email Outbox** to show real MIME emails captured by GreenMail.
7. **Demonstrate Security & RBAC:** Sign out, sign in as **Candidate** (`candidate@udom.ac.tz`), and show that the Recruiter Workspace is hidden and candidate access is strictly restricted to their own applications.

---

## 8. Likely Viva / Presentation Questions & Answers

**Q1: Why is this considered Component-Based Software Engineering (CBSE) and not just a normal web app?**  
**A:** Every major technical capability (PDF parsing, OCR, NLP tokenization, authentication, email delivery, responsive UI) is fulfilled by an independent, reusable off-the-shelf component wrapped behind explicit Java `Provides`/`Requires` interfaces (`component/api/`). The orchestrator (`ResumeScreeningOrchestrator`) composes these components using Sequential, Hierarchical, and Additive patterns without depending on vendor internals, while Group 5 authored the domain-specific `CandidateRankingEngine`.

**Q2: How does the system know when to use Tesseract OCR?**  
**A:** `PdfBoxExtractorAdapter` first runs `PDFTextStripper`. If the extracted text has fewer than 30 characters (`MIN_DIGITAL_TEXT_THRESHOLD = 30`), it sets `requiresOcrFallback = true`. The orchestrator then asks PDFBox to rasterize the pages at 220 DPI and passes the `BufferedImage` list to `TesseractOcrAdapter`. Otherwise, OCR is skipped to save CPU time and latency.

**Q3: What happens if the email server goes down during candidate screening?**  
**A:** Because `SpringMailNotificationAdapter` is composed additively, `ResumeScreeningOrchestrator` catches `EmailDeliveryException`, records `notificationStatus = FAILED` on the database record, logs `DEGRADED_FAILURE` in the component trace, and still returns the ranked application (`201 Created`). Core screening never loses data due to an SMTP outage.

**Q4: Is your AI ranking a black-box neural network? How do you avoid bias or unexplained scores?**  
**A:** No. Our `CandidateRankingEngine` is an explainable, deterministic, NLP-assisted decision-support engine. OpenNLP extracts structured signals (skills, certifications, education, experience), and the custom engine applies fixed, transparent weights (50% skills, 25% experience, 15% education, 10% certifications) and returns an explicit breakdown and human-readable explanation so a human recruiter always makes the final decision.

**Q5: Can a candidate register themselves as a recruiter or view another applicant's resume?**  
**A:** No. `AuthService` rejects any self-registration request attempting `ROLE_RECRUITER` with HTTP `403 Forbidden`. Furthermore, `ApplicationController` forces candidate submissions to use `authentication.getName()`, and `GET /api/applications/{id}` verifies ownership unless the caller holds `ROLE_RECRUITER`.

**Q6: How can this system move from local demo mode to production?**  
**A:** All local defaults (H2 PostgreSQL-mode database, embedded GreenMail SMTP on port 3025, dev JWT secret) are externalized via environment variables in `application.properties` and documented in `.env.example`. Running with `--spring.profiles.active=postgres` and `docker-compose.yml` switches to PostgreSQL 16 and an external SMTP relay without changing any Java code.

---

## 9. Related Deliverables in This Repository

* [README.md](../README.md) - Quickstart, architecture overview, configuration, and troubleshooting.
* [THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md) - Full license attribution for all reused components.
* `deliverables/01_Technical_Report.pdf` - Formal CP 316 Technical Report (with UDOM Group 5 cover page).
* `deliverables/03_Reused_Components_and_Licenses.pdf` - Component catalog and license compliance matrix.
* `deliverables/04_UML_Component_Diagram.pdf` - UML 2.x Component and Sequence Diagrams.
* `deliverables/05_Installation_and_Integration_Evidence.pdf` - Maven/npm dependency trees and integration proof.
* `deliverables/06_Integration_Test_Cases_and_Results.pdf` - 18 automated test cases and verified results.
* `deliverables/07_Working_Demonstration_Guide.pdf` - Printable demonstration walkthrough.
