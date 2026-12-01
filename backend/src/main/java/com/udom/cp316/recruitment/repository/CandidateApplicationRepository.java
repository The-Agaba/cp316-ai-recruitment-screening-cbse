package com.udom.cp316.recruitment.repository;

import com.udom.cp316.recruitment.entity.ApplicationStatus;
import com.udom.cp316.recruitment.entity.CandidateApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CandidateApplicationRepository extends JpaRepository<CandidateApplication, Long> {

    List<CandidateApplication> findAllByOrderByTotalScoreDescSubmittedAtDesc();

    List<CandidateApplication> findByJobIdOrderByTotalScoreDescSubmittedAtDesc(Long jobId);

    List<CandidateApplication> findByCandidateEmailIgnoreCaseOrderBySubmittedAtDesc(String candidateEmail);

    long countByJobId(Long jobId);

    @Query("""
            SELECT a FROM CandidateApplication a
            WHERE (:jobId IS NULL OR a.job.id = :jobId)
              AND (:status IS NULL OR a.status = :status)
              AND (:query IS NULL OR :query = ''
                   OR LOWER(a.candidateName) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(a.candidateEmail) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(a.extractedSkills) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(a.highestEducation) LIKE LOWER(CONCAT('%', :query, '%')))
            ORDER BY a.totalScore DESC, a.submittedAt DESC
            """)
    List<CandidateApplication> searchRankedApplications(
            @Param("jobId") Long jobId,
            @Param("status") ApplicationStatus status,
            @Param("query") String query
    );
}
