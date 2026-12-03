# Verification Scripts and Test Evidence

> **Readable Markdown Edition** | [Download Official PDF Version](03_Verification_Scripts_and_Test_Evidence.pdf) | [Technical Report (Deliverable 1)](01_Technical_Report.md) | [Consolidated Deliverables (PDF)](02_Consolidated_Deliverables.pdf) | [Back to Project README](../README.md)

---

## Table of Contents

1. [Full Build & Automated Test Script (`scripts/verify-all.ps1`)](#1-full-build--automated-test-script-scriptsverify-allps1)
2. [Live PostgreSQL & REST API Verification Script (`scripts/verify-live-api.ps1`)](#2-live-postgresql--rest-api-verification-script-scriptsverify-live-apips1)
3. [Maven Dependency & Repository Commands](#3-maven-dependency--repository-commands)
4. [JUnit 5 & MockMvc Integration Test Suites](#4-junit-5--mockmvc-integration-test-suites)
5. [References & Appendices](#references)

---

## 1. Full Build & Automated Test Script (`scripts/verify-all.ps1`)

Verifies the Tesseract `eng.traineddata` model, runs `mvn -f backend/pom.xml compile test` (`22 / 22` tests passing across 8 JUnit 5 suites), lists installed frontend npm dependencies, and executes `npm --prefix frontend run build`.

![OCR Model, npm & Vite Production Build Terminal Output](assets/term_tessdata_and_npm.png)

![Maven Surefire 22/22 Tests Passing Terminal Output](assets/term_mvn_test_results.png)

---

## 2. Live PostgreSQL, REST API & UI E2E Verification (`scripts/verify-live-api.ps1` + `scripts/verify-ui-e2e.mjs`)

Probes the live Spring Boot server (`127.0.0.1:8080`) backed by PostgreSQL (`recruitdb`), verifies JWT logins for both Recruiter and Candidate accounts, confirms HTTP `403 Forbidden` isolation on `/api/quiz-bank`, validates `12` screened applications and `60` bank questions across `10` categories, confirms HTTP `200` on `http://localhost:5173`, and executes interactive headless Edge CDP UI checks across `390px`, `768px`, and `1440px` viewports (`0` console errors, `0` clipped badges).

![Live PostgreSQL, REST API & UI E2E Verification Terminal Output](assets/term_live_api_verification.png)

---

## 3. Maven Dependency & Repository Commands

![Maven Dependency Tree Terminal Output](assets/term_mvn_dependency_tree.png)

![Repository Structure Terminal Output](assets/term_git_and_structure.png)

---

## 4. JUnit 5 & MockMvc Integration Test Suites

- `backend/src/test/java/com/udom/cp316/recruitment/QuizBankAndAssessmentIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/ResumeParsingIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/CandidateRankingIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/EmailNotificationIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/AuthIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/ExceptionHandlingIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/JobManagementIntegrationTest.java`
- `backend/src/test/java/com/udom/cp316/recruitment/CandidateRankingEngineUnitTest.java`

---

## References

1. I. Sommerville, *Software Engineering*, 10th ed. Boston, MA, USA: Pearson, 2016, ch. 16.
2. Broadcom / Spring Team, "Spring Boot 3.4.3, Spring Security 6.4, and Spring Mail Reference Documentation," 2025.
3. JUnit Team, "JUnit 5 User Guide & Maven Surefire Plugin 3.5.2," 2025.
