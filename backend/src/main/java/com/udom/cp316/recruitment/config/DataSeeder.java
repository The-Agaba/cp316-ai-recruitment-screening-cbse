package com.udom.cp316.recruitment.config;

import com.udom.cp316.recruitment.entity.ApplicationStatus;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.entity.User;
import com.udom.cp316.recruitment.entity.UserRole;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
import com.udom.cp316.recruitment.repository.UserRepository;
import com.udom.cp316.recruitment.service.ResumeScreeningOrchestrator;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {

        private final UserRepository userRepository;
        private final JobPostingRepository jobPostingRepository;
        private final CandidateApplicationRepository applicationRepository;
        private final ResumeScreeningOrchestrator screeningOrchestrator;
        private final PasswordEncoder passwordEncoder;
        private final Environment environment;

        public DataSeeder(
                        UserRepository userRepository,
                        JobPostingRepository jobPostingRepository,
                        CandidateApplicationRepository applicationRepository,
                        ResumeScreeningOrchestrator screeningOrchestrator,
                        PasswordEncoder passwordEncoder,
                        Environment environment) {
                this.userRepository = userRepository;
                this.jobPostingRepository = jobPostingRepository;
                this.applicationRepository = applicationRepository;
                this.screeningOrchestrator = screeningOrchestrator;
                this.passwordEncoder = passwordEncoder;
                this.environment = environment;
        }

        @Override
        public void run(String... args) {
                seedUserIfMissing("Recruiter Admin", "recruiter@udom.ac.tz", "Recruiter123!", UserRole.RECRUITER);
                seedUserIfMissing("Demo Candidate", "candidate@udom.ac.tz", "Candidate123!", UserRole.CANDIDATE);

                Map<String, JobPosting> jobsByTitle = new HashMap<>();
                for (JobPosting existing : jobPostingRepository.findAll()) {
                        jobsByTitle.put(existing.getTitle().toLowerCase(Locale.ROOT), existing);
                }

                // Preserve original 3 core jobs first in exact order for integration test
                // stability
                ensureJob(
                                jobsByTitle,
                                "Senior Java & Spring Boot Engineer",
                                "Software Engineering",
                                "Dodoma / Hybrid",
                                "Design and build enterprise backend services using Java 21, Spring Boot, PostgreSQL, and containerization.",
                                "Java, Spring Boot, PostgreSQL, Docker, REST APIs",
                                "AWS, Spring Security, Microservices, JUnit",
                                4.0,
                                "Bachelor's Degree",
                                2,
                                "AWS Certified Solutions Architect, Oracle Certified");

                ensureJob(
                                jobsByTitle,
                                "Full-Stack React & Spring Developer",
                                "Digital Platforms",
                                "Dar es Salaam / Remote",
                                "Build responsive React + Bootstrap web interfaces backed by secure Spring Boot REST APIs.",
                                "Java, Spring Boot, React, TypeScript, Bootstrap, SQL",
                                "Git, Docker, CI/CD",
                                2.0,
                                "Bachelor's Degree",
                                2,
                                "Scrum Master, Azure Fundamentals");

                ensureJob(
                                jobsByTitle,
                                "Cloud & DevOps Systems Engineer",
                                "Infrastructure",
                                "Dodoma",
                                "Automate cloud infrastructure, CI/CD pipelines, and containerized database workloads.",
                                "Docker, Kubernetes, AWS, Terraform, Linux, CI/CD",
                                "Python, PostgreSQL, Jenkins",
                                3.0,
                                "Bachelor's Degree",
                                2,
                                "Certified Kubernetes Administrator, AWS Certified");

                boolean isTestProfile = Arrays.asList(environment.getActiveProfiles()).contains("test");
                if (isTestProfile) {
                        return;
                }

                // Seed additional varied departments/roles for live development & verification
                ensureJob(
                                jobsByTitle,
                                "Data & Machine Learning Engineer",
                                "Data & AI",
                                "Dar es Salaam / Hybrid",
                                "Build NLP document extraction pipelines, predictive scoring models, and analytics warehouses on PostgreSQL.",
                                "Python, SQL, Machine Learning, PostgreSQL, Docker, REST APIs",
                                "AWS, Kubernetes, Spark, OpenNLP",
                                3.0,
                                "Master's Degree",
                                3,
                                "AWS Certified Machine Learning, TensorFlow Developer");

                ensureJob(
                                jobsByTitle,
                                "Cybersecurity & IAM Analyst",
                                "Cybersecurity",
                                "Arusha / Hybrid",
                                "Harden cloud workloads, manage RBAC and JWT authentication controls, and oversee vulnerability audits.",
                                "Linux, Networking, Spring Security, Python, CI/CD, SQL",
                                "AWS, Docker, Terraform",
                                3.0,
                                "Bachelor's Degree",
                                2,
                                "CompTIA Security+, CISSP");

                ensureJob(
                                jobsByTitle,
                                "Mobile & Progressive Web App Engineer",
                                "Digital Platforms",
                                "Remote (East Africa)",
                                "Craft installable offline-first PWAs and responsive mobile UI flows connected to Spring Boot microservices.",
                                "React, TypeScript, JavaScript, HTML, CSS, REST APIs",
                                "Bootstrap, Git, CI/CD, Docker",
                                2.0,
                                "Bachelor's Degree",
                                2,
                                "Google Associate Android Developer, Scrum Master");

                ensureJob(
                                jobsByTitle,
                                "Finance, Tax & Audit Officer",
                                "Finance & Operations",
                                "Dodoma / Hybrid",
                                "Prepare statutory IFRS financial statements, lead internal audits, oversee budgeting, and manage tax compliance.",
                                "IFRS, Accounting, Auditing, Budgeting, Financial Modeling",
                                "Excel, Power BI, Risk Management, Compliance",
                                3.0,
                                "Bachelor's Degree",
                                2,
                                "CPA, ACCA");

                ensureJob(
                                jobsByTitle,
                                "HR & People Operations Partner",
                                "People & Administration",
                                "Dar es Salaam / Hybrid",
                                "Lead end-to-end talent acquisition, workforce planning, employee relations, and HR policy compliance.",
                                "HR Management, Recruitment, Compliance, Communication, Project Management",
                                "Risk Management, Excel, Data Analysis, Agile",
                                3.0,
                                "Bachelor's Degree",
                                2,
                                "SHRM-CP, PHR");

                // Seed varied candidate accounts so the 5-row scrollable combobox has realistic
                // depth
                seedUserIfMissing("Alice Mwita", "alice.mwita@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Carol Kiluvia", "carol.kiluvia@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Bob Juma", "bob.juma@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Neema Kessy", "neema.kessy@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("David Mbowe", "david.mbowe@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Fatuma Rashid", "fatuma.rashid@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Kelvin Nkomo", "kelvin.nkomo@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Grace Mushi", "grace.mushi@example.com", "Candidate123!", UserRole.CANDIDATE);
                seedUserIfMissing("Juma Bakari", "juma.bakari@example.com", "Candidate123!", UserRole.CANDIDATE);

                seedVarietyApplications(jobsByTitle);
        }

        private void seedUserIfMissing(String fullName, String email, String rawPassword, UserRole role) {
                if (!userRepository.existsByEmailIgnoreCase(email)) {
                        User u = new User(
                                        fullName,
                                        email,
                                        passwordEncoder.encode(rawPassword),
                                        role);
                        u.setEmailVerified(true);
                        userRepository.save(u);
                }
        }

        private void ensureJob(
                        Map<String, JobPosting> jobsByTitle,
                        String title,
                        String department,
                        String location,
                        String description,
                        String requiredSkills,
                        String preferredSkills,
                        double minExperienceYears,
                        String requiredEducation,
                        int requiredEducationTier,
                        String preferredCertifications) {
                String key = title.toLowerCase(Locale.ROOT);
                if (jobsByTitle.containsKey(key)) {
                        return;
                }
                JobPosting job = new JobPosting();
                job.setTitle(title);
                job.setDepartment(department);
                job.setLocation(location);
                job.setDescription(description);
                job.setRequiredSkills(requiredSkills);
                job.setPreferredSkills(preferredSkills);
                job.setMinExperienceYears(minExperienceYears);
                job.setRequiredEducation(requiredEducation);
                job.setRequiredEducationTier(requiredEducationTier);
                job.setPreferredCertifications(preferredCertifications);
                JobPosting saved = jobPostingRepository.save(job);
                jobsByTitle.put(key, saved);
        }

        private void seedVarietyApplications(Map<String, JobPosting> jobsByTitle) {
                Set<String> existingPairs = new HashSet<>();
                for (CandidateApplication app : applicationRepository.findAll()) {
                        if (app.getJob() != null && app.getCandidateEmail() != null) {
                                existingPairs.add(pairKey(app.getCandidateEmail(), app.getJob().getId(),
                                                app.getResumeFilename()));
                        }
                }

                List<SeedApplicationSpec> specs = List.of(
                                new SeedApplicationSpec(
                                                "Senior Java & Spring Boot Engineer",
                                                "Alice Mwita",
                                                "alice.mwita@example.com",
                                                "alice_senior_java_dev.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SHORTLISTED,
                                                "ALICE MWITA - SENIOR JAVA ARCHITECT",
                                                List.of(
                                                                "Email: alice.mwita@example.com | Location: Dodoma, Tanzania",
                                                                "Portfolio: https://github.com/The-Agaba",
                                                                "Summary: Senior backend architect with 6 years of experience building scalable enterprise Java systems and Spring Boot microservices.",
                                                                "TECHNICAL SKILLS",
                                                                "Languages & Frameworks: Java, Spring Boot, Spring Security, REST APIs, Microservices, JUnit",
                                                                "Data & Cloud: PostgreSQL, Docker, AWS, Kubernetes, CI/CD",
                                                                "EXPERIENCE",
                                                                "Lead Java Engineer, Kilimo Cloud Systems (2022 - Present)",
                                                                "- Designed multi-tenant Spring Boot APIs backed by PostgreSQL with containerized deployments on AWS.",
                                                                "Backend Developer, UDOM Digital Labs (2020 - 2022)",
                                                                "- Delivered automated testing suites using JUnit and REST API security with Spring Security.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Master of Science (M.Sc) in Computer Science, University of Dodoma",
                                                                "Certifications: AWS Certified Solutions Architect, Oracle Certified Professional")),
                                new SeedApplicationSpec(
                                                "Senior Java & Spring Boot Engineer",
                                                "Alice Mwita",
                                                "alice.mwita@example.com",
                                                "alice_mwita_updated_2026_cv.pdf",
                                                "RECRUITER",
                                                ApplicationStatus.SCREENED,
                                                "ALICE MWITA - UPDATED 2026 TECHNICAL CV",
                                                List.of(
                                                                "Email: alice.mwita@example.com | Location: Dodoma, Tanzania",
                                                                "Portfolio: https://github.com/The-Agaba",
                                                                "Summary: Updated 2026 architecture portfolio uploaded by recruiter team during panel shortlisting.",
                                                                "RECENT SYSTEM DELIVERABLES",
                                                                "- Led cloud migration of high-throughput Java 21 Spring Boot services onto PostgreSQL 18 and AWS ECS.",
                                                                "- Built zero-downtime REST APIs protected by Spring Security JWT and automated JUnit 5 suites.",
                                                                "TECHNICAL SKILLS",
                                                                "Java, Spring Boot, Spring Security, PostgreSQL, Docker, AWS, Microservices, REST APIs, JUnit, CI/CD",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Master of Science (M.Sc) in Computer Science",
                                                                "Certifications: AWS Certified Solutions Architect, Oracle Certified Professional")),
                                new SeedApplicationSpec(
                                                "Full-Stack React & Spring Developer",
                                                "Demo Candidate",
                                                "candidate@udom.ac.tz",
                                                "demo_candidate_fullstack.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SHORTLISTED,
                                                "DEMO CANDIDATE - FULL-STACK ENGINEER",
                                                List.of(
                                                                "Email: candidate@udom.ac.tz | Location: Dar es Salaam, Tanzania",
                                                                "Summary: Full-stack software developer with 4 years of experience delivering React TypeScript interfaces and Spring Boot backends.",
                                                                "TECHNICAL SKILLS",
                                                                "Frontend & UI: React, TypeScript, JavaScript, Bootstrap, HTML, CSS",
                                                                "Backend & Ops: Java, Spring Boot, SQL, PostgreSQL, Git, Docker, CI/CD, REST APIs",
                                                                "EXPERIENCE",
                                                                "Software Developer, Pwani FinTech Solutions (2022 - Present)",
                                                                "- Built PWA portals in React, TypeScript, and Bootstrap connected to Spring Boot REST services.",
                                                                "- Automated build and deployment pipelines using Git and Docker.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Science in Software Engineering, University of Dodoma",
                                                                "Certifications: Scrum Master, Microsoft Azure Fundamentals")),
                                new SeedApplicationSpec(
                                                "Mobile & Progressive Web App Engineer",
                                                "Demo Candidate",
                                                "candidate@udom.ac.tz",
                                                "demo_candidate_pwa.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SCREENED,
                                                "DEMO CANDIDATE - PWA & FRONTEND DEVELOPER",
                                                List.of(
                                                                "Email: candidate@udom.ac.tz | Location: Dar es Salaam, Tanzania",
                                                                "Portfolio: https://github.com/The-Agaba",
                                                                "Summary: Frontend specialist with 3 years of experience crafting offline-capable Progressive Web Apps and responsive UI components.",
                                                                "TECHNICAL SKILLS",
                                                                "Frontend: React, TypeScript, JavaScript, HTML, CSS, Bootstrap",
                                                                "Integration: REST APIs, Git, CI/CD",
                                                                "EXPERIENCE",
                                                                "Frontend Engineer, Serengeti Health Tech (2023 - Present)",
                                                                "- Engineered installable PWA clinical dashboards with offline caching, TypeScript, JavaScript, React, HTML, CSS, Bootstrap, Git, CI/CD, and REST APIs.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Science in Computer Science",
                                                                "Certifications: Scrum Master")),
                                new SeedApplicationSpec(
                                                "Data & Machine Learning Engineer",
                                                "Neema Kessy",
                                                "neema.kessy@example.com",
                                                "neema_kessy_ml_engineer.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SHORTLISTED,
                                                "NEEMA KESSY - DATA & MACHINE LEARNING ENGINEER",
                                                List.of(
                                                                "Email: neema.kessy@example.com | Location: Dar es Salaam, Tanzania",
                                                                "Summary: Machine learning engineer with 5 years of experience in NLP pipelines, Python analytics, and SQL data platforms.",
                                                                "TECHNICAL SKILLS",
                                                                "Data & AI: Python, Machine Learning, OpenNLP, Spark, SQL, PostgreSQL",
                                                                "Cloud & Engineering: Docker, Kubernetes, AWS, REST APIs",
                                                                "EXPERIENCE",
                                                                "Senior Data Scientist, Lake Zone Analytics (2021 - Present)",
                                                                "- Built automated text classification and resume scoring pipelines in Python and OpenNLP.",
                                                                "- Deployed containerized scoring services on Kubernetes backed by PostgreSQL.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Master of Science in Data Science, University of Dar es Salaam",
                                                                "Certifications: AWS Certified Machine Learning, TensorFlow Developer")),
                                new SeedApplicationSpec(
                                                "Cybersecurity & IAM Analyst",
                                                "David Mbowe",
                                                "david.mbowe@example.com",
                                                "david_mbowe_security_cv.pdf",
                                                "RECRUITER",
                                                ApplicationStatus.SCREENED,
                                                "DAVID MBOWE - CYBERSECURITY & IAM SPECIALIST",
                                                List.of(
                                                                "Email: david.mbowe@example.com | Location: Arusha, Tanzania",
                                                                "Summary: Application and cloud security engineer with 4 years of experience hardening Linux servers and Spring Security APIs.",
                                                                "TECHNICAL SKILLS",
                                                                "Security & Systems: Linux, Networking, Spring Security, Python, SQL",
                                                                "DevSecOps: Docker, AWS, Terraform, CI/CD",
                                                                "EXPERIENCE",
                                                                "Security Analyst, East Africa Grid Systems (2022 - Present)",
                                                                "- Implemented JWT and role-based access control with Python and SQL auditing across Docker and AWS workloads using Linux, Terraform, and Spring Security.",
                                                                "- Conducted network hardening and automated CI/CD container vulnerability checks.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Science in Information Security",
                                                                "Certifications: CompTIA Security+, CISSP Associate")),
                                new SeedApplicationSpec(
                                                "Mobile & Progressive Web App Engineer",
                                                "Fatuma Rashid",
                                                "fatuma.rashid@example.com",
                                                "fatuma_rashid_mobile_cv.pdf",
                                                "RECRUITER",
                                                ApplicationStatus.SCREENED,
                                                "FATUMA RASHID - MOBILE & PWA ENGINEER",
                                                List.of(
                                                                "Email: fatuma.rashid@example.com | Location: Zanzibar, Tanzania",
                                                                "Summary: Mobile and web engineer with 3 years of experience shipping React web apps, Android clients, and REST integrations.",
                                                                "TECHNICAL SKILLS",
                                                                "Mobile & Web: React, TypeScript, JavaScript, HTML, CSS, Bootstrap",
                                                                "Tooling: REST APIs, Git, Docker, CI/CD",
                                                                "EXPERIENCE",
                                                                "Frontend & Mobile Developer, Coastal Digital Hub (2023 - Present)",
                                                                "- Built cross-device Progressive Web Apps using React, TypeScript, JavaScript, HTML, CSS, Bootstrap, Git, Docker, CI/CD, and REST API caching.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Science in Information Technology",
                                                                "Certifications: Google Associate Android Developer")),
                                new SeedApplicationSpec(
                                                "Senior Java & Spring Boot Engineer",
                                                "Kelvin Nkomo",
                                                "kelvin.nkomo@example.com",
                                                "kelvin_nkomo_java_cv.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SCREENED,
                                                "KELVIN NKOMO - JAVA & SPRING DEVELOPER",
                                                List.of(
                                                                "Email: kelvin.nkomo@example.com | Location: Mbeya, Tanzania",
                                                                "Summary: Backend developer with 3 years of experience writing Java REST APIs and PostgreSQL data layers.",
                                                                "TECHNICAL SKILLS",
                                                                "Core Stack: Java, Spring Boot, PostgreSQL, REST APIs, JUnit, Git",
                                                                "EXPERIENCE",
                                                                "Java Developer, Highlands Microfinance Systems (2023 - Present)",
                                                                "- Built loan processing endpoints with Spring Boot, JPA, and PostgreSQL.",
                                                                "EDUCATION",
                                                                "Bachelor of Science in Computer Science")),
                                new SeedApplicationSpec(
                                                "Data & Machine Learning Engineer",
                                                "Grace Mushi",
                                                "grace.mushi@example.com",
                                                "grace_mushi_junior_data.pdf",
                                                "RECRUITER",
                                                ApplicationStatus.REJECTED,
                                                "GRACE MUSHI - JUNIOR DATA ANALYST",
                                                List.of(
                                                                "Email: grace.mushi@example.com | Location: Dodoma, Tanzania",
                                                                "Summary: Entry-level analyst with 1 year of experience creating SQL reports and exploratory Python notebooks.",
                                                                "TECHNICAL SKILLS",
                                                                "Analytics: Python, SQL, HTML, CSS",
                                                                "EXPERIENCE",
                                                                "Data Intern, Central Region Cooperative (2025 - Present)",
                                                                "- Prepared monthly sales queries in SQL and spreadsheet summaries.",
                                                                "EDUCATION",
                                                                "Diploma in Information Technology")),
                                new SeedApplicationSpec(
                                                "Cloud & DevOps Systems Engineer",
                                                "Carol Kiluvia",
                                                "carol.kiluvia@example.com",
                                                "carol_devops_ocr.pdf",
                                                "RECRUITER",
                                                ApplicationStatus.SCREENED,
                                                "CAROL KILUVIA - SYSTEMS & CLOUD ENGINEER",
                                                List.of(
                                                                "Email: carol.kiluvia@example.com | Location: Arusha, Tanzania",
                                                                "Summary: Infrastructure engineer with 3 years of experience managing Linux servers, PostgreSQL clusters, and Docker deployments.",
                                                                "TECHNICAL SKILLS",
                                                                "Systems: Docker, PostgreSQL, Linux, Python, CI/CD, Jenkins",
                                                                "EXPERIENCE",
                                                                "Systems Administrator, Mount Meru Telecom (2023 - Present)",
                                                                "- Automated container rollouts and PostgreSQL database backups on Linux hosts.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Science in Computer Engineering",
                                                                "Certifications: Linux Foundation Certified System Administrator")),
                                new SeedApplicationSpec(
                                                "Full-Stack React & Spring Developer",
                                                "Bob Juma",
                                                "bob.juma@example.com",
                                                "bob_junior_cv.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.REJECTED,
                                                "BOB JUMA - JUNIOR DEVELOPER",
                                                List.of(
                                                                "Email: bob.juma@example.com | Location: Morogoro, Tanzania",
                                                                "Summary: Junior software developer with 1 year of experience supporting internal web portals and SQL reports.",
                                                                "TECHNICAL SKILLS",
                                                                "Stack: HTML, CSS, SQL, PostgreSQL, Git",
                                                                "EXPERIENCE",
                                                                "Junior Developer Intern, Morogoro Tech Hub (2025 - Present)",
                                                                "- Maintained static web pages and assisted with PostgreSQL data imports.",
                                                                "EDUCATION",
                                                                "Diploma in Computer Science")),
                                new SeedApplicationSpec(
                                                "Cloud & DevOps Systems Engineer",
                                                "Juma Bakari",
                                                "juma.bakari@example.com",
                                                "juma_bakari_stuffed_cv.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SCREENED,
                                                "JUMA BAKARI - CLOUD DEVOPS ENGINEER",
                                                List.of(
                                                                "Email: juma.bakari@example.com | Location: Dodoma, Tanzania",
                                                                "Portfolio: https://github.com/The-Agaba",
                                                                "Summary: Seeking cloud infrastructure opportunity with 3 years experience.",
                                                                "TECHNICAL SKILLS",
                                                                "Skills: Docker, Kubernetes, AWS, Terraform, Linux, CI/CD, Python, PostgreSQL, Jenkins, Git",
                                                                "Tools: Docker, Kubernetes, AWS, Terraform, Linux, CI/CD, Docker, Kubernetes, AWS, Docker",
                                                                "Core Stack: Docker, Kubernetes, AWS, Terraform, Linux, CI/CD, Docker, AWS",
                                                                "EXPERIENCE",
                                                                "IT Support Technician, Regional Office (2023 - Present)",
                                                                "- Provided hardware support, user account setup, and office network cable checks.",
                                                                "EDUCATION",
                                                                "Bachelor of Science in Information Technology")),
                                new SeedApplicationSpec(
                                                "Finance, Tax & Audit Officer",
                                                "Fatuma Rashid",
                                                "fatuma.rashid@example.com",
                                                "fatuma_finance_audit_cv.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SHORTLISTED,
                                                "FATUMA RASHID - FINANCE & AUDIT OFFICER",
                                                List.of(
                                                                "Email: fatuma.rashid@example.com | Location: Dodoma, Tanzania",
                                                                "Summary: Chartered accountant with 4 years of experience in statutory auditing, IFRS financial reporting, and budgeting.",
                                                                "CORE COMPETENCIES",
                                                                "Finance & Accounting: IFRS, Accounting, Auditing, Budgeting, Financial Modeling, Excel, Power BI",
                                                                "EXPERIENCE",
                                                                "Audit Associate, Dodoma Fiscal Advisory (2022 - Present)",
                                                                "- Audited statutory financial statements under IFRS and prepared annual Budgeting forecasts.",
                                                                "- Built Excel and Power BI variance dashboards to strengthen Risk Management and Compliance.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Commerce (B.Com) in Accounting, University of Dodoma",
                                                                "Certifications: CPA, ACCA")),
                                new SeedApplicationSpec(
                                                "HR & People Operations Partner",
                                                "Kelvin Nkomo",
                                                "kelvin.nkomo@example.com",
                                                "kelvin_hr_partner_cv.pdf",
                                                "CANDIDATE",
                                                ApplicationStatus.SCREENED,
                                                "KELVIN NKOMO - HR & PEOPLE OPERATIONS PARTNER",
                                                List.of(
                                                                "Email: kelvin.nkomo@example.com | Location: Dar es Salaam, Tanzania",
                                                                "Summary: People operations specialist with 4 years of experience managing recruitment pipelines, HR compliance, and employee onboarding.",
                                                                "CORE COMPETENCIES",
                                                                "Operations: HR Management, Recruitment, Compliance, Communication, Project Management, Excel",
                                                                "EXPERIENCE",
                                                                "People Operations Specialist, Serengeti Logistics Group (2022 - Present)",
                                                                "- Coordinated full-cycle Recruitment and managed HR Management compliance audits across 4 regional hubs.",
                                                                "- Facilitated cross-team Communication workshops and trained managers on Risk Management and Data Analysis.",
                                                                "EDUCATION & CERTIFICATIONS",
                                                                "Bachelor of Arts (B.A) in Human Resource Management",
                                                                "Certifications: SHRM-CP")));

                Map<String, Integer> presetQuizCorrect = Map.of(
                                "alice_senior_java_dev.pdf", 5,
                                "demo_candidate_fullstack.pdf", 4,
                                "neema_kessy_ml_engineer.pdf", 5,
                                "david_mbowe_security_cv.pdf", 4,
                                "juma_bakari_stuffed_cv.pdf", 1);

                for (SeedApplicationSpec spec : specs) {
                        JobPosting job = jobsByTitle.get(spec.jobTitle().toLowerCase(Locale.ROOT));
                        if (job == null) {
                                continue;
                        }
                        String key = pairKey(spec.candidateEmail(), job.getId(), spec.filename());
                        if (existingPairs.contains(key)) {
                                continue;
                        }

                        byte[] pdfBytes = buildResumePdf(spec.resumeHeader(), spec.resumeLines());
                        CandidateApplication saved = screeningOrchestrator.screenAndPersist(
                                        job,
                                        spec.candidateName(),
                                        spec.candidateEmail(),
                                        pdfBytes,
                                        spec.filename(),
                                        false,
                                        spec.submissionSource()).application();

                        boolean changed = false;
                        if (spec.targetStatus() != ApplicationStatus.SCREENED) {
                                saved.setStatus(spec.targetStatus());
                                saved.setNotificationStatus("SENT");
                                saved.setNotificationDetail(
                                                "Status email (" + spec.targetStatus().name() + ") sent to "
                                                                + spec.candidateEmail());
                                changed = true;
                        }
                        Integer quizHits = presetQuizCorrect.get(spec.filename());
                        if (quizHits != null) {
                                saved.setQuizCorrectCount(quizHits);
                                saved.setQuizTotalQuestions(5);
                                saved.setQuizScore(quizHits * 20.0);
                                saved.setQuizCompletedAt(Instant.now());
                                changed = true;
                        }
                        if (changed) {
                                applicationRepository.save(saved);
                        }
                        existingPairs.add(key);
                }
        }

        private String pairKey(String email, Long jobId, String filename) {
                String cleanFile = filename == null ? "" : filename.trim().toLowerCase(Locale.ROOT);
                return email.trim().toLowerCase(Locale.ROOT) + "|" + jobId + "|" + cleanFile;
        }

        private byte[] buildResumePdf(String headerTitle, List<String> lines) {
                try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                        PDType1Font boldFont = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
                        PDType1Font bodyFont = new PDType1Font(Standard14Fonts.FontName.HELVETICA);

                        PDPage page = new PDPage(PDRectangle.LETTER);
                        doc.addPage(page);

                        try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                                cs.beginText();
                                cs.setFont(boldFont, 14);
                                cs.setLeading(18f);
                                cs.newLineAtOffset(50, 740);
                                cs.showText(headerTitle);
                                cs.newLine();
                                cs.setFont(bodyFont, 10.5f);
                                cs.setLeading(15f);

                                for (String rawLine : lines) {
                                        for (String wrapped : wrapLine(rawLine, 84)) {
                                                cs.showText(wrapped);
                                                cs.newLine();
                                        }
                                }
                                cs.endText();
                        }

                        doc.save(out);
                        return out.toByteArray();
                } catch (IOException ex) {
                        throw new IllegalStateException("Failed to generate seeded PDF resume for " + headerTitle, ex);
                }
        }

        private List<String> wrapLine(String text, int maxChars) {
                if (text.length() <= maxChars) {
                        return List.of(text);
                }
                List<String> result = new ArrayList<>();
                String[] words = text.split("\\s+");
                StringBuilder current = new StringBuilder();
                for (String word : words) {
                        if (!current.isEmpty() && current.length() + 1 + word.length() > maxChars) {
                                result.add(current.toString());
                                current.setLength(0);
                        }
                        if (!current.isEmpty()) {
                                current.append(' ');
                        }
                        current.append(word);
                }
                if (!current.isEmpty()) {
                        result.add(current.toString());
                }
                return result;
        }

        private record SeedApplicationSpec(
                        String jobTitle,
                        String candidateName,
                        String candidateEmail,
                        String filename,
                        String submissionSource,
                        ApplicationStatus targetStatus,
                        String resumeHeader,
                        List<String> resumeLines) {
        }
}
