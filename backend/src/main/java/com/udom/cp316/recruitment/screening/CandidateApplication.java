package com.udom.cp316.recruitment.screening;

import com.udom.cp316.recruitment.job.JobPosting;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "candidate_applications")
public class CandidateApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "job_id", nullable = false)
    private JobPosting job;

    @Column(nullable = false, length = 120)
    private String candidateName;

    @Column(nullable = false, length = 160)
    private String candidateEmail;

    @Column(nullable = false, length = 200)
    private String resumeFilename;

    @Column(nullable = false, length = 40)
    private String extractionMethod;

    @Column(nullable = false)
    private int pageCount;

    @Column(length = 800)
    private String extractedSkills;

    @Column(length = 500)
    private String matchedSkills;

    @Column(length = 500)
    private String missingSkills;

    @Column(length = 120)
    private String highestEducation;

    @Column(length = 500)
    private String certifications;

    @Column(nullable = false)
    private double yearsOfExperience;

    @Column(nullable = false)
    private double totalScore;

    @Column(nullable = false)
    private double skillsScore;

    @Column(nullable = false)
    private double experienceScore;

    @Column(nullable = false)
    private double educationScore;

    @Column(nullable = false)
    private double certificationsScore;

    @Column(nullable = false, length = 30)
    private String recommendation;

    @Column(length = 900)
    private String rankingExplanation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApplicationStatus status = ApplicationStatus.SCREENED;

    @Column(nullable = false, length = 30)
    private String notificationStatus = "PENDING";

    @Column(length = 400)
    private String notificationDetail;

    @Column(columnDefinition = "TEXT")
    private String resumeExcerpt;

    @Column(name = "resume_content", columnDefinition = "bytea")
    private byte[] resumeContent;

    @Column(name = "submission_source", nullable = false, length = 20)
    private String submissionSource = "CANDIDATE";

    @Column(name = "full_resume_text", columnDefinition = "TEXT")
    private String fullResumeText;

    @Column(name = "evidence_backed_skills", columnDefinition = "TEXT")
    private String evidenceBackedSkills;

    @Column(name = "claimed_only_skills", columnDefinition = "TEXT")
    private String claimedOnlySkills;

    @Column(name = "keyword_stuffing_risk", length = 20)
    private String keywordStuffingRisk = "LOW";

    @Column(name = "verification_note", columnDefinition = "TEXT")
    private String verificationNote;

    @Column(name = "evidence_links", columnDefinition = "TEXT")
    private String evidenceLinks;

    @Column(name = "quiz_score")
    private Double quizScore;

    @Column(name = "quiz_correct_count")
    private Integer quizCorrectCount;

    @Column(name = "quiz_total_questions")
    private Integer quizTotalQuestions;

    @Column(name = "quiz_completed_at")
    private Instant quizCompletedAt;

    @Column(name = "quiz_assigned_question_ids", columnDefinition = "TEXT")
    private String quizAssignedQuestionIds;

    @Column(name = "quiz_started_at")
    private Instant quizStartedAt;

    @Column(name = "quiz_duration_seconds")
    private Integer quizDurationSeconds;

    @Column(name = "quiz_timed_out")
    private Boolean quizTimedOut;

    @Column(name = "quiz_submission_reason", length = 40)
    private String quizSubmissionReason;

    @Column(nullable = false)
    private Instant submittedAt = Instant.now();

    public CandidateApplication() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public JobPosting getJob() {
        return job;
    }

    public void setJob(JobPosting job) {
        this.job = job;
    }

    public String getCandidateName() {
        return candidateName;
    }

    public void setCandidateName(String candidateName) {
        this.candidateName = candidateName;
    }

    public String getCandidateEmail() {
        return candidateEmail;
    }

    public void setCandidateEmail(String candidateEmail) {
        this.candidateEmail = candidateEmail;
    }

    public String getResumeFilename() {
        return resumeFilename;
    }

    public void setResumeFilename(String resumeFilename) {
        this.resumeFilename = resumeFilename;
    }

    public String getExtractionMethod() {
        return extractionMethod;
    }

    public void setExtractionMethod(String extractionMethod) {
        this.extractionMethod = extractionMethod;
    }

    public int getPageCount() {
        return pageCount;
    }

    public void setPageCount(int pageCount) {
        this.pageCount = pageCount;
    }

    public String getExtractedSkills() {
        return extractedSkills;
    }

    public void setExtractedSkills(String extractedSkills) {
        this.extractedSkills = extractedSkills;
    }

    public String getMatchedSkills() {
        return matchedSkills;
    }

    public void setMatchedSkills(String matchedSkills) {
        this.matchedSkills = matchedSkills;
    }

    public String getMissingSkills() {
        return missingSkills;
    }

    public void setMissingSkills(String missingSkills) {
        this.missingSkills = missingSkills;
    }

    public String getHighestEducation() {
        return highestEducation;
    }

    public void setHighestEducation(String highestEducation) {
        this.highestEducation = highestEducation;
    }

    public String getCertifications() {
        return certifications;
    }

    public void setCertifications(String certifications) {
        this.certifications = certifications;
    }

    public double getYearsOfExperience() {
        return yearsOfExperience;
    }

    public void setYearsOfExperience(double yearsOfExperience) {
        this.yearsOfExperience = yearsOfExperience;
    }

    public double getTotalScore() {
        return totalScore;
    }

    public void setTotalScore(double totalScore) {
        this.totalScore = totalScore;
    }

    public double getSkillsScore() {
        return skillsScore;
    }

    public void setSkillsScore(double skillsScore) {
        this.skillsScore = skillsScore;
    }

    public double getExperienceScore() {
        return experienceScore;
    }

    public void setExperienceScore(double experienceScore) {
        this.experienceScore = experienceScore;
    }

    public double getEducationScore() {
        return educationScore;
    }

    public void setEducationScore(double educationScore) {
        this.educationScore = educationScore;
    }

    public double getCertificationsScore() {
        return certificationsScore;
    }

    public void setCertificationsScore(double certificationsScore) {
        this.certificationsScore = certificationsScore;
    }

    public String getRecommendation() {
        return recommendation;
    }

    public void setRecommendation(String recommendation) {
        this.recommendation = recommendation;
    }

    public String getRankingExplanation() {
        return rankingExplanation;
    }

    public void setRankingExplanation(String rankingExplanation) {
        this.rankingExplanation = rankingExplanation;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public void setStatus(ApplicationStatus status) {
        this.status = status;
    }

    public String getNotificationStatus() {
        return notificationStatus;
    }

    public void setNotificationStatus(String notificationStatus) {
        this.notificationStatus = notificationStatus;
    }

    public String getNotificationDetail() {
        return notificationDetail;
    }

    public void setNotificationDetail(String notificationDetail) {
        this.notificationDetail = notificationDetail;
    }

    public String getResumeExcerpt() {
        return resumeExcerpt;
    }

    public void setResumeExcerpt(String resumeExcerpt) {
        this.resumeExcerpt = resumeExcerpt;
    }

    public byte[] getResumeContent() {
        return resumeContent;
    }

    public void setResumeContent(byte[] resumeContent) {
        this.resumeContent = resumeContent;
    }

    public String getSubmissionSource() {
        return submissionSource;
    }

    public void setSubmissionSource(String submissionSource) {
        this.submissionSource = submissionSource;
    }

    public String getFullResumeText() {
        return fullResumeText;
    }

    public void setFullResumeText(String fullResumeText) {
        this.fullResumeText = fullResumeText;
    }

    public String getEvidenceBackedSkills() {
        return evidenceBackedSkills;
    }

    public void setEvidenceBackedSkills(String evidenceBackedSkills) {
        this.evidenceBackedSkills = evidenceBackedSkills;
    }

    public String getClaimedOnlySkills() {
        return claimedOnlySkills;
    }

    public void setClaimedOnlySkills(String claimedOnlySkills) {
        this.claimedOnlySkills = claimedOnlySkills;
    }

    public String getKeywordStuffingRisk() {
        return keywordStuffingRisk;
    }

    public void setKeywordStuffingRisk(String keywordStuffingRisk) {
        this.keywordStuffingRisk = keywordStuffingRisk;
    }

    public String getVerificationNote() {
        return verificationNote;
    }

    public void setVerificationNote(String verificationNote) {
        this.verificationNote = verificationNote;
    }

    public String getEvidenceLinks() {
        return evidenceLinks;
    }

    public void setEvidenceLinks(String evidenceLinks) {
        this.evidenceLinks = evidenceLinks;
    }

    public Double getQuizScore() {
        return quizScore;
    }

    public void setQuizScore(Double quizScore) {
        this.quizScore = quizScore;
    }

    public Integer getQuizCorrectCount() {
        return quizCorrectCount;
    }

    public void setQuizCorrectCount(Integer quizCorrectCount) {
        this.quizCorrectCount = quizCorrectCount;
    }

    public Integer getQuizTotalQuestions() {
        return quizTotalQuestions;
    }

    public void setQuizTotalQuestions(Integer quizTotalQuestions) {
        this.quizTotalQuestions = quizTotalQuestions;
    }

    public Instant getQuizCompletedAt() {
        return quizCompletedAt;
    }

    public void setQuizCompletedAt(Instant quizCompletedAt) {
        this.quizCompletedAt = quizCompletedAt;
    }

    public String getQuizAssignedQuestionIds() {
        return quizAssignedQuestionIds;
    }

    public void setQuizAssignedQuestionIds(String quizAssignedQuestionIds) {
        this.quizAssignedQuestionIds = quizAssignedQuestionIds;
    }

    public Instant getQuizStartedAt() {
        return quizStartedAt;
    }

    public void setQuizStartedAt(Instant quizStartedAt) {
        this.quizStartedAt = quizStartedAt;
    }

    public Integer getQuizDurationSeconds() {
        return quizDurationSeconds;
    }

    public void setQuizDurationSeconds(Integer quizDurationSeconds) {
        this.quizDurationSeconds = quizDurationSeconds;
    }

    public Boolean getQuizTimedOut() {
        return quizTimedOut;
    }

    public void setQuizTimedOut(Boolean quizTimedOut) {
        this.quizTimedOut = quizTimedOut;
    }

    public String getQuizSubmissionReason() {
        return quizSubmissionReason;
    }

    public void setQuizSubmissionReason(String quizSubmissionReason) {
        this.quizSubmissionReason = quizSubmissionReason;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(Instant submittedAt) {
        this.submittedAt = submittedAt;
    }
}
