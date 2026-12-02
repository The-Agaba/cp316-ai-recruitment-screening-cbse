<div align="center">

# TalentScreen - AI-Assisted Recruitment Screening System

### *Right Talent. Right Role.*

**Component-Based Software Engineering (CBSE) Full-Stack Platform for Automated Resume Parsing, OCR Fallback, NLP Skill Extraction, and Weighted Candidate Ranking**

<p>
  <img src="https://img.shields.io/badge/Java-21-007396?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3.4.3-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot 3.4.3" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL-18-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>
<p>
  <img src="https://img.shields.io/badge/Apache%20OpenNLP-2.5.1-7C3AED?style=flat-square" alt="Apache OpenNLP 2.5.1" />
  <img src="https://img.shields.io/badge/Tesseract%20OCR-5.x%20LSTM-0891B2?style=flat-square" alt="Tesseract OCR 5" />
  <img src="https://img.shields.io/badge/Apache%20PDFBox-3.0.3-1D63DC?style=flat-square" alt="Apache PDFBox 3.0.3" />
  <img src="https://img.shields.io/badge/PWA-Installable-059669?style=flat-square" alt="PWA Ready" />
  <img src="https://img.shields.io/badge/Tests-21%2F21%20Passing-10B981?style=flat-square" alt="21 of 21 Tests Passing" />
  <img src="https://img.shields.io/badge/License-MIT%20%2F%20Apache--2.0-F59E0B?style=flat-square" alt="License" />
</p>

