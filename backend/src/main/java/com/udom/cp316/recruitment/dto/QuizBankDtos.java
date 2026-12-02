package com.udom.cp316.recruitment.dto;

import com.udom.cp316.recruitment.entity.QuizQuestionEntity;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class QuizBankDtos {

    private QuizBankDtos() {
    }

    public record QuizBankQuestionResponse(
            Long id,
            String questionCode,
            String category,
            String skillLabel,
            String tags,
            String difficulty,
            String prompt,
            List<String> options,
            int correctIndex,
            String explanation,
            String sourceType,
            String createdBy,
            String createdAt
    ) {
        public static QuizBankQuestionResponse from(QuizQuestionEntity entity) {
            return new QuizBankQuestionResponse(
                    entity.getId(),
                    entity.getQuestionCode(),
                    entity.getCategory(),
                    entity.getSkillLabel(),
                    entity.getTags(),
                    entity.getDifficulty(),
                    entity.getPrompt(),
                    entity.getOptions(),
                    entity.getCorrectIndex(),
                    entity.getExplanation(),
                    entity.getSourceType(),
                    entity.getCreatedBy(),
                    entity.getCreatedAt().toString()
            );
        }
    }

    public record QuizBankListResponse(
            int totalCount,
            List<String> categories,
            List<QuizBankQuestionResponse> questions
    ) {
    }

    public record CreateQuizQuestionRequest(
            @NotBlank(message = "Category is required")
            String category,

            @NotBlank(message = "Skill label is required")
            String skillLabel,

            String tags,

            String difficulty,

            @NotBlank(message = "Question prompt is required")
            String prompt,

            @NotNull(message = "Exactly 4 answer options are required")
            @Size(min = 4, max = 4, message = "Exactly 4 answer options (A-D) are required")
            List<@NotBlank(message = "Answer option cannot be blank") String> options,

            @Min(value = 0, message = "Correct index must be between 0 and 3")
            @Max(value = 3, message = "Correct index must be between 0 and 3")
            int correctIndex,

            @NotBlank(message = "Explanation is required")
            String explanation
    ) {
    }

    public record JobQuizConfigRequest(
            List<Long> questionIds,

            @Min(value = 3, message = "Question count must be between 3 and 10")
            @Max(value = 10, message = "Question count must be between 3 and 10")
            int questionCount,

            @Min(value = 120, message = "Time limit must be between 120 and 1800 seconds")
            @Max(value = 1800, message = "Time limit must be between 120 and 1800 seconds")
            int timeLimitSeconds
    ) {
    }

    public record JobQuizConfigResponse(
            Long jobId,
            String jobTitle,
            List<Long> questionIds,
            int questionCount,
            int timeLimitSeconds,
            List<QuizBankQuestionResponse> pinnedQuestions
    ) {
    }
}
