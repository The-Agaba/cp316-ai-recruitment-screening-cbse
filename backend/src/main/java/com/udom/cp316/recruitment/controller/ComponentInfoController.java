package com.udom.cp316.recruitment.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/components")
public class ComponentInfoController {

    @GetMapping("/registry")
    public ResponseEntity<Map<String, Object>> getComponentRegistry() {
        List<ComponentSpec> components = List.of(
                new ComponentSpec(
                        "Apache PDFBox",
                        "REUSED",
                        "PDF Parsing & Rendering Component",
                        "3.0.3",
                        "Apache-2.0",
                        "Java 21 / Maven Central",
                        "https://github.com/apache/pdfbox",
                        "https://central.sonatype.com/artifact/org.apache.pdfbox/pdfbox/3.0.3",
                        "Extracts text from digital PDF resumes and renders image-only PDF pages at 220 DPI for OCR fallback.",
                        List.of("PdfTextExtractorComponent.extractText(byte[], String)", "PdfTextExtractorComponent.renderPagesAsImages(byte[])"),
                        List.of("Valid %PDF byte stream")
                ),
                new ComponentSpec(
                        "Tesseract OCR (via Tess4J)",
                        "REUSED",
                        "Optical Character Recognition Component",
                        "5.13.0 (Tesseract 5.x)",
                        "Apache-2.0",
                        "Java / C++ Native (Tess4J)",
                        "https://github.com/tesseract-ocr/tesseract",
                        "https://central.sonatype.com/artifact/net.sourceforge.tess4j/tess4j/5.13.0",
                        "Performs OCR on rasterized PDF page images using official eng.traineddata when PDFBox finds no embedded text.",
                        List.of("OcrEngineComponent.extractTextFromImages(List<BufferedImage>, String)"),
                        List.of("PdfTextExtractorComponent.renderPagesAsImages()", "tessdata/eng.traineddata")
                ),
                new ComponentSpec(
                        "Apache OpenNLP",
                        "REUSED",
                        "NLP Tokenization & Skill Extraction Component",
                        "2.5.1",
                        "Apache-2.0",
                        "Java 21 / Maven Central",
                        "https://github.com/apache/opennlp",
                        "https://central.sonatype.com/artifact/org.apache.opennlp/opennlp-tools/2.5.1",
                        "Tokenizes resume text (SimpleTokenizer) and identifies technical skills and certifications via DictionaryNameFinder.",
                        List.of("SkillExtractionComponent.extractSignals(String)"),
                        List.of("Plain resume text (> 20 chars)")
                ),
                new ComponentSpec(
                        "Spring Security",
                        "REUSED",
                        "Authentication & Authorization Component",
                        "6.4.x (Spring Boot 3.4.3)",
                        "Apache-2.0",
                        "Java 21 / Spring Framework",
                        "https://github.com/spring-projects/spring-security",
                        "https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-security",
                        "Enforces BCrypt password hashing, stateless JWT verification, CORS, and role-based access control (RECRUITER / CANDIDATE).",
                        List.of("SecurityFilterChain", "AuthenticationManager", "PasswordEncoder"),
                        List.of("UserRepository (JPA)")
                ),
                new ComponentSpec(
                        "Spring Mail",
                        "REUSED",
                        "SMTP Email Notification Component",
                        "3.4.3",
                        "Apache-2.0",
                        "Java 21 / Jakarta Mail",
                        "https://github.com/spring-projects/spring-boot",
                        "https://central.sonatype.com/artifact/org.springframework.boot/spring-boot-starter-mail",
                        "Sends recruitment status and screening summary notifications over SMTP to GreenMail (local) or external SMTP servers.",
                        List.of("EmailNotificationComponent.sendStatusNotification(...)"),
                        List.of("SMTP Relay Server (GreenMail / External SMTP)")
                ),
                new ComponentSpec(
                        "Bootstrap 5 & React-Bootstrap",
                        "REUSED",
                        "Responsive UI Component Library",
                        "5.3.3",
                        "MIT",
                        "TypeScript / React / npm",
                        "https://github.com/twbs/bootstrap",
                        "https://www.npmjs.com/package/bootstrap",
                        "Provides standardized responsive grid, tables, badges, modals, forms, and alerts for the React frontend.",
                        List.of("Bootstrap Grid, Card, Table, Badge, Alert, Modal UI Components"),
                        List.of("React 19 DOM Runtime")
                ),
                new ComponentSpec(
                        "Candidate Ranking Engine",
                        "CUSTOM (GROUP 5)",
                        "Original Business Logic Component",
                        "1.0.0",
                        "Group 5 Academic Project",
                        "Java 21",
                        "local://backend/component/custom/CandidateRankingEngine",
                        "local://com.udom.cp316.recruitment.component.custom",
                        "Computes deterministic weighted candidate scores: Skills (50%), Years of Experience (25%), Education Level (15%), Certifications (10%).",
                        List.of("CandidateRankingComponent.rankCandidate(JobCriteria, ExtractedCandidateSignals)"),
                        List.of("SkillExtractionComponent", "JobPosting Criteria")
                ),
                new ComponentSpec(
                        "CBSE Adapters & Screening Orchestrator",
                        "CUSTOM (GROUP 5)",
                        "Glue Code & Composition Layer",
                        "1.0.0",
                        "Group 5 Academic Project",
                        "Java 21 / Spring Boot",
                        "local://backend/service/ResumeScreeningOrchestrator",
                        "local://com.udom.cp316.recruitment.service",
                        "Implements Sequential, Hierarchical, and Additive composition across all reused and custom components with fault attribution.",
                        List.of("ResumeScreeningOrchestrator.screenAndPersist(...)", "ResumeScreeningOrchestrator.updateStatusAndNotify(...)"),
                        List.of("PdfTextExtractorComponent", "OcrEngineComponent", "SkillExtractionComponent", "CandidateRankingComponent", "EmailNotificationComponent")
                )
        );

        return ResponseEntity.ok(Map.of(
                "project", "AI-Assisted Recruitment Screening System",
                "course", "CP 316 - SELECTED TOPICS IN SOFTWARE ENGINEERING",
                "institution", "The University of Dodoma (CIVE - DoCSE)",
                "group", "Group 5",
                "components", components
        ));
    }

    public record ComponentSpec(
            String name,
            String category,
            String role,
            String version,
            String license,
            String platform,
            String repositoryUrl,
            String registryUrl,
            String purpose,
            List<String> providesInterfaces,
            List<String> requiresInterfaces
    ) {
    }
}
