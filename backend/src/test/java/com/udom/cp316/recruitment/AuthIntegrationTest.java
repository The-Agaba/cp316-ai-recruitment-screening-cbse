package com.udom.cp316.recruitment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.udom.cp316.recruitment.entity.User;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
import com.udom.cp316.recruitment.repository.UserRepository;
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

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    @DisplayName("TC-01: Spring Security authenticates seeded recruiter and issues valid JWT for protected endpoints")
    void loginSuccessAndAccessProtectedEndpoint() throws Exception {
        String jwt = loginAndGetToken("recruiter@udom.ac.tz", "Recruiter123!");
        assertThat(jwt).isNotBlank();

        mockMvc.perform(get("/api/applications")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("TC-02: Invalid credentials trigger AuthenticationFailureException (HTTP 401) attributed to Spring Security")
    void invalidPasswordReturnsStructuredUnauthorizedError() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "email", "recruiter@udom.ac.tz",
                "password", "WrongPassword!"
        ));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.errorCode").value("AUTHENTICATION_FAILURE"))
                .andExpect(jsonPath("$.component").value("Spring Security"));
    }

    @Test
    @DisplayName("TC-11: Public registration rejects RECRUITER privilege escalation (403) and permits CANDIDATE registration")
    void publicRegistrationBlocksRecruiterAndAllowsCandidate() throws Exception {
        String escalationPayload = objectMapper.writeValueAsString(Map.of(
                "fullName", "Escalation Attempt",
                "email", "escalate@example.com",
                "password", "Password123!",
                "role", "RECRUITER"
        ));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(escalationPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("ACCESS_DENIED"));

        String candidatePayload = objectMapper.writeValueAsString(Map.of(
                "fullName", "New Candidate",
                "email", "new.candidate@example.com",
                "password", "Password123!",
                "role", "CANDIDATE"
        ));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(candidatePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("CANDIDATE"))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    @DisplayName("TC-12: Candidate role is blocked from recruiter-only endpoints (applications, job mutations) and removed demo endpoints return 404")
    void candidateCannotAccessRecruiterEndpoints() throws Exception {
        String candidateJwt = loginAndGetToken("candidate@udom.ac.tz", "Candidate123!");
        String recruiterJwt = loginAndGetToken("recruiter@udom.ac.tz", "Recruiter123!");
        long jobId = jobPostingRepository.findAll().get(0).getId();

        mockMvc.perform(get("/api/applications")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isForbidden());

        String jobBody = objectMapper.writeValueAsString(Map.of(
                "title", "Unauthorized Job",
                "department", "IT",
                "location", "Dodoma",
                "description", "Test",
                "requiredSkills", "Java",
                "minExperienceYears", 1
        ));
        mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + candidateJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jobBody))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/jobs/" + jobId)
                        .header("Authorization", "Bearer " + candidateJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jobBody))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/jobs/" + jobId)
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/demo/faults")
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("TC-13: Candidate resume submission enforces authenticated email ownership and blocks cross-candidate reads")
    void candidateEmailIsolationEnforcedOnUploadAndRead() throws Exception {
        String recruiterJwt = loginAndGetToken("recruiter@udom.ac.tz", "Recruiter123!");
        String candidateJwt = loginAndGetToken("candidate@udom.ac.tz", "Candidate123!");
        long jobId = jobPostingRepository.findAll().get(0).getId();

        // Recruiter screens another candidate
        byte[] otherPdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "OTHER CANDIDATE",
                "3 years of experience in Java and Spring Boot.",
                "Skills: Java, Spring Boot, PostgreSQL"
        ));
        MvcResult otherRes = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "other.pdf", "application/pdf", otherPdf))
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Other Person")
                        .param("candidateEmail", "other.person@example.com")
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isCreated())
                .andReturn();
        long otherAppId = objectMapper.readTree(otherRes.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        // Candidate cannot read another candidate's application by ID
        mockMvc.perform(get("/api/applications/" + otherAppId)
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isForbidden());

        // Candidate attempts to spoof candidateEmail during upload; backend overrides to candidate@udom.ac.tz
        MvcResult ownRes = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "mine.pdf", "application/pdf", otherPdf))
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Demo Candidate")
                        .param("candidateEmail", "spoofed@example.com")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.application.candidateEmail").value("candidate@udom.ac.tz"))
                .andReturn();

        long ownAppId = objectMapper.readTree(ownRes.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        mockMvc.perform(get("/api/applications/" + ownAppId)
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.candidateEmail").value("candidate@udom.ac.tz"));
    }

    @Test
    @DisplayName("TC-19: Candidate registration creates verification token and GET /api/auth/verify-email activates emailVerified")
    void candidateRegistrationAndEmailVerification() throws Exception {
        String email = "verify.me@example.com";
        String payload = objectMapper.writeValueAsString(Map.of(
                "fullName", "Verify Tester",
                "email", email,
                "password", "Password123!",
                "role", "CANDIDATE"
        ));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.emailVerified").value(false));

        User saved = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(saved.isEmailVerified()).isFalse();
        assertThat(saved.getVerificationToken()).isNotBlank();

        mockMvc.perform(get("/api/auth/verify-email")
                        .param("token", saved.getVerificationToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true))
                .andExpect(jsonPath("$.email").value(email));

        User updated = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(updated.isEmailVerified()).isTrue();
        assertThat(updated.getVerificationToken()).isNull();
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of("email", email, "password", password));
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
