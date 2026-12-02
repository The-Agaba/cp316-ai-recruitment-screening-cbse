package com.udom.cp316.recruitment.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "job_postings")
public class JobPosting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(nullable = false, length = 100)
    private String department;

    @Column(nullable = false, length = 120)
    private String location;

    @Column(nullable = false, length = 1500)
    private String description;

    @Column(nullable = false, length = 600)
    private String requiredSkills;

    @Column(length = 400)
    private String preferredSkills;

    @Column(nullable = false)
    private double minExperienceYears;

    @Column(nullable = false, length = 60)
    private String requiredEducation;

    @Column(nullable = false)
    private int requiredEducationTier;

    @Column(length = 400)
    private String preferredCertifications;

    @Column(name = "quiz_question_ids", columnDefinition = "TEXT")
    private String quizQuestionIds;

    @Column(name = "quiz_question_count")
    private Integer quizQuestionCount = 5;

    @Column(name = "quiz_time_limit_seconds")
    private Integer quizTimeLimitSeconds = 300;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public JobPosting() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getRequiredSkills() {
        return requiredSkills;
    }

    public void setRequiredSkills(String requiredSkills) {
        this.requiredSkills = requiredSkills;
    }

    public String getPreferredSkills() {
        return preferredSkills;
    }

    public void setPreferredSkills(String preferredSkills) {
        this.preferredSkills = preferredSkills;
    }

    public double getMinExperienceYears() {
        return minExperienceYears;
    }

    public void setMinExperienceYears(double minExperienceYears) {
        this.minExperienceYears = minExperienceYears;
    }

    public String getRequiredEducation() {
        return requiredEducation;
    }

    public void setRequiredEducation(String requiredEducation) {
        this.requiredEducation = requiredEducation;
    }

    public int getRequiredEducationTier() {
        return requiredEducationTier;
    }

    public void setRequiredEducationTier(int requiredEducationTier) {
        this.requiredEducationTier = requiredEducationTier;
    }

    public String getPreferredCertifications() {
        return preferredCertifications;
    }

    public void setPreferredCertifications(String preferredCertifications) {
        this.preferredCertifications = preferredCertifications;
    }

    public String getQuizQuestionIds() {
        return quizQuestionIds;
    }

    public void setQuizQuestionIds(String quizQuestionIds) {
        this.quizQuestionIds = quizQuestionIds;
    }

    public int getQuizQuestionCount() {
        return quizQuestionCount == null || quizQuestionCount <= 0 ? 5 : quizQuestionCount;
    }

    public void setQuizQuestionCount(Integer quizQuestionCount) {
        this.quizQuestionCount = quizQuestionCount;
    }

    public int getQuizTimeLimitSeconds() {
        return quizTimeLimitSeconds == null || quizTimeLimitSeconds <= 0 ? 300 : quizTimeLimitSeconds;
    }

    public void setQuizTimeLimitSeconds(Integer quizTimeLimitSeconds) {
        this.quizTimeLimitSeconds = quizTimeLimitSeconds;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
