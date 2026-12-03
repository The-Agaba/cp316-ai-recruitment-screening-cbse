package com.udom.cp316.recruitment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.udom.cp316.recruitment.entity.JobPosting;
import com.udom.cp316.recruitment.repository.CandidateApplicationRepository;
import com.udom.cp316.recruitment.repository.JobPostingRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CandidateRankingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    @Autowired
    private CandidateApplicationRepository applicationRepository;

    private String jwt;
    private JobPosting seniorJob;

    @BeforeEach
    void setUp() throws Exception {
        applicationRepository.deleteAll();
        String loginBody = objectMapper.writeValueAsString(Map.of(
                "email", "recruiter@udom.ac.tz",
                "password", "Recruiter123!"
        ));
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andReturn();
        jwt = objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
        seniorJob = jobPostingRepository.findAll().stream()
                .filter(j -> j.getTitle().contains("Senior Java"))
                .findFirst()
                .orElseThrow();
    }

    @Test
    @DisplayName("TC-05: CandidateRankingEngine ranks senior candidate above junior candidate and persists sorted leaderboard")
    void rankingEngineOrdersSeniorAboveJunior() throws Exception {
        byte[] juniorPdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "BOB JUMA - JUNIOR DEVELOPER",
                "1 year of experience in web development.",
                "Skills: Java, HTML, CSS, Git",
                "Education: Bachelor of Science in Computer Engineering"
        ));

        byte[] seniorPdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "ALICE MWITA - SENIOR JAVA ARCHITECT",
                "6 years of experience building Java, Spring Boot, PostgreSQL, Docker, AWS, and Microservices backend systems.",
                "Skills: Java, Spring Boot, PostgreSQL, Docker, AWS, Spring Security, Microservices, JUnit",
                "Education: Master of Science in Computer Science",
                "Certifications: AWS Certified Solutions Architect"
        ));

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "bob.pdf", "application/pdf", juniorPdf))
                        .param("jobId", String.valueOf(seniorJob.getId()))
                        .param("candidateName", "Bob Juma")
                        .param("candidateEmail", "bob@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated());

        mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "alice.pdf", "application/pdf", seniorPdf))
                        .param("jobId", String.valueOf(seniorJob.getId()))
                        .param("candidateName", "Alice Mwita")
                        .param("candidateEmail", "alice@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated());

        MvcResult rankedResult = mockMvc.perform(get("/api/applications")
                        .param("jobId", String.valueOf(seniorJob.getId()))
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode list = objectMapper.readTree(rankedResult.getResponse().getContentAsString());
        assertThat(list.size()).isEqualTo(2);
        assertThat(list.get(0).get("candidateName").asText()).isEqualTo("Alice Mwita");
        assertThat(list.get(1).get("candidateName").asText()).isEqualTo("Bob Juma");
        assertThat(list.get(0).get("totalScore").asDouble()).isGreaterThan(80.0);
        assertThat(list.get(0).get("totalScore").asDouble())
                .isGreaterThan(list.get(1).get("totalScore").asDouble());
        assertThat(list.get(0).get("recommendation").asText()).isEqualTo("SHORTLIST");
    }

    @Test
    @DisplayName("TC-21: Candidate can fetch 5-question role Skill Check quiz and submit answers for server grading")
    void skillQuizPaperAndGradingPersistScore() throws Exception {
        byte[] seniorPdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "ALICE MWITA - SENIOR JAVA ARCHITECT",
                "6 years of experience in backend systems.",
                "Skills: Java, Spring Boot, PostgreSQL, Docker",
                "EXPERIENCE",
                "- Built Spring Boot REST APIs with Java, Docker, and PostgreSQL."
        ));

        MvcResult screenRes = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "alice.pdf", "application/pdf", seniorPdf))
                        .param("jobId", String.valueOf(seniorJob.getId()))
                        .param("candidateName", "Alice Mwita")
                        .param("candidateEmail", "alice@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andReturn();

        long appId = objectMapper.readTree(screenRes.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        MvcResult quizRes = mockMvc.perform(get("/api/applications/" + appId + "/quiz")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode questions = objectMapper.readTree(quizRes.getResponse().getContentAsString()).get("questions");
        assertThat(questions.size()).isEqualTo(5);

        String submitBody = objectMapper.writeValueAsString(Map.of(
                "answers", Map.of(questions.get(0).get("id").asText(), 1)
        ));

        MvcResult gradedRes = mockMvc.perform(post("/api/applications/" + appId + "/quiz")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode gradedJson = objectMapper.readTree(gradedRes.getResponse().getContentAsString());
        assertThat(gradedJson.get("totalQuestions").asInt()).isEqualTo(5);
        assertThat(gradedJson.get("application").get("quizScore").isNull()).isFalse();
    }

    @Test
    @DisplayName("TC-23: End-to-end resume screening supports arbitrary non-programming jobs using dynamic skill criteria")
    void screensNonProgrammingJobDynamicallyEndToEnd() throws Exception {
        String jobBody = objectMapper.writeValueAsString(Map.of(
                "title", "Senior Financial & Tax Auditor",
                "department", "Finance & Operations",
                "location", "Dodoma",
                "description", "Lead statutory audits, tax compliance reviews, and IFRS reporting.",
                "requiredSkills", "IFRS, Tax Compliance, Financial Modeling, Auditing, Budgeting",
                "preferredSkills", "Excel, Risk Management",
                "minExperienceYears", 3.0,
                "requiredEducation", "Bachelor's Degree",
                "requiredEducationTier", 2,
                "preferredCertifications", "CPA, ACCA"
        ));

        MvcResult jobRes = mockMvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jobBody))
                .andExpect(status().isCreated())
                .andReturn();

        long financeJobId = objectMapper.readTree(jobRes.getResponse().getContentAsString()).get("id").asLong();

        byte[] financePdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "FATUMA RASHID - SENIOR FINANCIAL AUDITOR",
                "5 years of experience in statutory auditing and corporate finance.",
                "EXPERIENCE",
                "- Audited annual accounts under IFRS, prepared Budgeting packs, and managed Tax Compliance filings.",
                "- Analyzed forecasts via Financial Modeling and Excel spreadsheets to strengthen Risk Management.",
                "EDUCATION & CREDENTIALS",
                "Bachelor of Commerce in Accounting",
                "Certifications: CPA"
        ));

        MvcResult screenRes = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "fatuma_finance_cv.pdf", "application/pdf", financePdf))
                        .param("jobId", String.valueOf(financeJobId))
                        .param("candidateName", "Fatuma Rashid")
                        .param("candidateEmail", "fatuma.audit@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode appJson = objectMapper.readTree(screenRes.getResponse().getContentAsString()).get("application");
        assertThat(appJson.get("skillsScore").asDouble()).isGreaterThan(45.0);
        assertThat(appJson.get("matchedSkills").toString()).contains("IFRS", "Tax Compliance", "Auditing", "Budgeting");
        assertThat(appJson.get("certifications").toString()).contains("CPA");
        assertThat(appJson.get("recommendation").asText()).isEqualTo("SHORTLIST");
    }
}
