package com.udom.cp316.recruitment.assessment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "quiz_questions")
public class QuizQuestionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "question_code", unique = true, nullable = false, length = 80)
    private String questionCode;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(name = "skill_label", nullable = false, length = 80)
    private String skillLabel;

    @Column(nullable = false, length = 300)
    private String tags;

    @Column(nullable = false, length = 16)
    private String difficulty = "MEDIUM";

    @Column(nullable = false, length = 1000)
    private String prompt;

    @Column(name = "option_a", nullable = false, length = 400)
    private String optionA;

    @Column(name = "option_b", nullable = false, length = 400)
    private String optionB;

    @Column(name = "option_c", nullable = false, length = 400)
    private String optionC;

    @Column(name = "option_d", nullable = false, length = 400)
    private String optionD;

    @Column(name = "correct_index", nullable = false)
    private int correctIndex;

    @Column(nullable = false, length = 800)
    private String explanation;

    @Column(name = "source_type", nullable = false, length = 20)
    private String sourceType = "SYSTEM";

    @Column(name = "created_by", nullable = false, length = 160)
    private String createdBy = "system@talentscreen.io";

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public QuizQuestionEntity() {
    }

    public List<String> getOptions() {
        return List.of(
                optionA == null ? "" : optionA,
                optionB == null ? "" : optionB,
                optionC == null ? "" : optionC,
                optionD == null ? "" : optionD
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getQuestionCode() {
        return questionCode;
    }

    public void setQuestionCode(String questionCode) {
        this.questionCode = questionCode;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getSkillLabel() {
        return skillLabel;
    }

    public void setSkillLabel(String skillLabel) {
        this.skillLabel = skillLabel;
    }

    public String getTags() {
        return tags;
    }

    public void setTags(String tags) {
        this.tags = tags;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public String getPrompt() {
        return prompt;
    }

    public void setPrompt(String prompt) {
        this.prompt = prompt;
    }

    public String getOptionA() {
        return optionA;
    }

    public void setOptionA(String optionA) {
        this.optionA = optionA;
    }

    public String getOptionB() {
        return optionB;
    }

    public void setOptionB(String optionB) {
        this.optionB = optionB;
    }

    public String getOptionC() {
        return optionC;
    }

    public void setOptionC(String optionC) {
        this.optionC = optionC;
    }

    public String getOptionD() {
        return optionD;
    }

    public void setOptionD(String optionD) {
        this.optionD = optionD;
    }

    public int getCorrectIndex() {
        return correctIndex;
    }

    public void setCorrectIndex(int correctIndex) {
        this.correctIndex = correctIndex;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public String getSourceType() {
        return sourceType;
    }

    public void setSourceType(String sourceType) {
        this.sourceType = sourceType;
    }

    public String getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(String createdBy) {
        this.createdBy = createdBy;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
