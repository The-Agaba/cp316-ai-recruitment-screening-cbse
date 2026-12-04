package com.udom.cp316.recruitment.shared;

import com.udom.cp316.recruitment.screening.ResumeParsingIntegrationTest;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.icegreen.greenmail.util.GreenMail;
import com.udom.cp316.recruitment.screening.component.api.OcrEngineComponent;
import com.udom.cp316.recruitment.job.JobPostingRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ExceptionHandlingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    @Autowired
    private OcrEngineComponent ocrEngineComponent;

    @Autowired
    private GreenMail greenMail;

    private String jwt;
    private Long jobId;

    @BeforeEach
    void setUp() throws Exception {
        ReflectionTestUtils.setField(ocrEngineComponent, "language", "eng");
        String loginBody = objectMapper.writeValueAsString(Map.of(
                "email", "recruiter@udom.ac.tz",
                "password", "Recruiter123!"
        ));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andReturn();
        jwt = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
        jobId = jobPostingRepository.findAll().get(0).getId();
    }

    @AfterEach
    void tearDown() {
        ReflectionTestUtils.setField(ocrEngineComponent, "language", "eng");
        if (!greenMail.isRunning()) {
            greenMail.start();
        }
    }

    @Test
    @DisplayName("TC-07: Non-PDF upload throws InvalidResumeFormatException (HTTP 400) with FAILED trace")
    void invalidFileFormatHandledCleanly() throws Exception {
        MockMultipartFile invalidFile = new MockMultipartFile(
                "file", "bad_resume.txt", "text/plain",
                "This is plain text, not a PDF".getBytes(StandardCharsets.UTF_8));

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(invalidFile)
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Invalid User")
                        .param("candidateEmail", "invalid@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_RESUME_FORMAT"))
                .andExpect(jsonPath("$.component").value("Apache PDFBox"))
                .andExpect(jsonPath("$.componentTrace[0].status").value("FAILED"));
    }

    @Test
    @DisplayName("TC-08: Blank PDF throws MissingResumeDataException (HTTP 422)")
    void blankPdfThrowsMissingResumeData() throws Exception {
        byte[] blankPdf;
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            doc.addPage(new PDPage());
            doc.save(out);
            blankPdf = out.toByteArray();
        }

        MockMultipartFile file = new MockMultipartFile("file", "blank.pdf", "application/pdf", blankPdf);

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Blank Resume")
                        .param("candidateEmail", "blank@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.errorCode").value("MISSING_RESUME_DATA"));
    }

    @Test
    @DisplayName("TC-09: Missing OCR tessdata returns HTTP 502 OcrProcessingException with partial trace")
    void simulatedOcrFailureReturns502() throws Exception {
        ReflectionTestUtils.setField(ocrEngineComponent, "language", "missing_lang");

        byte[] scannedPdf = ResumeParsingIntegrationTest.createImageOnlyPdf(List.of(
                "SCANNED TEST RESUME",
                "Java Spring Boot Docker"
        ));

        MockMultipartFile file = new MockMultipartFile("file", "scanned.pdf", "application/pdf", scannedPdf);

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "OCR Fault Test")
                        .param("candidateEmail", "ocrfault@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("OCR_PROCESSING_FAILURE"))
                .andExpect(jsonPath("$.component").value("Tesseract OCR (Tess4J)"))
                .andExpect(jsonPath("$.componentTrace[2].status").value("FAILED"));
    }

    @Test
    @DisplayName("TC-10: Unavailable SMTP relay throws EmailDeliveryException and degrades gracefully while preserving status update")
    void simulatedEmailFailureDegradesGracefully() throws Exception {
        byte[] pdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "DANNY TEST",
                "4 years of experience in Java and Spring Boot.",
                "Skills: Java, Spring Boot, PostgreSQL, Docker",
                "Education: Bachelor of Science"
        ));

        MvcResult screenResult = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "danny.pdf", "application/pdf", pdf))
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Danny Test")
                        .param("candidateEmail", "danny@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andReturn();

        long appId = objectMapper.readTree(screenResult.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        greenMail.stop();

        mockMvc.perform(patch("/api/applications/" + appId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SHORTLISTED")))
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.application.status").value("SHORTLISTED"))
                .andExpect(jsonPath("$.application.notificationStatus").value("FAILED"))
                .andExpect(jsonPath("$.componentTrace[0].status").value("DEGRADED_FAILURE"));
    }

    @Test
    @DisplayName("TC-17: Corrupt PDF with valid %PDF- header triggers InvalidResumeFormatException (HTTP 400)")
    void corruptPdfWithHeaderRejectedCleanly() throws Exception {
        byte[] corruptBytes = "%PDF-1.7\n%CORRUPTED_STREAM_DATA_NO_XREF_TRAILER".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile("file", "corrupt.pdf", "application/pdf", corruptBytes);

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(file)
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Corrupt PDF")
                        .param("candidateEmail", "corrupt@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("INVALID_RESUME_FORMAT"))
                .andExpect(jsonPath("$.component").value("Apache PDFBox"))
                .andExpect(jsonPath("$.componentTrace[0].status").value("FAILED"));
    }
}
