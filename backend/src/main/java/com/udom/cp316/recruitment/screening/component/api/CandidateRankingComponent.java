package com.udom.cp316.recruitment.screening.component.api;

import com.udom.cp316.recruitment.screening.component.model.ExtractedCandidateSignals;
import com.udom.cp316.recruitment.screening.component.model.JobCriteria;
import com.udom.cp316.recruitment.screening.component.model.RankingResult;

/**
 * CBSE Provides Interface for the original Group 5 Candidate Ranking Engine component.
 */
public interface CandidateRankingComponent {

    RankingResult rankCandidate(JobCriteria criteria, ExtractedCandidateSignals signals);
}
