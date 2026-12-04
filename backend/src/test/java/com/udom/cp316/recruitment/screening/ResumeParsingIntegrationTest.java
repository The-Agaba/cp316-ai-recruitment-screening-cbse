package com.udom.cp316.recruitment.screening;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.udom.cp316.recruitment.job.JobPostingRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public class ResumeParsingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    private String jwt;
    private Long javaJobId;

    @BeforeEach
    void setUp() throws Exception {
        String loginBody = objectMapper.writeValueAsString(Map.of(
                "email", "recruiter@udom.ac.tz",
                "password", "Recruiter123!"
        ));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andReturn();
        jwt = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
        javaJobId = jobPostingRepository.findAll().get(0).getId();
    }

    @Test
    @DisplayName("TC-03: Digital PDF flows through Apache PDFBox -> Apache OpenNLP and marks OCR step SKIPPED")
    void digitalPdfParsedByPdfBoxAndOpenNlp() throws Exception {
        byte[] digitalPdf = createDigitalPdf(List.of(
                "ALICE MWITA - SENIOR JAVA DEVELOPER",
                "6 years of experience building Java and Spring Boot microservices.",
                "Skills: Java, Spring Boot, PostgreSQL, Docker, AWS, REST APIs, JUnit",
                "Education: Master of Science (M.Sc) in Computer Science",
                "Certifications: AWS Certified Solutions Architect"
        ));

        MockMultipartFile file = new MockMultipartFile(
                "file", "alice_resume.pdf", "application/pdf", digitalPdf);

        MvcResult result = mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "Alice Mwita")
                        .param("candidateEmail", "alice@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.extractionMethod").value("PDFBOX_TEXT"))
                .andExpect(jsonPath("$.application.yearsOfExperience").value(6.0))
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(root.get("application").get("extractedSkills").toString()).contains("Java", "Spring Boot", "Docker");
        assertThat(root.get("componentTrace").toString()).contains("Apache PDFBox", "SKIPPED", "Apache OpenNLP", "Candidate Ranking Engine");
    }

    @Test
    @DisplayName("TC-04: Scanned image-only PDF triggers Apache PDFBox -> Tesseract OCR (Tess4J) -> Apache OpenNLP fallback")
    void scannedImagePdfTriggersTesseractOcrFallback() throws Exception {
        byte[] scannedPdf = createImageOnlyPdf(List.of(
                "CAROL KILUVIA",
                "4 years of experience in software engineering",
                "Skills: Java, Spring Boot, PostgreSQL, Docker, Git",
                "Education: Bachelor of Science in Software Engineering"
        ));

        MockMultipartFile file = new MockMultipartFile(
                "file", "carol_scanned.pdf", "application/pdf", scannedPdf);

        MvcResult result = mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "Carol Kiluvia")
                        .param("candidateEmail", "carol@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.extractionMethod").value("TESSERACT_OCR"))
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(root.get("application").get("extractedSkills").toString().toLowerCase()).contains("java");
        assertThat(root.get("componentTrace").toString()).contains("Tesseract OCR");
    }

    @Test
    @DisplayName("TC-15: Large 8-page digital PDF resume is parsed cleanly within page extraction bounds")
    void largeMultiPagePdfProcessedCleanly() throws Exception {
        List<List<String>> pages = new ArrayList<>();
        pages.add(List.of(
                "MULTI PAGE SENIOR ENGINEER",
                "7 years of experience in enterprise architecture",
                "Skills: Java, Spring Boot, PostgreSQL, Docker, Kubernetes, AWS",
                "Education: Master of Science in Computer Science"
        ));
        for (int i = 2; i <= 8; i++) {
            pages.add(List.of(
                    "Project Experience Appendix Page " + i,
                    "Delivered microservices, REST APIs, and CI/CD automation pipelines."
            ));
        }

        byte[] multiPagePdf = createMultiPageDigitalPdf(pages);
        MockMultipartFile file = new MockMultipartFile("file", "large_cv.pdf", "application/pdf", multiPagePdf);

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "Multi Page Engineer")
                        .param("candidateEmail", "multipage@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.pageCount").value(8))
                .andExpect(jsonPath("$.application.extractionMethod").value("PDFBOX_TEXT"));
    }

    @Test
    @DisplayName("TC-16: OpenNLP skill extraction deduplicates compound tokens such as CI/CD without duplicate 'CI / CD'")
    void openNlpDeduplicatesCompoundSkills() throws Exception {
        byte[] pdf = createDigitalPdf(List.of(
                "DEVOPS CANDIDATE",
                "4 years of experience in DevOps and CI/CD pipelines",
                "Skills: Java, Docker, CI/CD, Node.js, Git",
                "Education: Bachelor of Science"
        ));

        MvcResult result = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "devops.pdf", "application/pdf", pdf))
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "DevOps Candidate")
                        .param("candidateEmail", "devops@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode skillsNode = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("application").get("extractedSkills");
        List<String> skills = new ArrayList<>();
        skillsNode.forEach(n -> skills.add(n.asText()));
        assertThat(skills).contains("CI/CD");
        assertThat(skills).doesNotContain("CI / CD");
        assertThat(skills.stream().filter(s -> s.equals("CI/CD")).count()).isEqualTo(1L);
    }

    @Test
    @DisplayName("TC-21: Hybrid multi-page PDF (written CV + scanned certificate pages) merges PDFBox and Tesseract OCR")
    void hybridMultiPagePdfExtractsBothWrittenCvAndScannedCertificate() throws Exception {
        byte[] hybridPdf = createHybridWrittenAndScannedPdf(
                List.of(
                        "GRACE KWEKA - BACKEND ENGINEER",
                        "5 years of experience developing microservices in Java and Spring Boot.",
                        "Skills: Java, Spring Boot, PostgreSQL, Docker, REST APIs",
                        "Education: Bachelor of Science in Computer Science"
                ),
                List.of(
                        "CERTIFICATE OF ACHIEVEMENT",
                        "AWS CERTIFIED SOLUTIONS ARCHITECT",
                        "Awarded for cloud infrastructure, Kubernetes and Terraform expertise"
                ),
                false
        );

        MockMultipartFile file = new MockMultipartFile(
                "file", "grace_hybrid_cv_and_cert.pdf", "application/pdf", hybridPdf);

        MvcResult result = mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "Grace Kweka")
                        .param("candidateEmail", "grace.hybrid@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.extractionMethod").value("HYBRID_PDFBOX_OCR"))
                .andExpect(jsonPath("$.application.pageCount").value(2))
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        JsonNode appNode = root.get("application");
        assertThat(appNode.get("extractedSkills").toString()).contains("Java", "Spring Boot");
        assertThat(appNode.get("certifications").toString().toUpperCase()).contains("AWS CERTIFIED");
        assertThat(appNode.get("fullResumeText").asText()).contains("GRACE KWEKA", "OCR EXTRACTED TEXT");
    }

    @Test
    @DisplayName("TC-22: Single-page written CV with inline scanned certificate image extracts both digital and OCR content")
    void hybridSinglePageWithInlineCertificateScanExtractsBoth() throws Exception {
        byte[] inlineHybridPdf = createHybridWrittenAndScannedPdf(
                List.of(
                        "PETER NDOMBA - SOFTWARE ENGINEER",
                        "4 years of experience building Java and Spring Boot APIs.",
                        "Skills: Java, Spring Boot, PostgreSQL, Git",
                        "Education: Bachelor of Science"
                ),
                List.of(
                        "OFFICIAL CERTIFICATION",
                        "ORACLE CERTIFIED PROFESSIONAL"
                ),
                true
        );

        MockMultipartFile file = new MockMultipartFile(
                "file", "peter_inline_cert.pdf", "application/pdf", inlineHybridPdf);

        MvcResult result = mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "Peter Ndomba")
                        .param("candidateEmail", "peter.inline@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.extractionMethod").value("HYBRID_PDFBOX_OCR"))
                .andExpect(jsonPath("$.application.pageCount").value(1))
                .andReturn();

        JsonNode appNode = objectMapper.readTree(result.getResponse().getContentAsString()).get("application");
        assertThat(appNode.get("extractedSkills").toString()).contains("Java", "PostgreSQL");
        assertThat(appNode.get("certifications").toString().toUpperCase()).contains("ORACLE CERTIFIED");
    }

    @Test
    @DisplayName("TC-24: Scanned leadership certificate yields concise Certificate Info summary and small ranking weight")
    void scannedLeadershipCertificateSummarizedAndAwardedMinorWeight() throws Exception {
        byte[] hybridPdf = createHybridWrittenAndScannedPdf(
                List.of(
                        "COLLIN AGABA - BACKEND DEVELOPER",
                        "4 years of experience developing Java and Spring Boot services.",
                        "Skills: Java, Spring Boot, PostgreSQL, Docker",
                        "Education: Bachelor of Science in Computer Science"
                ),
                List.of(
                        "LEADERSHIP CERTIFICATE",
                        "Best in leadership"
                ),
                false
        );

        MockMultipartFile file = new MockMultipartFile(
                "file", "collin_leadership_hybrid.pdf", "application/pdf", hybridPdf);

        MvcResult result = mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(javaJobId))
                        .param("candidateName", "Collin Agaba")
                        .param("candidateEmail", "collin.leadership@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.extractionMethod").value("HYBRID_PDFBOX_OCR"))
                .andReturn();

        JsonNode appNode = objectMapper.readTree(result.getResponse().getContentAsString()).get("application");
        assertThat(appNode.get("certifications").toString()).contains("Leadership Certificate: Best in leadership");
        assertThat(appNode.get("resumeExcerpt").asText())
                .contains("Certificate Info: Leadership Certificate: Best in leadership")
                .contains("Highlights:");
        assertThat(appNode.get("certificationsScore").asDouble()).isBetween(1.0, 3.5);
    }

    public static byte[] createDigitalPdf(List<String> lines) throws Exception {
        return createMultiPageDigitalPdf(List.of(lines));
    }

    public static byte[] createHybridWrittenAndScannedPdf(
            List<String> digitalLines,
            List<String> scannedImageLines,
            boolean inlineOnSamePage
    ) throws Exception {
        BufferedImage scanImg = renderTextImage(scannedImageLines);
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDPage firstPage = new PDPage(PDRectangle.LETTER);
            doc.addPage(firstPage);
            try (PDPageContentStream cs = new PDPageContentStream(doc, firstPage)) {
                cs.beginText();
                cs.setFont(font, 12);
                cs.setLeading(18f);
                cs.newLineAtOffset(50, 720);
                for (String line : digitalLines) {
                    cs.showText(line);
                    cs.newLine();
                }
                cs.endText();
                if (inlineOnSamePage) {
                    PDImageXObject inlineObj = LosslessFactory.createFromImage(doc, scanImg);
                    cs.drawImage(inlineObj, 30, 80, 520, 320);
                }
            }
            if (!inlineOnSamePage) {
                PDPage scanPage = new PDPage(PDRectangle.LETTER);
                doc.addPage(scanPage);
                PDImageXObject pageObj = LosslessFactory.createFromImage(doc, scanImg);
                try (PDPageContentStream cs2 = new PDPageContentStream(doc, scanPage)) {
                    cs2.drawImage(pageObj, 20, 220, 560, 400);
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private static BufferedImage renderTextImage(List<String> lines) {
        BufferedImage img = new BufferedImage(1400, 1000, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 1400, 1000);
        g.setColor(Color.BLACK);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setFont(new Font("SansSerif", Font.BOLD, 34));
        int y = 120;
        for (String line : lines) {
            g.drawString(line, 80, y);
            y += 70;
        }
        g.dispose();
        return img;
    }

    public static byte[] createMultiPageDigitalPdf(List<List<String>> pagesLines) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDType1Font font = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            for (List<String> lines : pagesLines) {
                PDPage page = new PDPage(PDRectangle.LETTER);
                doc.addPage(page);
                try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                    cs.beginText();
                    cs.setFont(font, 12);
                    cs.setLeading(18f);
                    cs.newLineAtOffset(50, 720);
                    for (String line : lines) {
                        cs.showText(line);
                        cs.newLine();
                    }
                    cs.endText();
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    public static byte[] createImageOnlyPdf(List<String> lines) throws Exception {
        BufferedImage img = new BufferedImage(1400, 1000, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 1400, 1000);
        g.setColor(Color.BLACK);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setFont(new Font("SansSerif", Font.BOLD, 34));
        int y = 120;
        for (String line : lines) {
            g.drawString(line, 80, y);
            y += 70;
        }
        g.dispose();

        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.LETTER);
            doc.addPage(page);
            PDImageXObject pdImage = LosslessFactory.createFromImage(doc, img);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.drawImage(pdImage, 20, 260, 560, 400);
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
