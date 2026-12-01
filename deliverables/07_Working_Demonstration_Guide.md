# Working Demonstration Guide

> **Readable Markdown Edition** | [Download Official PDF Version](07_Working_Demonstration_Guide.pdf) | [Back to Project README](../README.md)

---

## 1. Launching the Application for Demonstration

```text
# Terminal 1 - Start Spring Boot Backend (Java 21, H2 PostgreSQL mode + GreenMail SMTP) cd backend mvn spring-boot:run  # Terminal 2 - Start React + Bootstrap 5 Frontend (Port 5173) cd frontend npm install npm run dev # Open browser at http://localhost:5173
```

## 2. Live Step-by-Step Demonstration Script (5-7 Minutes)

Step 1 - Hero Authentication & Open Roles (1 min): On the TalentScreen hero Login page (/login), cycle the 4-image organic-blob showcase, click OPEN ROLES to preview seeded jobs, then sign in as Recruiter (recruiter@udom.ac.tz) so Spring Security issues a stateless JWT.

Step 2 - Job Posting Management (0.5 min): Show the color-coded 4-metric KPI strip and Create/Edit/Delete Job Posting modal in the Recruiter Dashboard.

Step 3 - Digital PDF & Scanned OCR Fallback (1.5 min): Upload sample-resumes/alice_senior_java_dev.pdf (parsed directly by Apache PDFBox, score 92.2 SHORTLIST) and sample-resumes/carol_scanned_resume.pdf (automatically triggers 220 DPI rasterization and Tesseract OCR fallback, score 53.7 REVIEW).

Step 4 - Ranking, Shortlisting & SMTP Notification (1 min): Expand Alice's 50/25/15/10 score breakdown bars, click Shortlist -> Confirm & Notify -> dispatch real SMTP email via Spring Mail.

Step 5 - Exception Handling & Candidate Portal (1.5 min): Sign out, sign in as Candidate (candidate@udom.ac.tz) to verify isolated self-service submissions and /dashboard RBAC redirect, and verify exception handling tests (TC-07 to TC-10, TC-17).

## 3. Suggested Group 5 Presentation Role Allocation & Lecturer Q&A Prep

Q: Is this a trained ML model? No. It uses Apache OpenNLP tokenization and dictionary-based entity matching paired with a deterministic, explainable 50/25/15/10 rule-based decision-support engine for human review.

Q: Why wrap libraries behind Java interfaces? To follow CBSE Provides/Requires principles: any component (e.g., PDFBox or Spring Mail) can be swapped without modifying CandidateRankingEngine or controllers.
