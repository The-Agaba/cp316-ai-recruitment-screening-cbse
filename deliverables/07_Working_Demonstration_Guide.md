# Working Demonstration Guide

> **Readable Markdown Edition** | [Download Official PDF Version](07_Working_Demonstration_Guide.pdf) | [Back to Project README](../README.md)

---

## 1. Launching the Application for Demonstration

```text
# Terminal 1 - Start Spring Boot Backend (Java 21 + PostgreSQL 18 recruitdb) cd backend mvn spring-boot:run "-Dspring-boot.run.profiles=postgres" # (Or run 'mvn spring-boot:run' for offline H2 PostgreSQL compatibility mode)  # Terminal 2 - Start React 19 PWA Frontend (Port 5173) cd frontend npm install npm run dev # Open browser at http://localhost:5173 (or install as PWA via browser prompt / 5s banner)
```

## 2. Live Step-by-Step Demonstration Script (5-7 Minutes)

Step 1 - Hero Login, Public Open Roles & PWA Banner (1 min): On /login, cycle the 11-slide organic-blob showcase and toggle Dark/Light mode via the 500ms Aurora transition. Navigate to /jobs (or /open-roles) without signing in to inspect all 6 roles across 5 departments; click Apply Now on any card to trigger auth gating, note the 5-second bottom-right PWA install banner, then sign in as Recruiter (recruiter@udom.ac.tz / Recruiter123!).

Step 2 - Pipeline Overview & Provenance Badges (1 min): Inspect the 6-card KPI strip, Grid/Table toggle, Stage filters, and Added by Recruiter badges alongside candidate self-submissions across 12 seeded applications.

Step 3 - Review Uploaded Resumes & Full Resume Reader (1.5 min): Click Review Uploaded Resumes on the landing toolbar, pick Senior Java & Spring Boot Engineer, select Alice Mwita (2 files), switch between her candidate-submitted and recruiter-added CVs in the document dropdown, and click Open Resume to Review to inspect the full PDF and extracted text at /resumes/:id.

Step 4 - Icon-Bar Manual Screening (PDFBox + OCR + OpenNLP) (1 min): Use the left icon rail Screen tab (/dashboard?tab=screen) with its 5-row scrollable candidate dropdown to upload sample-resumes/carol_scanned_resume.pdf (automatically triggering Tesseract OCR fallback) and show it is marked Added by Recruiter; trigger Shortlist -> Confirm & Notify to dispatch SMTP email via Spring Mail.

Step 5 - Candidate Portal & Automated Verification (1.5 min): Sign out, sign in as Demo Candidate (candidate@udom.ac.tz / Candidate123!) to show isolated personal applications and /dashboard RBAC protection, then reference the 18/18 passing Maven tests.

## 3. Visual Walkthrough Screens

Public Open Positions (/jobs) with Department Filtering & 5s Bottom-Right PWA Banner.

Review Uploaded Resumes Modal (Target Job -> Applicant -> Multi-File Document Dropdown).

Full Resume Reader (/resumes/:id) with Embedded PDF Document and Recruiter Actions.

## 4. Suggested Group 5 Presentation Role Allocation & Lecturer Q&A Prep

Q: Is this a trained ML model? No. It uses Apache OpenNLP tokenization and dictionary-based entity matching paired with a deterministic, explainable 50/25/15/10 rule-based decision-support engine for human review.

Q: Why wrap libraries behind Java interfaces? To follow CBSE Provides/Requires principles: any component (e.g., PDFBox or Spring Mail) can be swapped without modifying CandidateRankingEngine or controllers.

## Verified UI & PWA Screenshots

![Hero Login Dark](../docs/screenshots/01_login_dark.png)

![Public Open Positions Board](../docs/screenshots/01c_jobs_public.png)

![Recruiter Dashboard Dark](../docs/screenshots/02b_recruiter_dashboard_dark.png)

![Candidate Detail Inspection & Skill Authenticity](../docs/screenshots/02c_candidate_detail_modal.png)

![Review Uploaded Resumes Modal](../docs/screenshots/02f_review_resumes_modal.png)

![Full Resume Reader](../docs/screenshots/02g_full_resume_reader.png)

![Candidate Portal](../docs/screenshots/03_candidate_portal.png)

![Skill Verification Quiz Modal](../docs/screenshots/02h_skill_check_quiz_modal.png)

![Mobile Phone PWA Shell](../docs/screenshots/05_mobile_recruiter_app.png)
