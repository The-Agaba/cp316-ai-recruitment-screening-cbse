# AI-Assisted Recruitment Screening System (CBSE)

**Institution:** The University of Dodoma (College of Informatics and Virtual Education - Department of Computer Science and Engineering)
**Course:** CP 316 - Selected Topics in Software Engineering
**Assignment:** Assignment 1 (Component-Based Software Engineering)
**Group:** Group 5

---

## Group 5 Members

| S/N | Name | Reg. No |
|---|---|---|
| 1 | DANIEL ELIAS | T24-03-10359 |
| 2 | WITNESS JOSHUA | T24-03-16219 |
| 3 | GEORGE MWALUKO | T24-03-20754 |
| 4 | COLLIN AGABA | T24-03-13894 |
| 5 | DOMINIC NAZARETH | T24-03-15493 |

---

## Project Overview

The **AI-Assisted Recruitment Screening System** (web application product name: **TalentScreen**) demonstrates **Component-Based Software Engineering (CBSE)** by composing mature, publicly available open-source software components with an original custom **Candidate Ranking Engine** and standard Java **Provides / Requires** interface adapters.

Key capabilities delivered end-to-end:
1. **Authentication and Role-Based Access Control (RBAC):** Stateless JWT authentication, BCrypt password hashing, and strict role isolation (`RECRUITER` and `CANDIDATE`) powered by **Spring Security 6**. Self-registration is restricted to `CANDIDATE`, and candidates can submit or view only their own applications.
2. **Digital PDF Extraction and Neural OCR Fallback:** **Apache PDFBox 3.0.3** extracts text from digital PDFs (up to 25 pages); when an image-only scanned PDF yields fewer than 30 embedded characters, PDFBox rasterizes up to 5 pages at 220 DPI and delegates sequentially to **Tesseract OCR (Tess4J 5.13.0)**.
3. **NLP Skill and Credential Extraction:** **Apache OpenNLP 2.5.1** (`SimpleTokenizer` + `DictionaryNameFinder`) tokenizes normalized resume text and extracts deduplicated technical skills, education tiers, certifications, and years of experience.
4. **Custom Candidate Ranking Engine (`CandidateRankingEngine`):** Group 5's original deterministic, rule-based decision-support component evaluates candidates on a 100-point weighted rubric (Skills 50%, Experience 25%, Education 15%, Certifications 10%) with NaN/negative sanitization and human-in-the-loop recommendations (`SHORTLIST`, `REVIEW`, `REJECT`).
5. **SMTP Email Notifications:** **Spring Mail** dispatches candidate screening confirmations and Shortlist/Reject status emails over SMTP (external SMTP relay in production, or embedded GreenMail in local dev) with graceful degradation on relay failure.
6. **Unified Theme-Aware PWA & Purposive Mobile Web UI:** Features a custom theme-matched **TalentScreen** brand mark and slogan (*"Right Talent. Right Role."*), full-bleed Hero Login & Candidate Registration page (11-image Fisher-Yates shuffled carousel filled edge-to-edge inside an organic blob with zero Home clutter), dedicated public `/jobs` directory with sign-in redirect flow, cohesive Desktop Left Icon Rail + Card/Table Recruiter Pipeline + semicircular `ScoreGauge` Candidate Inspection Modal + Candidate Portal, swift **500ms Aurora Transition (Living Light Effect)** synchronized with browser `prefers-color-scheme`, purposive `< 768px` fixed bottom mobile navigation bar, and full installable **PWA** support (`manifest.webmanifest`, icons, and `/sw.js` service worker).

---

## Is AI Adopted? Reused AI / NLP / OCR vs. Custom Components

Yes, **AI/NLP and Neural OCR capabilities are adopted through reused open-source CBSE components**, paired intentionally with a transparent **deterministic rule-based scoring engine** authored by Group 5:

