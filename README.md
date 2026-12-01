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

The **AI-Assisted Recruitment Screening System** demonstrates systematic **Component-Based Software Engineering (CBSE)** by composing six publicly available, independently developed open-source components with an original custom **Candidate Ranking Engine** and explicit Java **Provides / Requires** interface adapters.

The application automates end-to-end candidate screening across heterogeneous PDF resumes:
1. **Authentication and RBAC:** Stateless JWT authentication and role separation (`RECRUITER` and `CANDIDATE`) powered by **Spring Security 6**.
2. **Digital PDF Extraction and OCR Fallback:** **Apache PDFBox 3.0.3** extracts text from digital PDFs; when an image-only scanned PDF yields fewer than 30 characters, PDFBox renders pages at 220 DPI and delegates sequentially to **Tesseract OCR (Tess4J 5.13.0)**.
3. **NLP Skill and Credential Extraction:** **Apache OpenNLP 2.5.1** (`SimpleTokenizer` + `DictionaryNameFinder`) extracts technical skills, education level, certifications, and years of experience.
4. **Original Custom Ranking Engine (`CandidateRankingEngine`):** Group 5's original business component evaluates candidates on a transparent 100-point rubric (Skills 50%, Experience 25%, Education 15%, Certifications 10%) and assigns `SHORTLIST`, `REVIEW`, or `REJECT`.
5. **SMTP Email Notifications:** **Spring Mail** sends screening and shortlisting updates over real SMTP (backed locally by **GreenMail** with a built-in Outbox viewer).
6. **Interactive React + Bootstrap 5 UI:** Provides a Recruiter Workspace, Candidate Portal, live **CBSE Component Interaction Trace**, live **Component Registry**, and **Task 5 Fault Simulator**.

---

## Integrated Components (Reused and Custom)

