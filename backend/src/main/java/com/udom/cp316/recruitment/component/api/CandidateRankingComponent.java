package com.udom.cp316.recruitment.component.api;

import com.udom.cp316.recruitment.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.component.model.JobCriteria;
import com.udom.cp316.recruitment.component.model.RankingResult;

/**
 * CBSE Provides Interface for the original Group 5 Candidate Ranking Engine component.
 */
public interface CandidateRankingComponent {

    RankingResult rankCandidate(JobCriteria criteria, ExtractedCandidateSignals signals);
}
