package com.udom.cp316.recruitment.repository;

import com.udom.cp316.recruitment.entity.QuizQuestionEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestionEntity, Long> {

    Optional<QuizQuestionEntity> findByQuestionCode(String questionCode);

    List<QuizQuestionEntity> findByActiveTrueOrderByCategoryAscSkillLabelAscIdAsc();

    List<QuizQuestionEntity> findByIdInAndActiveTrue(Collection<Long> ids);

    long countByActiveTrue();
}
