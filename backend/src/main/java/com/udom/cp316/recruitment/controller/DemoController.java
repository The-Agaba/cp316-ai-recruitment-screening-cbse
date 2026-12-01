package com.udom.cp316.recruitment.controller;

import com.udom.cp316.recruitment.config.EmbeddedSmtpConfig;
import com.udom.cp316.recruitment.config.EmbeddedSmtpConfig.CapturedEmail;
import com.udom.cp316.recruitment.dto.ApplicationDtos.ScreeningResultResponse;
import com.udom.cp316.recruitment.service.FaultSimulationState;
import com.udom.cp316.recruitment.service.ScreeningService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/demo")
public class DemoController {

    private final FaultSimulationState faultSimulationState;
    private final EmbeddedSmtpConfig smtpConfig;
    private final ScreeningService screeningService;

    private static final List<SampleResumeDescriptor> SAMPLE_RESUMES = List.of(
            new SampleResumeDescriptor(
                    "alice_senior_java_dev.pdf",
                    "Alice Mwita (Senior Digital PDF)",
                    "alice.mwita@example.com",
                    "Digital PDF parsed by Apache PDFBox + OpenNLP (6 yrs exp, MSc, AWS cert)."
            ),
            new SampleResumeDescriptor(
                    "bob_junior_dev.pdf",
                    "Bob Juma (Junior Digital PDF)",
                    "bob.juma@example.com",
                    "Digital PDF with entry-level Java & web skills (1 yr exp, BSc)."
            ),
            new SampleResumeDescriptor(
                    "carol_scanned_resume.pdf",
                    "Carol Kiluvia (Scanned Image-Only PDF -> OCR)",
                    "carol.kiluvia@example.com",
                    "Image-only PDF containing zero embedded text; triggers PDFBox -> Tesseract OCR fallback."
            ),
            new SampleResumeDescriptor(
                    "invalid_corrupt_resume.txt",
                    "Invalid Non-PDF Resume (Exception Demo)",
                    "invalid.test@example.com",
                    "Plain text file demonstrating InvalidResumeFormatException from Apache PDFBox."
            )
    );

    public DemoController(
            FaultSimulationState faultSimulationState,
            EmbeddedSmtpConfig smtpConfig,
            ScreeningService screeningService
    ) {
        this.faultSimulationState = faultSimulationState;
        this.smtpConfig = smtpConfig;
        this.screeningService = screeningService;
    }

    @GetMapping("/faults")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<Map<String, Boolean>> getFaultStates() {
        return ResponseEntity.ok(Map.of(
                "simulateOcrFailure", faultSimulationState.isSimulateOcrFailure(),
                "simulateEmailFailure", faultSimulationState.isSimulateEmailFailure()
        ));
    }

    @PostMapping("/faults")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<Map<String, Boolean>> updateFaultStates(@RequestBody Map<String, Boolean> body) {
        if (body.containsKey("simulateOcrFailure")) {
            faultSimulationState.setSimulateOcrFailure(Boolean.TRUE.equals(body.get("simulateOcrFailure")));
        }
        if (body.containsKey("simulateEmailFailure")) {
            faultSimulationState.setSimulateEmailFailure(Boolean.TRUE.equals(body.get("simulateEmailFailure")));
        }
        return getFaultStates();
    }

    @GetMapping("/emails")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<List<CapturedEmail>> listSentEmails() {
        return ResponseEntity.ok(smtpConfig.getCapturedEmails());
    }

    @DeleteMapping("/emails")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<Void> clearSentEmails() {
        smtpConfig.clearEmails();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/samples")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<List<SampleResumeDescriptor>> listSampleResumes() {
        return ResponseEntity.ok(SAMPLE_RESUMES);
    }

    @PostMapping("/samples/screen")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<ScreeningResultResponse> screenSampleResume(
            @RequestParam("sampleFilename") String sampleFilename,
            @RequestParam("jobId") Long jobId,
            @RequestParam(value = "sendEmail", defaultValue = "false") boolean sendEmail
    ) throws IOException {
        SampleResumeDescriptor descriptor = SAMPLE_RESUMES.stream()
                .filter(s -> s.filename().equals(sampleFilename))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown sample resume: " + sampleFilename));

        Path samplePath = resolveSamplePath(descriptor.filename());
        byte[] bytes = Files.readAllBytes(samplePath);
        ScreeningResultResponse result = screeningService.screenResume(
                jobId,
                descriptor.candidateName(),
                descriptor.candidateEmail(),
                bytes,
                descriptor.filename(),
                sendEmail
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    private Path resolveSamplePath(String filename) {
        List<Path> candidates = List.of(
                Paths.get("sample-resumes", filename),
                Paths.get("..", "sample-resumes", filename)
        );
        for (Path candidate : candidates) {
            if (Files.exists(candidate)) {
                return candidate;
            }
        }
        throw new IllegalArgumentException("Sample resume file not found on disk: " + filename);
    }

    public record SampleResumeDescriptor(
            String filename,
            String candidateName,
            String candidateEmail,
            String description
    ) {
    }
}