| Layer | Component | Adopted AI / Engineering Technique | Reused vs. Custom | Role in Pipeline |
|---|---|---|---|---|
| **Natural Language Processing (NLP)** | **Apache OpenNLP `2.5.1`** | Tokenization (`SimpleTokenizer`) and Named-Entity Recognition (`DictionaryNameFinder`) across multi-word technical skills and certifications | **Reused** (Apache-2.0) | Extracts structured candidate skills, certifications, education tier, and experience years from unstructured resume text |
| **Optical Character Recognition (OCR / Vision AI)** | **Tesseract OCR `5.x` (via Tess4J `5.13.0`)** | LSTM deep-learning text recognition engine (`eng.traineddata` fast neural model) | **Reused** (Apache-2.0) | Recovers readable resume text from scanned image-only PDFs where embedded digital text is absent |
| **Document Parsing & Rasterization** | **Apache PDFBox `3.0.3`** | PDF byte-stream validation (`%PDF-`), text stripping, and 220 DPI RGB rendering | **Reused** (Apache-2.0) | Reads digital resumes directly and supplies rasterized page images to Tesseract OCR when needed |
| **Decision-Support Ranking** | **Candidate Ranking Engine (`CandidateRankingEngine`)** | Deterministic weighted scoring (`50%` Skills + `25%` Experience + `15%` Education + `10%` Certifications) | **Custom (Group 5)** | Scores extracted candidate signals against job criteria transparently without opaque black-box bias |
| **Security & Auth** | **Spring Security `6.4.x` + JJWT `0.12.6`** | BCrypt hashing, stateless JWT bearer verification, and `@PreAuthorize` RBAC | **Reused** (Apache-2.0) | Protects API routes, enforces role separation, and isolates candidate data |
| **Messaging** | **Spring Mail `3.4.3`** | Jakarta Mail SMTP transport | **Reused** (Apache-2.0) | Sends application confirmations and shortlist/reject status emails with additive graceful degradation |
| **Web UI Framework** | **Bootstrap `5.3.9` + React-Bootstrap `2.10.10`** | Responsive grid, modals, tables, badges, and theme tokens | **Reused** (MIT) | Powers the responsive UI across desktop, tablet, and mobile viewports |
| **Adapters & Orchestrator** | **`ResumeScreeningOrchestrator` & Adapters** | GoF Adapter pattern + Sequential / Hierarchical / Additive CBSE composition | **Custom (Group 5)** | Decouples third-party vendor libraries behind clean Java `Provides`/`Requires` interfaces |

> **Why Pair Reused AI Components with a Deterministic Ranking Engine?** Calling external paid LLM APIs introduces API-key dependency, non-deterministic hallucinations, latency spikes, and GDPR/privacy risks with applicant PII. By integrating **Apache OpenNLP** and **Tesseract OCR (LSTM)** locally alongside an explainable `CandidateRankingEngine`, the platform works offline with deterministic auditability while respecting every CBSE interface boundary.

Full third-party license notices are maintained in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

---

## CBSE System Architecture & UML Diagrams

Every component is modeled using standard **UML 2.x Component Diagram** notation (`Provides` ball `o-` and `Requires` socket `)-`), cleanly separating reused off-the-shelf components, adapter/orchestration glue code, and custom business logic.

### 1. UML 2.x Component Diagram

![UML 2.x Component Diagram](deliverables/assets/uml-component-diagram.png)

### 2. Component Interaction Sequence Diagram

![Component Interaction Sequence Diagram](deliverables/assets/component-sequence-diagram.png)

### Composition Patterns Applied
- **Sequential Composition:** `Apache PDFBox` -> conditional `Tesseract OCR` (skipped automatically when embedded digital text >= 30 characters) -> `Apache OpenNLP`.
- **Hierarchical Composition:** `ResumeScreeningOrchestrator` invokes `CandidateRankingComponent` and `CandidateApplicationRepository` (Spring Data JPA).
- **Additive Composition:** `EmailNotificationComponent` (Spring Mail) dispatches SMTP notifications with graceful degradation so an SMTP outage never breaks core screening or database persistence.

---

## UI Architecture: Unified Color System, Swift Aurora Transition, Dedicated Jobs & PWA

- **Brand Identity (`BrandLogo.tsx`):** Displays the theme-matched TalentScreen emblem and slogan *"Right Talent. Right Role."* consistently across the Hero Login header, Desktop AppShell, and compact Mobile header (with drop-in support for `frontend/src/assets/images/logo.png`).
- **Browser-Sensed Dark & Light Mode (`ThemeContext.tsx`):** Automatically detects `window.matchMedia('(prefers-color-scheme: dark)')` on initial load and responds live to OS/browser theme changes unless toggled manually (persisted in `localStorage` under `talentscreen_theme`). Uses rich cobalt, cyan, indigo, emerald, amber, and rose semantics across both Light and deep-navy Dark themes.
- **Swift Aurora Transition (Living Light Effect):** Switching modes triggers a swift **500ms** full-screen luminous Aurora wave sweep (`cubic-bezier(0.22, 1, 0.36, 1)`) while swapping themes smoothly at `170ms` alongside a rotating Sun/Moon toggle icon.
- **Hero Login & Full-Bleed 11-Slide Carousel (`LoginPage.tsx`):** Integrates 11 career/hiring images (`frontend/src/assets/images/p1.jpg` through `p11.jpg`, excluding logo files) inside an enlarged organic SVG blob using `preserveAspectRatio="xMidYMid slice"` (filling the cutout edge-to-edge with zero white bars). Slides are Fisher-Yates shuffled on load and after each cycle.
- **Dedicated Open Positions Page (`/jobs` -> `JobsPage.tsx`):** Allows guests and signed-in users to search and filter openings by department/skill; clicking *Sign In to Apply* directs guests to `/login?mode=login&redirect=/candidate&jobId=<id>` and returns candidates directly to their selected role.
- **Unified Workspace Shell & Purposive Mobile UX (`AppShell.tsx`, `CandidateDetailModal.tsx`, `ScoreGauge.tsx`):** Desktop uses a 72px slim left icon rail, unified topbar, horizontal Pipeline Summary Strip, Grid/Table toggle, and an interactive Candidate Detail Modal with a semicircular radial `ScoreGauge`. Viewports below `768px` switch purposively to a compact mobile header and fixed bottom tab bar (`Pipeline`, `Screen`, `Jobs`, `Account` for Recruiters; `My Apps`, `Apply`, `Open Jobs`, `Account` for Candidates).
- **Installable Progressive Web App (PWA):** Includes [manifest.webmanifest](frontend/public/manifest.webmanifest), anti-aliased `192x192` / `512x512` / maskable PNG icons in [frontend/public/icons/](frontend/public/icons/), a network-first service worker in [sw.js](frontend/public/sw.js), and `beforeinstallprompt` handling in [usePwaInstall.ts](frontend/src/hooks/usePwaInstall.ts).

