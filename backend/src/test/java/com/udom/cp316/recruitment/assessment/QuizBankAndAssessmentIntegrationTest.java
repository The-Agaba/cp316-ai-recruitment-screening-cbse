package com.udom.cp316.recruitment.assessment;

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

import java.util.HashMap;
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
class QuizBankAndAssessmentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String recruiterJwt;
    private String candidateJwt;

    @BeforeEach
    void setUp() throws Exception {
        recruiterJwt = loginAndExtractJwt("recruiter@udom.ac.tz", "Recruiter123!");
        candidateJwt = loginAndExtractJwt("candidate@udom.ac.tz", "Candidate123!");
    }

    private String loginAndExtractJwt(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("email", email, "password", password));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    @DisplayName("TC-18: Question bank seeds 60+ multi-domain items; supports custom CRUD, job pinning, timer, and one-attempt lock")
    void questionBankAndTimedAssessmentLifecycle() throws Exception {
        // 1. Candidate is forbidden from managing recruiter bank or job quiz configuration
        mockMvc.perform(get("/api/quiz-bank")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isForbidden());

        // 2. Recruiter lists 60+ seeded benchmark questions across 10 categories
        MvcResult bankRes = mockMvc.perform(get("/api/quiz-bank")
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode bankJson = objectMapper.readTree(bankRes.getResponse().getContentAsString());
        assertThat(bankJson.get("totalCount").asInt()).isGreaterThanOrEqualTo(60);
        assertThat(bankJson.get("categories").size()).isGreaterThanOrEqualTo(10);
        long firstSystemId = bankJson.get("questions").get(0).get("id").asLong();

        // System benchmark questions cannot be deleted (409 Conflict)
        mockMvc.perform(delete("/api/quiz-bank/" + firstSystemId)
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isConflict());

        // 3. Recruiter creates a custom question in Business/Ops or Engineering and updates it
        String createQuestionBody = objectMapper.writeValueAsString(Map.of(
                "category", "Backend & Java",
                "skillLabel", "Spring Boot Custom",
                "tags", "spring boot,java,custom",
                "difficulty", "HARD",
                "prompt", "Which annotation binds URL path segments in Spring MVC controllers?",
                "options", List.of("@RequestParam", "@PathVariable", "@RequestBody", "@RequestHeader"),
                "correctIndex", 1,
                "explanation", "@PathVariable extracts URI template variables such as /jobs/{id}."
        ));
        MvcResult createdQRes = mockMvc.perform(post("/api/quiz-bank")
                        .header("Authorization", "Bearer " + recruiterJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createQuestionBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sourceType").value("RECRUITER"))
                .andReturn();
        long customQId = objectMapper.readTree(createdQRes.getResponse().getContentAsString()).get("id").asLong();

        // 4. Create a temporary job and pin the custom question with 4 questions and 420s timer
        String createJobBody = objectMapper.writeValueAsString(Map.of(
                "title", "Assessment QA Test Role",
                "department", "Software Engineering",
                "location", "Remote",
                "description", "Role for quiz configuration testing.",
                "requiredSkills", "Java, Spring Boot, SQL",
                "preferredSkills", "Docker",
                "minExperienceYears", 2.0,
                "requiredEducation", "Bachelor's Degree",
                "preferredCertifications", "AWS Certified"
        ));
        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + recruiterJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createJobBody))
                .andExpect(status().isCreated())
                .andReturn();
        long jobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        String configBody = objectMapper.writeValueAsString(Map.of(
                "questionIds", List.of(customQId),
                "questionCount", 4,
                "timeLimitSeconds", 420
        ));
        mockMvc.perform(put("/api/jobs/" + jobId + "/quiz-config")
                        .header("Authorization", "Bearer " + recruiterJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(configBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionCount").value(4))
                .andExpect(jsonPath("$.timeLimitSeconds").value(420))
                .andExpect(jsonPath("$.pinnedQuestions[0].id").value(customQId));

        // 5. Candidate applies and opens the timed Skill Check quiz
        byte[] pdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "CANDIDATE QUIZ TESTER",
                "Worked 3 years building Java and Spring Boot REST APIs backed by PostgreSQL.",
                "Skills: Java, Spring Boot, SQL, Docker"
        ));
        MvcResult applyRes = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "quiz_candidate.pdf", "application/pdf", pdf))
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Demo Candidate")
                        .param("candidateEmail", "candidate@udom.ac.tz")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isCreated())
                .andReturn();
        long appId = objectMapper.readTree(applyRes.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        MvcResult paperRes = mockMvc.perform(get("/api/applications/" + appId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeLimitSeconds").value(420))
                .andExpect(jsonPath("$.pinnedCount").value(1))
                .andReturn();
        JsonNode paperJson = objectMapper.readTree(paperRes.getResponse().getContentAsString());
        assertThat(paperJson.get("questions").size()).isEqualTo(4);
        assertThat(paperJson.get("remainingSeconds").asInt()).isBetween(415, 420);

        // Verify correctIndex is never exposed in candidate payload, and customQId is included
        boolean containsCustom = false;
        Map<String, Integer> submissionMap = new HashMap<>();
        for (JsonNode qNode : paperJson.get("questions")) {
            assertThat(qNode.has("correctIndex")).isFalse();
            String qIdStr = qNode.get("id").asText();
            if (Long.parseLong(qIdStr) == customQId) {
                containsCustom = true;
                submissionMap.put(qIdStr, 1); // exact right answer
            } else {
                submissionMap.put(qIdStr, 0);
            }
        }
        assertThat(containsCustom).isTrue();

        // Reloading /quiz preserves exact same assigned question order
        MvcResult reloadRes = mockMvc.perform(get("/api/applications/" + appId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode reloadJson = objectMapper.readTree(reloadRes.getResponse().getContentAsString());
        assertThat(reloadJson.get("questions").get(0).get("id").asText())
                .isEqualTo(paperJson.get("questions").get(0).get("id").asText());

        // 6. Candidate submits quiz once -> graded with duration, submissionReason=MANUAL, second submission locked (409 Conflict)
        String submitBody = objectMapper.writeValueAsString(Map.of("answers", submissionMap));
        mockMvc.perform(post("/api/applications/" + appId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalQuestions").value(4))
                .andExpect(jsonPath("$.timedOut").value(false))
                .andExpect(jsonPath("$.submissionReason").value("MANUAL"))
                .andExpect(jsonPath("$.application.quizSubmissionReason").value("MANUAL"));

        mockMvc.perform(post("/api/applications/" + appId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isConflict());

        // 6b. Second application simulates proctored SCREEN_SWITCH auto-submission audit trail and lock
        MvcResult switchApplyRes = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "proctor_candidate.pdf", "application/pdf", pdf))
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Demo Candidate")
                        .param("candidateEmail", "candidate@udom.ac.tz")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isCreated())
                .andReturn();
        long switchAppId = objectMapper.readTree(switchApplyRes.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        mockMvc.perform(get("/api/applications/" + switchAppId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt))
                .andExpect(status().isOk());

        String screenSwitchBody = objectMapper.writeValueAsString(Map.of(
                "answers", Map.of(),
                "submissionReason", "SCREEN_SWITCH"
        ));
        mockMvc.perform(post("/api/applications/" + switchAppId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(screenSwitchBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submissionReason").value("SCREEN_SWITCH"))
                .andExpect(jsonPath("$.application.quizSubmissionReason").value("SCREEN_SWITCH"));

        mockMvc.perform(post("/api/applications/" + switchAppId + "/quiz")
                        .header("Authorization", "Bearer " + candidateJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(screenSwitchBody))
                .andExpect(status().isConflict());

        // 7. Recruiter can delete the custom question afterward
        mockMvc.perform(delete("/api/quiz-bank/" + customQId)
                        .header("Authorization", "Bearer " + recruiterJwt))
                .andExpect(status().isNoContent());
    }
}
