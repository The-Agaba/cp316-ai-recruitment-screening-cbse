# Consolidated Project Deliverables (Deliverables 2 to 7)

> **Readable Markdown Edition** | [Download Official PDF Version](02_Consolidated_Deliverables.pdf) | [Technical Report (Deliverable 1)](01_Technical_Report.md) | [Back to Project README](../README.md)

---

## Table of Contents

- [Deliverable 2: Complete Application Source Code Inventory](#deliverable-2-complete-application-source-code-inventory)
- [Deliverable 3: List of Reused Components, Source Links, Licenses, and Versions](#deliverable-3-list-of-reused-components-source-links-licenses-and-versions)
- [Deliverable 4: UML 2.x Component Diagram and Interface Specification](#deliverable-4-uml-2x-component-diagram-and-interface-specification)
- [Deliverable 5: Evidence of Component Installation and Integration](#deliverable-5-evidence-of-component-installation-and-integration)
- [Deliverable 6: Integration Test Cases and Execution Results](#deliverable-6-integration-test-cases-and-execution-results)
- [Deliverable 7: Functional System Walkthrough and Visual Evidence](#deliverable-7-functional-system-walkthrough-and-visual-evidence)
- [References](#references)
- [Appendices](#appendices)

---

## Deliverable 2: Complete Application Source Code Inventory

- **Repository:** https://github.com/The-Agaba/cp316-ai-recruitment-screening-cbse
- **Backend:** `backend/` (Java 21, Spring Boot 3.4.3, 55 source files, 8 JUnit 5 test suites)
- **Frontend:** `frontend/` (React 19, TypeScript, Bootstrap 5 PWA, Vite, Vercel & Nginx configs)
- **Deployment:** `docker-compose.yml`, `render.yaml`, `backend/Dockerfile`, `backend/docker-entrypoint.sh`, `frontend/Dockerfile`, `frontend/vercel.json`

![Source Repository Terminal Verification](assets/term_git_and_structure.png)

---

## Deliverable 3: List of Reused Components, Source Links, Licenses, and Versions

| Component Name | Source Repository & Registry | Functional Role | Platform | License | Version |
| --- | --- | --- | --- | --- | --- |
| Apache PDFBox | github.com/apache/pdfbox (Maven Central) | PDF text extraction & 220 DPI rendering | Java 21 / JVM | Apache-2.0 | 3.0.3 |
| Tesseract OCR (Tess4J) | github.com/tesseract-ocr/tesseract & github.com/nguyenq/tess4j | OCR text recovery from scanned PDFs | C++ / Java JNI | Apache-2.0 | 5.x / 5.13.0 |
| Apache OpenNLP | github.com/apache/opennlp (Maven Central) | SimpleTokenizer & DictionaryNameFinder NLP | Java 21 / JVM | Apache-2.0 | 2.5.1 |
| Spring Security | github.com/spring-projects/spring-security (Maven Central) | Stateless JWT, BCrypt, RBAC, CORS | Java 21 / Spring | Apache-2.0 | 6.4.x |
| Spring Mail | github.com/spring-projects/spring-boot (Maven Central) | Jakarta Mail SMTP HTML notifications | Java 21 / Spring | Apache-2.0 | 3.4.3 |
| Bootstrap 5 | github.com/twbs/bootstrap (npm) | Responsive UI layout, modals, cards, tables | TypeScript / React | MIT | 5.3.9 |

Full license notices are archived in [THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md).

---

## Deliverable 4: UML 2.x Component Diagram and Interface Specification

![UML 2.x Component Diagram](assets/uml-component-diagram.png)

![Component Interaction Sequence Diagram](assets/component-sequence-diagram.png)

---

## Deliverable 5: Evidence of Component Installation and Integration

![Maven Dependency Tree Terminal Capture](assets/term_mvn_dependency_tree.png)

![OCR Model, npm & Production Build Terminal Capture](assets/term_tessdata_and_npm.png)

![Live PostgreSQL & REST API Verification Terminal Capture](assets/term_live_api_verification.png)

---

## Deliverable 6: Integration Test Cases and Execution Results

All **22 / 22** automated unit and integration tests across 8 test classes passed with zero failures and zero errors (`TC-01` through `TC-18`, including `QuizBankAndAssessmentIntegrationTest`).

![Maven Surefire Test Execution Terminal Capture](assets/term_mvn_test_results.png)

---

## Deliverable 7: Functional System Walkthrough and Visual Evidence

- **Authentication & Public Roles:** ![Login](../docs/screenshots/01_login_dark.png) ![Public Jobs](../docs/screenshots/01c_jobs_public.png)
- **Recruiter Pipeline & Candidate Detail Modal:** ![Recruiter Pipeline](../docs/screenshots/02b_recruiter_dashboard_dark.png) ![Candidate Detail Modal](../docs/screenshots/02c_candidate_detail_modal.png)
- **Resume Review & Full Resume Reader:** ![Review Resumes Modal](../docs/screenshots/02f_review_resumes_modal.png) ![Full Resume Reader](../docs/screenshots/02g_full_resume_reader.png)
- **60-Question Bank & Job Quiz Configurator:** ![Question Bank](../docs/screenshots/11_recruiter_question_bank.png) ![Job Quiz Configurator](../docs/screenshots/02i_job_quiz_configurator.png)
- **Candidate Portal & Timed Skill Check:** ![Candidate Portal](../docs/screenshots/03_candidate_portal.png) ![Timed Skill Check](../docs/screenshots/02h_skill_check_quiz_modal.png)
- **Mobile PWA & Dedicated Mobile Candidate Profile Page:** ![Mobile Recruiter](../docs/screenshots/05_mobile_recruiter_app.png) ![Mobile Candidate Profile](../docs/screenshots/05c_mobile_candidate_profile.png)

---

## References

See the numbered IEEE-style reference list in [02_Consolidated_Deliverables.pdf](02_Consolidated_Deliverables.pdf) and [01_Technical_Report.md](01_Technical_Report.md#references).

---

## Appendices

- **Appendix A:** Portable Deployment & Environment Matrix (Local, Render + Vercel, Docker Compose)
- **Appendix B:** Seeded Evaluation Dataset Summary (6 jobs, 12 screened PDF applications, 60 multi-domain assessment questions)