---

## Verified UI Screenshots

### Hero Login (Dark & Light Modes)
![Hero Login Dark](docs/screenshots/01_login_dark.png)
![Hero Login Light](docs/screenshots/01b_login_light.png)

### Dedicated Open Positions Page (`/jobs`)
![Available Job Positions](docs/screenshots/01c_jobs_public.png)

### Recruiter Pipeline (Unified Light & Dark Modes + Detail Modal Gauge)
![Recruiter Pipeline Light](docs/screenshots/02_recruiter_dashboard.png)
![Recruiter Pipeline Dark](docs/screenshots/02b_recruiter_dashboard_dark.png)
![Candidate Detail Modal with Semicircular ScoreGauge](docs/screenshots/02c_candidate_detail_modal.png)

### Candidate Portal & Purposive Mobile Phone Shell (`390x844`)
![Candidate Portal](docs/screenshots/03_candidate_portal.png)
![Mobile Phone Purposive Recruiter View](docs/screenshots/05_mobile_recruiter_app.png)

---

## Prerequisites, Database Configuration, and Quick Start

### Prerequisites
- **Java JDK 21** (`JAVA_HOME` configured to JDK 21)
- **Apache Maven 3.9+ / 4.x**
- **Node.js 20+ and npm**
- **PostgreSQL 16 / 18** (`recruitdb`, username `postgres`, password `1234`) or Docker (`docker-compose.yml`), or default offline H2 `MODE=PostgreSQL` for zero-setup evaluation.

### Database & Environment Configuration

`application-postgres.properties` defaults directly to local PostgreSQL:
- **URL:** `jdbc:postgresql://localhost:5432/recruitdb`
- **Database:** `recruitdb`
- **Username:** `postgres`
- **Password:** `1234` (override via `SPRING_DATASOURCE_PASSWORD` in production)

All configurable environment variables are listed in [.env.example](.env.example).

### 1. Start the Spring Boot Backend (Port 8080)

With local PostgreSQL (`recruitdb`):

```powershell
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=postgres"
```

Or using Docker Compose for PostgreSQL:

```powershell
docker compose up -d postgres
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=postgres"
```

Or zero-dependency H2 `MODE=PostgreSQL` fallback:

```powershell
cd backend
mvn spring-boot:run
```

Health verification: `GET http://127.0.0.1:8080/api/health` -> `{"status":"UP"}`.

### 2. Start the React + Bootstrap 5 Frontend (Port 5173)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 3. Production Build

```powershell
npm --prefix frontend run build
```

### 4. Local Seeded Accounts (Development Only)

Seeded automatically on an empty database by `DataSeeder.java`:

| Role | Email | Password |
|---|---|---|
| Recruiter (Admin) | `recruiter@udom.ac.tz` | `Recruiter123!` |
| Candidate | `candidate@udom.ac.tz` | `Candidate123!` |

Sample resumes for manual testing live in [sample-resumes/](sample-resumes/) (`alice_senior_java_dev.pdf`, `bob_junior_dev.pdf`, `carol_scanned_resume.pdf`, `invalid_corrupt_resume.txt`).

---

## Running Automated Unit and Integration Tests

