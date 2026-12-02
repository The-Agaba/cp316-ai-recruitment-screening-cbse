package com.udom.cp316.recruitment.controller;

import com.udom.cp316.recruitment.dto.QuizBankDtos.CreateQuizQuestionRequest;
import com.udom.cp316.recruitment.dto.QuizBankDtos.QuizBankListResponse;
import com.udom.cp316.recruitment.dto.QuizBankDtos.QuizBankQuestionResponse;
import com.udom.cp316.recruitment.service.SkillAssessmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/quiz-bank")
@PreAuthorize("hasRole('RECRUITER')")
public class QuizBankController {

    private final SkillAssessmentService skillAssessmentService;

    public QuizBankController(SkillAssessmentService skillAssessmentService) {
        this.skillAssessmentService = skillAssessmentService;
    }

    @GetMapping
    public ResponseEntity<QuizBankListResponse> listQuestions(
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "difficulty", required = false) String difficulty,
            @RequestParam(value = "query", required = false) String query
    ) {
        return ResponseEntity.ok(skillAssessmentService.listBank(category, difficulty, query));
    }

    @PostMapping
    public ResponseEntity<QuizBankQuestionResponse> createQuestion(
            @Valid @RequestBody CreateQuizQuestionRequest request,
            Authentication authentication
    ) {
        String email = authentication == null ? "recruiter@talentscreen.io" : authentication.getName();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(skillAssessmentService.createQuestion(request, email));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuizBankQuestionResponse> updateQuestion(
            @PathVariable Long id,
            @Valid @RequestBody CreateQuizQuestionRequest request
    ) {
        return ResponseEntity.ok(skillAssessmentService.updateQuestion(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id) {
        skillAssessmentService.deleteQuestion(id);
        return ResponseEntity.noContent().build();
    }
}