[Architecture](#cbse-system-architecture--uml-diagrams) |
[AI & Reused Components](#adopted-ai-nlp-ocr-vs-custom-components) |
[UI & PWA Showcase](#ui-architecture--verified-screenshots) |
[Quick Start](#prerequisites-database--quick-start) |
[Documentation](#documentation--deliverables) |
[Contributors](#contributors)

</div>

---

## Project Overview

**TalentScreen** is an end-to-end **AI-Assisted Recruitment Screening System** architected using **Component-Based Software Engineering (CBSE)** principles. Mature off-the-shelf software components (digital PDF extraction, LSTM neural OCR, NLP tokenization/NER, JWT security, SMTP email dispatch, and Bootstrap UI primitives) are cleanly decoupled behind explicit Java **Provides / Requires** interfaces and composed alongside a transparent custom **Candidate Ranking Engine**.

### Core Capabilities
1. **Authentication & Role Isolation:** Stateless JWT authentication, BCrypt password hashing, and strict `RECRUITER` / `CANDIDATE` separation enforced via **Spring Security 6**. Self-registration is locked to `CANDIDATE`; applicants can only submit and inspect their own records.
2. **Dual Digital + Neural OCR Resume Ingestion:** **Apache PDFBox 3.0.3** extracts digital text directly across up to 25 pages. When scanned image-only PDFs yield fewer than 30 embedded characters, PDFBox rasterizes up to 5 pages at 220 DPI and delegates sequentially to **Tesseract OCR (Tess4J 5.13.0)**.
3. **NLP Skill & Contextual Authenticity Verification:** **Apache OpenNLP 2.5.1** (`SimpleTokenizer` + `DictionaryNameFinder`) normalizes resume text, separates **evidence-backed skills** (proven in experience/project descriptions) from **claimed-only buzzwords**, flags keyword-stuffing risk (`HIGH`/`MEDIUM`/`LOW`), and extracts clickable GitHub/LinkedIn portfolio links.
4. **Transparent Multi-Factor Scoring & Skill Check Quiz:** Deterministic weighted rubric (`CandidateRankingEngine`: Skills 50% with 1.0x backed vs 0.65x claimed-only weights, Experience 25%, Education 15%, Certifications 10%), paired with a server-graded 5-question role-specific **Skill Verification Quiz** and live **GitHub Language Verification** (`GET /api/applications/{id}/verify-github`).
5. **Themed HTML Emails & Email Verification:** **Spring Mail** sends responsive TalentScreen-themed HTML emails (`SHORTLISTED`, `SCREENED`, `REJECTED`, and 24h UUID email confirmation links via `/api/auth/verify-email`) with graceful `DEGRADED_FAILURE` fault tolerance.
6. **Installable PWA, Smart Candidate First Page & Manual Resume Review:** Features public `/jobs` & `/open-roles` browsing (auto-landing first-time candidates on `/jobs` when they have zero applications, or `/candidate` once applied), job-scoped **Review Uploaded Resumes** selector (`Added by Recruiter` provenance tagging -> `/resumes/:id` full PDF/text reader), intact icon-bar **Screen New Resume** upload, `Space Grotesk`/`JetBrains Mono`/`Kalam` typography, Light & Twilight Dark themes with 500ms Aurora toggle, 5-second bottom-right `PwaInstallBanner`, and purposive mobile shell (`< 768px`).

---

## Adopted AI, NLP & OCR vs. Custom Components

**Yes, AI capabilities (NLP + Neural OCR) are adopted via reused open-source CBSE components**, paired intentionally with an explainable deterministic scoring engine:

| Layer | Component | AI / Engineering Technique | Origin | Responsibility |
|---|---|---|---|---|
| **NLP Entity Extraction** | **Apache OpenNLP `2.5.1`** | Tokenization (`SimpleTokenizer`) & dictionary Named-Entity Recognition (`DictionaryNameFinder`) | Reused (Apache-2.0) | Extracts deduplicated multi-word technical skills, certifications, education levels, and experience years |
| **Neural Vision / OCR** | **Tesseract OCR `5.x` (`Tess4J 5.13.0`)** | LSTM neural network character recognition (`eng.traineddata`) | Reused (Apache-2.0) | Converts scanned image-only PDF resumes into machine-readable text |
| **Document Parsing** | **Apache PDFBox `3.0.3`** | PDF byte-stream validation (`%PDF-`), text stripping, and 220 DPI rasterization | Reused (Apache-2.0) | Reads digital PDFs directly and supplies page images when OCR fallback triggers |
| **Candidate Scoring** | **`CandidateRankingEngine`** | Deterministic 100-point rubric (`50%` Skills + `25%` Exp + `15%` Ed + `10%` Certs) | **Custom** | Evaluates candidates transparently with human-readable score breakdowns and no black-box bias |
| **Security & RBAC** | **Spring Security `6.4.x` + JJWT `0.12.6`** | BCrypt hashing, stateless JWT verification, `@PreAuthorize` | Reused (Apache-2.0) | Guards API routes and isolates recruiter vs. candidate workflows |
| **Email Dispatch** | **Spring Mail `3.4.3`** | Jakarta Mail SMTP relay with graceful fallback | Reused (Apache-2.0) | Sends application confirmations and shortlist/reject notices |
| **Frontend & PWA** | **React 19 + Bootstrap `5.3.9`** | Responsive grid, custom SVG gauge, CSS custom properties, Service Worker | Reused (MIT) + **Custom UI** | Unified Light/Dark interface, swift Aurora transition, mobile shell, offline PWA manifest |

Full license disclosures live in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

---

## CBSE System Architecture & UML Diagrams

Components communicate solely through standardized **Provides (`o-`)** and **Requires (`)-`)** Java interfaces inside `com.udom.cp316.recruitment.component.api` via **Sequential**, **Hierarchical**, and **Additive** composition patterns.

### 1. UML 2.x Component Diagram

![UML 2.x Component Diagram](deliverables/assets/uml-component-diagram.png)

### 2. Component Interaction Sequence Diagram

![Component Interaction Sequence Diagram](deliverables/assets/component-sequence-diagram.png)

---

## UI Architecture & Verified Screenshots

- **Typography:** Clean geometric `Space Grotesk` headings/body paired with `JetBrains Mono` metrics, pills, and file metadata, plus `Kalam` handwriting styling for structured resume excerpts.
- **System-Sensed Light/Dark Mode + Swift 500ms Aurora Transition:** Listens to `prefers-color-scheme`, synchronizes `[data-theme]` and Bootstrap `data-bs-theme`, renders a Twilight Indigo-Amethyst-Teal dark palette, and sweeps a 500ms luminous Aurora overlay on theme switch.
- **Hero Login & Shuffled Carousel (`LoginPage.tsx`):** 11 career images (`p1.jpg`..`p11.jpg`, excluding logo files) clipped edge-to-edge inside an organic blob with Fisher-Yates randomization on every load and cycle.
- **Public Open Positions Board (`/jobs` & `/open-roles`):** Searchable public role cards across 5 departments (Software Engineering, Digital Platforms, Infrastructure, Data & AI, Cybersecurity) open to guests; authentication is requested only upon clicking **Apply Now**, returning candidates to `/candidate?tab=apply&jobId=<id>`.
- **Review Uploaded Resumes & Full Resume Reader (`/resumes/:id`):** Landing page modal filters applicants by target job (`GET /api/applications/review-options?jobId=<id>`), displays a dropdown when a candidate uploaded multiple CVs or a read-only card for single files, clearly tags recruiter uploads with **Added by Recruiter**, and opens the unsummarized embedded PDF and full extracted text in `/resumes/:id`.
- **Purposive Mobile Shell & Genuine PWA (`< 768px`):** Replaces the desktop rail with a compact top header and fixed bottom tab bar, backed by a full [manifest.webmanifest](frontend/public/manifest.webmanifest) (desktop/mobile screenshots + maskable icons), [sw.js](frontend/public/sw.js), [offline.html](frontend/public/offline.html), browser native install support, and a 5-second bottom-right [PwaInstallBanner.tsx](frontend/src/components/PwaInstallBanner.tsx).

<details open>
<summary><strong>Click to view verified Light, Dark, Open Roles, Review Modal, Full Reader, Candidate & Mobile screenshots</strong></summary>

#### Hero Login (Dark & Light Modes)
![Hero Login Dark](docs/screenshots/01_login_dark.png)
![Hero Login Light](docs/screenshots/01b_login_light.png)

#### Public Open Positions Board (`/jobs` & `/open-roles`, Guests Welcome)
![Open Positions](docs/screenshots/01c_jobs_public.png)

#### Recruiter Pipeline, Review Uploaded Resumes & Full Resume Reader (`/resumes/:id`)
![Recruiter Pipeline Light](docs/screenshots/02_recruiter_dashboard.png)
![Recruiter Pipeline Dark](docs/screenshots/02b_recruiter_dashboard_dark.png)
![Recruiter Table View Dark](docs/screenshots/02d_table_view_dark.png)
![Candidate Detail Modal](docs/screenshots/02c_candidate_detail_modal.png)
![Review Uploaded Resumes Multi-File Modal](docs/screenshots/02f_review_resumes_modal.png)
![Dedicated Full Resume Reader](docs/screenshots/02g_full_resume_reader.png)
![Screen Candidate Resume 5-Row Dropdown](docs/screenshots/02e_screen_resume_dropdown.png)

#### Candidate Portal, Skill Verification Quiz & Purposive Phone Shell (`390x844`)
![Candidate Portal](docs/screenshots/03_candidate_portal.png)
![Skill Verification Quiz Modal](docs/screenshots/02h_skill_check_quiz_modal.png)
![Mobile Phone View](docs/screenshots/05_mobile_recruiter_app.png)
![Mobile Workspace Summary](docs/screenshots/05b_mobile_account.png)

</details>

---

## Prerequisites, Database & Quick Start

### Prerequisites
- **Java JDK 21** (`JAVA_HOME` set to JDK 21) and **Apache Maven 3.9+ / 4.x**
- **Node.js 20+ and npm**
- **PostgreSQL 16 / 18** (`recruitdb`, user `postgres`, password `1234`) or Docker (`docker-compose.yml`), or default offline H2 `MODE=PostgreSQL` fallback

### 1. Start the Backend (Port 8080)

With local PostgreSQL (`recruitdb`):

```powershell
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=postgres"
```

Or via Docker Compose (`postgres` + backend profile):

```powershell
docker compose up -d postgres
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=postgres"
```

Health check: `GET http://127.0.0.1:8080/api/health` -> `{"status":"UP"}`.

### 2. Start the Frontend PWA (Port 5173)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. To build for production (`frontend/dist/`):

```powershell
npm --prefix frontend run build
```

### 3. Seeded Demo Accounts & Rich Variety Dataset (PostgreSQL `recruitdb`)

- **Seeded Roles:** 6 jobs across 5 departments (`Software Engineering`, `Digital Platforms`, `Infrastructure`, `Data & AI`, `Cybersecurity`).
- **Seeded Applications:** 12 realistic screened records with real PDF binaries, full extracted text, `SHORTLISTED`/`SCREENED`/`REJECTED` stages, and both `CANDIDATE` and `RECRUITER` (`Added by Recruiter`) submissions (including multiple uploaded CVs under `Alice Mwita` for `Senior Java & Spring Boot Engineer`).

| Role | Email | Password |
|---|---|---|
| Recruiter | `recruiter@udom.ac.tz` | `Recruiter123!` |
| Candidate | `candidate@udom.ac.tz` | `Candidate123!` |

Sample resumes for manual digital vs. scanned OCR testing are in [sample-resumes/](sample-resumes/).

---

## Automated Unit & Integration Tests

Twenty-one automated JUnit 5 tests cover JWT/RBAC isolation, email verification tokens, Job CRUD conflicts (`409`), digital PDFBox extraction, Tesseract OCR scanned fallback, multi-page bounds, OpenNLP compound-skill deduplication, contextual skill authenticity / anti-keyword-stuffing weighting, server-graded 5-question Skill Check quizzes, HTML SMTP delivery via GreenMail, and typed exception handling:

```powershell
cd backend
mvn test
```

Latest verified result: `Tests run: 21, Failures: 0, Errors: 0, Skipped: 0` (`BUILD SUCCESS`).

---

## REST API Reference

| Method & Endpoint | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | Health check (`{"status":"UP"}`) |
| `POST /api/auth/login` | Public | Authenticate user and receive JWT + `emailVerified` state |
| `POST /api/auth/register` | Public | Register a new `CANDIDATE` (`RECRUITER` blocked `403`) and dispatch verification link |
| `GET /api/auth/verify-email?token={uuid}` | Public | Confirm candidate email verification token |
| `POST /api/auth/resend-verification` | Public / Auth | Re-send HTML email verification link |
| `GET /api/auth/me` | Authenticated | Return current authenticated email |
| `GET /api/jobs`, `GET /api/jobs/{id}` | Public | List active job postings or fetch single role |
| `POST /api/jobs`, `PUT /api/jobs/{id}`, `DELETE /api/jobs/{id}` | `RECRUITER` | Job lifecycle CRUD (`409 Conflict` when applications exist) |
| `POST /api/applications/screen` | Authenticated | Upload `.pdf` resume and run CBSE screening + authenticity check |
| `GET /api/applications` | `RECRUITER` | Search and list ranked candidate applications |
| `GET /api/applications/review-options?jobId={id}` | `RECRUITER` | List applicants who applied under `jobId` with all uploaded resume documents |
| `GET /api/applications/my` | Authenticated | List applications for current candidate |
| `GET /api/applications/{id}` | Authenticated | Fetch application detail + `fullResumeText` + authenticity breakdown |
| `GET /api/applications/{id}/resume?inline={bool}` | Authenticated | Stream stored PDF inline (`inline=true`) or download (`inline=false`) |
| `GET /api/applications/{id}/quiz`, `POST /api/applications/{id}/quiz` | Authenticated | Fetch 5-question role Skill Check quiz and submit answers for grading |
| `GET /api/applications/{id}/verify-github` | `RECRUITER` | Cross-check extracted GitHub profile languages against claimed skills |
| `PATCH /api/applications/{id}/status` | `RECRUITER` | Update status (`SCREENED`, `SHORTLISTED`, `REJECTED`) & send HTML email |

---

## Documentation & Deliverables

Every project report and guide is available both as readable **GitHub Markdown** and formatted **downloadable PDF** (plus Word `.docx` source):

| Document | Readable Markdown | Official PDF Download |
|---|---|---|
| Complete Project & Audit Guide | [PROJECT_COMPLETE_GUIDE.md](docs/PROJECT_COMPLETE_GUIDE.md) | - |
| Technical Architecture Report | [01_Technical_Report.md](deliverables/01_Technical_Report.md) | [Download PDF](deliverables/01_Technical_Report.pdf) |
| Reused Components & Licenses Register | [03_Reused_Components_and_Licenses.md](deliverables/03_Reused_Components_and_Licenses.md) | [Download PDF](deliverables/03_Reused_Components_and_Licenses.pdf) |
| UML 2.x Component & Sequence Diagrams | [04_UML_Component_Diagram.md](deliverables/04_UML_Component_Diagram.md) | [Download PDF](deliverables/04_UML_Component_Diagram.pdf) |
| Installation & Integration Evidence | [05_Installation_and_Integration_Evidence.md](deliverables/05_Installation_and_Integration_Evidence.md) | [Download PDF](deliverables/05_Installation_and_Integration_Evidence.pdf) |
| Integration Test Cases & Results | [06_Integration_Test_Cases_and_Results.md](deliverables/06_Integration_Test_Cases_and_Results.md) | [Download PDF](deliverables/06_Integration_Test_Cases_and_Results.pdf) |
| Working Demonstration Guide | [07_Working_Demonstration_Guide.md](deliverables/07_Working_Demonstration_Guide.md) | [Download PDF](deliverables/07_Working_Demonstration_Guide.pdf) |
| Third-Party Licenses Register | [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) | - |

---

## Contributors

This project was designed and built collaboratively by:

1. **Collin Agaba**
2. **Daniel Elias**
3. **Witness Joshua**
4. **George Mwaluko**
5. **Dominic Nazareth**
