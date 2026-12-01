export interface AuthUser {
  token: string;
  email: string;
  fullName: string;
  role: 'RECRUITER' | 'CANDIDATE';
}

export interface JobPosting {
  id: number;
  title: string;
  department: string;
  location: string;
  description: string;
  requiredSkills: string;
  preferredSkills: string;
  minExperienceYears: number;
  requiredEducation: string;
  requiredEducationTier: number;
  preferredCertifications: string;
}

export interface CandidateApplication {
  id: number;
  jobId: number;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  resumeFilename: string;
  extractionMethod: string;
  pageCount: number;
  extractedSkills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  highestEducation: string;
  certifications: string[];
  yearsOfExperience: number;
  totalScore: number;
  skillsScore: number;
  experienceScore: number;
  educationScore: number;
  certificationsScore: number;
  recommendation: 'SHORTLIST' | 'REVIEW' | 'REJECT';
  rankingExplanation: string;
  status: 'SCREENED' | 'SHORTLISTED' | 'REJECTED';
  notificationStatus: string;
  notificationDetail: string;
  resumeExcerpt: string;
  fullResumeText?: string;
  submissionSource?: 'RECRUITER' | 'CANDIDATE';
  submittedAt: string;
}

export interface ScreeningResultResponse {
  application: CandidateApplication;
}

export interface StatusUpdateResponse {
  application: CandidateApplication;
}

export interface ResumeDocumentOption {
  applicationId: number;
  resumeFilename: string;
  pageCount: number;
  totalScore: number;
  status: 'SCREENED' | 'SHORTLISTED' | 'REJECTED';
  submissionSource?: 'RECRUITER' | 'CANDIDATE';
  submittedAt: string;
}

export interface JobCandidateReviewOption {
  candidateName: string;
  candidateEmail: string;
  documents: ResumeDocumentOption[];
}