| Component | Type | Purpose | Version | License | Official Source Repository | Package Registry |
|---|---|---|---|---|---|---|
| **Apache PDFBox** | Reused | Extract text from PDFs and render scanned pages at 220 DPI | `3.0.3` | Apache-2.0 | [github.com/apache/pdfbox](https://github.com/apache/pdfbox) | [Maven Central](https://central.sonatype.com/artifact/org.apache.pdfbox/pdfbox/3.0.3) |
| **Tesseract OCR (Tess4J)** | Reused | Optical Character Recognition for scanned image-only resumes | `5.13.0` (Tesseract `5.x`) | Apache-2.0 | [github.com/tesseract-ocr/tesseract](https://github.com/tesseract-ocr/tesseract) / [tess4j](https://github.com/nguyenq/tess4j) | [Maven Central](https://central.sonatype.com/artifact/net.sourceforge.tess4j/tess4j/5.13.0) |
| **Apache OpenNLP** | Reused | NLP tokenization and dictionary-based skill/certification extraction | `2.5.1` | Apache-2.0 | [github.com/apache/opennlp](https://github.com/apache/opennlp) | [Maven Central](https://central.sonatype.com/artifact/org.apache.opennlp/opennlp-tools/2.5.1) |
| **Spring Security** | Reused | BCrypt hashing, JWT verification, and RBAC authorization | `6.4.x` (Spring Boot `3.4.3`) | Apache-2.0 | [github.com/spring-projects/spring-security](https://github.com/spring-projects/spring-security) | [Maven Central](https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-security) |
| **Spring Mail** | Reused | Jakarta Mail SMTP transport for recruitment notifications | `3.4.3` | Apache-2.0 | [github.com/spring-projects/spring-boot](https://github.com/spring-projects/spring-boot) | [Maven Central](https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-mail) |
| **Bootstrap 5 & React-Bootstrap** | Reused | Responsive UI grid, cards, tables, modals, and alert components | `5.3.9` / `2.10.10` | MIT | [github.com/twbs/bootstrap](https://github.com/twbs/bootstrap) | [npm](https://www.npmjs.com/package/bootstrap) |
| **Candidate Ranking Engine** | Custom (Group 5) | Multi-factor candidate scoring (50/25/15/10 weights) and recommendations | `1.0.0` | Academic | [CandidateRankingEngine.java](backend/src/main/java/com/udom/cp316/recruitment/component/custom/CandidateRankingEngine.java) | Internal Java Component |
| **CBSE Adapters & Orchestrator** | Custom (Group 5) | Glue code implementing Provides/Requires contracts, trace capture, and exception attribution | `1.0.0` | Academic | [ResumeScreeningOrchestrator.java](backend/src/main/java/com/udom/cp316/recruitment/service/ResumeScreeningOrchestrator.java) | Internal Spring Service |

Full third-party license notices are documented in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

---

## CBSE System Architecture

![UML 2.x Component Diagram](deliverables/assets/uml-component-diagram.png)

### Composition Patterns Applied
- **Sequential Composition:** `Apache PDFBox` -> conditional `Tesseract OCR` -> `Apache OpenNLP`.
- **Hierarchical Composition:** `ResumeScreeningOrchestrator` invokes `CandidateRankingComponent` and `CandidateApplicationRepository` (Spring Data JPA).
- **Additive Composition:** `EmailNotificationComponent` (Spring Mail) attaches email alerts with graceful degradation so an SMTP failure never crashes core screening persistence.

---

## Prerequisites and Quick Start

### Prerequisites
- **Java JDK 21** (`JAVA_HOME` pointing to JDK 21)
- **Apache Maven 3.9+ / 4.x**
- **Node.js 20+ and npm**
- **Docker (optional):** Only required if running the standalone PostgreSQL 16 profile (`docker-compose.yml`). By default, the backend uses H2 in `MODE=PostgreSQL` with an embedded GreenMail SMTP server so everything works immediately offline.

### 1. Start the Spring Boot Backend (Port 8080)

```powershell
cd backend
mvn spring-boot:run
```

To run against PostgreSQL 16 instead of the default zero-setup H2 PostgreSQL-compatibility mode:

```powershell
docker compose up -d postgres
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=postgres"
```

### 2. Start the React + Bootstrap 5 Frontend (Port 5173)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 3. Demo Accounts

| Role | Email | Password |
|---|---|---|
| Recruiter (Admin) | `recruiter@udom.ac.tz` | `Recruiter123!` |
| Candidate | `candidate@udom.ac.tz` | `Candidate123!` |

One-click sign-in buttons for both demo accounts are built directly into the Login page.

---

## Running Automated Integration Tests

The backend includes 10 automated integration tests across 5 JUnit 5 test suites covering authentication, digital PDF parsing, scanned-image OCR fallback, candidate ranking, real SMTP delivery (GreenMail), and component exception handling:

```powershell
cd backend
mvn test
```

Latest verified result: `Tests run: 10, Failures: 0, Errors: 0, Skipped: 0` (`BUILD SUCCESS`).

---

## Live Demonstration and Exception Handling Walkthrough

1. Sign in as **Demo Recruiter** and open **CBSE Component Registry** to inspect live component metadata and repository links.
2. In **Recruiter Workspace**, select **Senior Java & Spring Boot Engineer** and click **Run Demo** on:
   - `alice_senior_java_dev.pdf`: Demonstrates `PDFBOX_TEXT` -> `Apache OpenNLP` -> `CandidateRankingEngine` (>90 score).
   - `carol_scanned_resume.pdf`: Demonstrates image-only PDF fallback (`Apache PDFBox` 220 DPI render -> `Tesseract OCR` -> `Apache OpenNLP`).
   - `invalid_corrupt_resume.txt`: Demonstrates `InvalidResumeFormatException` (HTTP 400) attributed to `Apache PDFBox`.
3. Click **Shortlist** on a candidate and open the **Outbox** modal to view the real MIME email delivered over SMTP to GreenMail.
4. Use the **Task 5 Fault Simulator** switches to simulate `OCR Failure` (HTTP 502) and `SMTP Email Failure` (graceful degradation where application status persists while `notificationStatus` records `FAILED`).

---

## Repository Structure and Assignment Deliverables

```text
.
|-- backend/                   Spring Boot 3 (Java 21) CBSE backend and integration tests
|-- frontend/                  React + TypeScript + Bootstrap 5 web application
|-- sample-resumes/            Digital PDF, scanned image PDF, and invalid file samples
|-- deliverables/              All formatted assignment documents (DOCX, PDF, UML, evidence)
|-- docker-compose.yml         Optional PostgreSQL 16 container definition
|-- THIRD_PARTY_LICENSES.md    Full open-source component license register
`-- README.md                  Project overview and setup documentation
```

### Deliverables Checklist (Every Document Includes UDOM Group 5 Cover Page)
1. **Technical Report (<= 15 pages excluding appendices):** [01_Technical_Report.pdf](deliverables/01_Technical_Report.pdf) / [01_Technical_Report.docx](deliverables/01_Technical_Report.docx)
2. **Complete Source Code:** [backend/](backend/) and [frontend/](frontend/)
3. **Reused Components & Licenses Register:** [03_Reused_Components_and_Licenses.pdf](deliverables/03_Reused_Components_and_Licenses.pdf) / [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)
4. **UML 2.x Component Diagram:** [04_UML_Component_Diagram.pdf](deliverables/04_UML_Component_Diagram.pdf) / [uml-component-diagram.png](deliverables/assets/uml-component-diagram.png)
5. **Installation & Integration Evidence:** [05_Installation_and_Integration_Evidence.pdf](deliverables/05_Installation_and_Integration_Evidence.pdf)
6. **Integration Test Cases & Results:** [06_Integration_Test_Cases_and_Results.pdf](deliverables/06_Integration_Test_Cases_and_Results.pdf)
7. **Working Demonstration Guide:** [07_Working_Demonstration_Guide.pdf](deliverables/07_Working_Demonstration_Guide.pdf)