The backend includes **18 automated tests** across 7 JUnit 5 test classes verifying authentication, RBAC and candidate isolation, Job CRUD, digital PDF parsing, scanned-image OCR fallback, large multi-page PDFs, OpenNLP deduplication, `CandidateRankingEngine` scoring/sanitization guards, real SMTP delivery (GreenMail), and typed component exception handling:

```powershell
cd backend
mvn test
```

Verified result: `Tests run: 18, Failures: 0, Errors: 0, Skipped: 0` (`BUILD SUCCESS`).

---

## REST API Reference

| Method & Endpoint | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | Backend health check (`{"status":"UP"}`) |
| `POST /api/auth/login` | Public | Authenticate user and receive stateless JWT + role |
| `POST /api/auth/register` | Public | Register a new `CANDIDATE` account (`RECRUITER` blocked with HTTP `403`) |
| `GET /api/auth/me` | Authenticated | Return current authenticated email |
| `GET /api/jobs`, `GET /api/jobs/{id}` | Public | List active job postings or fetch by ID |
| `POST /api/jobs`, `PUT /api/jobs/{id}`, `DELETE /api/jobs/{id}` | `RECRUITER` | Full job posting lifecycle (`409 Conflict` when applications exist) |
| `POST /api/applications/screen` | Authenticated | Upload `.pdf` resume and execute full CBSE screening pipeline |
| `GET /api/applications` | `RECRUITER` | Search and list ranked candidate applications |
| `GET /api/applications/my` | Authenticated | List applications submitted by the signed-in candidate |
| `GET /api/applications/{id}` | Authenticated | View application details (owner or `RECRUITER` only) |
| `PATCH /api/applications/{id}/status` | `RECRUITER` | Update status (`SCREENED`, `SHORTLISTED`, `REJECTED`) and notify by email |

---

## Production Readiness Checklist

1. **External Secrets & Seed Control:** Override `APP_JWT_SECRET`, `SPRING_DATASOURCE_PASSWORD`, `APP_MAIL_EMBEDDED=false`, and real SMTP relay credentials via environment variables, and disable or replace seeded demo accounts before public launch.
2. **Versioned Database Migrations:** Introduce Flyway or Liquibase migrations on `recruitdb` instead of `spring.jpa.hibernate.ddl-auto=update`.
3. **HTTPS Reverse Proxy:** Serve the compiled `frontend/dist/` bundle behind HTTPS (Nginx/Caddy) with strict `APP_CORS_ALLOWED_ORIGINS`.
4. **Configurable Skill Dictionary & Audit Log:** Externalize `OpenNlpSkillExtractorAdapter` dictionaries and store persistent audit trails for recruiter decisions.

---

## Repository Structure and Assignment Deliverables

```text
.
|-- backend/                   Spring Boot 3 (Java 21) CBSE backend, adapters, PostgreSQL config, 18 tests
|-- frontend/                  React 19 + TypeScript + Bootstrap 5 web app (TalentScreen) with Aurora theme
|-- sample-resumes/            Digital PDF, scanned image PDF, and invalid file samples
|-- docs/                      Complete audit guide and verified UI screenshots
|-- deliverables/              Formatted monochrome assignment documents (DOCX, PDF, UML diagrams, evidence)
|-- .env.example               Environment variable configuration reference
|-- docker-compose.yml         Optional PostgreSQL 16 container definition (recruitdb)
|-- THIRD_PARTY_LICENSES.md    Full open-source component license register
`-- README.md                  Comprehensive project documentation
```

### Deliverables Checklist (Every Document Includes Full 1-Page UDOM Group 5 Cover Page)
1. **Technical Report (<= 15 main-body pages excluding appendices):** [01_Technical_Report.pdf](deliverables/01_Technical_Report.pdf) / [01_Technical_Report.docx](deliverables/01_Technical_Report.docx)
2. **Complete Source Code:** [backend/](backend/) and [frontend/](frontend/)
3. **Reused Components & Licenses Register:** [03_Reused_Components_and_Licenses.pdf](deliverables/03_Reused_Components_and_Licenses.pdf) / [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)
4. **UML 2.x Component Diagram:** [04_UML_Component_Diagram.pdf](deliverables/04_UML_Component_Diagram.pdf) / [uml-component-diagram.png](deliverables/assets/uml-component-diagram.png) / [uml-component-diagram.puml](deliverables/assets/uml-component-diagram.puml)
5. **Installation & Integration Evidence:** [05_Installation_and_Integration_Evidence.pdf](deliverables/05_Installation_and_Integration_Evidence.pdf)
6. **Integration Test Cases & Results:** [06_Integration_Test_Cases_and_Results.pdf](deliverables/06_Integration_Test_Cases_and_Results.pdf)
7. **Working Demonstration Guide:** [07_Working_Demonstration_Guide.pdf](deliverables/07_Working_Demonstration_Guide.pdf)
