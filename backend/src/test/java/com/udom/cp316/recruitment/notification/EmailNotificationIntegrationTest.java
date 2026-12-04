package com.udom.cp316.recruitment.notification;

import com.udom.cp316.recruitment.screening.ResumeParsingIntegrationTest;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.icegreen.greenmail.util.GreenMail;
import com.udom.cp316.recruitment.job.JobPostingRepository;
import jakarta.mail.internet.MimeMessage;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EmailNotificationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JobPostingRepository jobPostingRepository;

    @Autowired
    private GreenMail greenMail;

    private String jwt;
    private Long jobId;

    @BeforeEach
    void setUp() throws Exception {
        greenMail.purgeEmailFromAllMailboxes();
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

    @Test
    @DisplayName("TC-06: Shortlisting candidate invokes Spring Mail over SMTP and delivers notification to GreenMail")
    void shortlistSendsRealSmtpNotification() throws Exception {
        byte[] pdf = ResumeParsingIntegrationTest.createDigitalPdf(List.of(
                "GRACE NEEMA",
                "5 years of experience in backend Java engineering.",
                "Skills: Java, Spring Boot, PostgreSQL, Docker, AWS",
                "Education: Bachelor of Science in Computer Science"
        ));

        MvcResult screenResult = mockMvc.perform(multipart("/api/applications/screen")
                        .file(new MockMultipartFile("file", "grace.pdf", "application/pdf", pdf))
                        .param("jobId", String.valueOf(jobId))
                        .param("candidateName", "Grace Neema")
                        .param("candidateEmail", "grace.neema@example.com")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isCreated())
                .andReturn();

        long appId = objectMapper.readTree(screenResult.getResponse().getContentAsString())
                .get("application").get("id").asLong();

        mockMvc.perform(patch("/api/applications/" + appId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SHORTLISTED")))
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.application.status").value("SHORTLISTED"))
                .andExpect(jsonPath("$.application.notificationStatus").value("SENT"));

        MimeMessage[] received = greenMail.getReceivedMessages();
        assertThat(received).hasSize(1);
        assertThat(received[0].getAllRecipients()[0].toString()).isEqualTo("grace.neema@example.com");
        assertThat(received[0].getSubject()).contains("SHORTLISTED");
        String body = received[0].getContent().toString();
        assertThat(body).contains("Grace Neema");
        assertThat(body).contains("You Have Been Shortlisted!");
        assertThat(body).contains("TalentScreen");
        assertThat(received[0].getContentType().toLowerCase()).contains("text/html");
    }
}
