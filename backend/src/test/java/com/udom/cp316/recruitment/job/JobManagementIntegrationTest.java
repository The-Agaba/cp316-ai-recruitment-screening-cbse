package com.udom.cp316.recruitment.job;

import com.udom.cp316.recruitment.screening.ResumeParsingIntegrationTest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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

import java.util.List;
import java.util.Map;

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
class JobManagementIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String recruiterJwt;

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
        recruiterJwt = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    @DisplayName("TC-14: Recruiter can create, update, and delete unlinked job; linked job deletion returns HTTP 409 Conflict")
    void jobCrudAndConflictProtection() throws Exception {
        String createBody = objectMapper.writeValueAsString(Map.of(
                "title", "QA Automation Engineer",
                "department", "Quality Assurance",
                "location", "Dodoma",
                "description", "Automate end-to-end CBSE testing.",
                "requiredSkills", "Java, JUnit, Docker",
                "preferredSkills", "TypeScript, React",
                "minExperienceYears", 2.0,
                "requiredEducation", "Bachelor's Degree",
                "preferredCertifications", "ISTQB"
        ));

        MvcResult createRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + recruiterJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("QA Automation Engineer"))
                .andReturn();

        long createdId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        String updateBody = objectMapper.writeValueAsString(Map.of(
                "title", "Senior QA Automation Engineer",
                "department", "Quality Assurance",
                "location", "Hybrid",
                "description", "Lead end-to-end CBSE verification.",
                "requiredSkills", "Java, JUnit, Docker, CI/CD",
                "preferredSkills", "TypeScript",
                "minExperienceYears", 4.0,
                "requiredEducation", "Master's Degree",
                "preferredCertifications", "AWS Certified"
        ));

        mockMvc.perform(put("/api/jobs/" + createdId)
                        .header("Authorization", "Bearer " + recruiterJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Senior QA Automation Engineer"))
                .andExpect(jsonPath("$.requiredEducationTier").value(3));

        // Delete unlinked job succeeds
        mockMvc.perform(delete("/api/jobs/" + createdId)
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isNoContent());

        // Create second job, attach an application, then confirm delete returns 409 Conflict
        MvcResult linkedCreate = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + recruiterJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode linkedNode = objectMapper.readTree(linkedCreate.getResponse().getContentAsString());
        long linkedJobId = linkedNode.get("id").asLong();

        byte[] pdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "QA CANDIDATE",
                "3 years of experience in Java and JUnit.",
                "Skills: Java, JUnit, Docker"
        ));
        mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "qa.pdf", "application/pdf", pdf))
                        .param("jobId", String.valueOf(linkedJobId))
                        .param("candidateName", "QA Candidate")
                        .param("candidateEmail", "qa@example.com")
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/jobs/" + linkedJobId)
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("CONFLICT"));

        mockMvc.perform(get("/api/jobs/" + linkedJobId))
                .andExpect(status().isOk());
    }
}
