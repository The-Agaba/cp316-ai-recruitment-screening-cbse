export interface AuthUser {
  token: string;
  email: string;
  fullName: string;
  role: 'RECRUITER' | 'CANDIDATE';
  emailVerified?: boolean;
  message?: string | null;
}

export interface VerificationResponse {
  verified: boolean;
  message: string;
  email: string | null;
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
  evidenceBackedSkills?: string[];
  claimedOnlySkills?: string[];
  keywordStuffingRisk?: 'LOW' | 'MEDIUM' | 'HIGH' | string;
  verificationNote?: string;
  evidenceLinks?: string[];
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
  quizScore?: number | null;
  quizCorrectCount?: number | null;
  quizTotalQuestions?: number | null;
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

export interface QuizQuestion {
  id: string;
  skill: string;
  prompt: string;
  options: string[];
}

export interface QuizPaperResponse {
  applicationId: number;
  jobTitle: string;
  completed: boolean;
  quizScore: number | null;
  correctCount: number | null;
  totalQuestions: number | null;
  questions: QuizQuestion[];
}

export interface QuizQuestionFeedback {
  id: string;
  skill: string;
  correct: boolean;
  explanation: string;
}

export interface QuizResultResponse {
  quizScore: number;
  correctCount: number;
  totalQuestions: number;
  feedback: QuizQuestionFeedback[];
  application: CandidateApplication;
}

export interface GithubVerificationResponse {
  available: boolean;
  username: string | null;
  profileUrl: string | null;
  publicRepos: number;
  detectedLanguages: string[];
  verifiedClaimedSkills: string[];
  note: string;
}
