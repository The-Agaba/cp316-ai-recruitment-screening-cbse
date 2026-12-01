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

export interface ComponentTraceEntry {
  stepOrder: number;
  componentName: string;
  componentType: 'REUSED' | 'CUSTOM';
  interfaceInvoked: string;
  compositionType: string;
  inputSummary: string;
  outputSummary: string;
  durationMs: number;
  status: 'SUCCESS' | 'SKIPPED' | 'DEGRADED_FAILURE' | 'FAILED' | string;
  detail: string;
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
  submittedAt: string;
}

export interface ScreeningResultResponse {
  application: CandidateApplication;
  componentTrace: ComponentTraceEntry[];
}

export interface StatusUpdateResponse {
  application: CandidateApplication;
  componentTrace: ComponentTraceEntry[];
}

export interface SampleResumeDescriptor {
  filename: string;
  candidateName: string;
  candidateEmail: string;
  description: string;
}

export interface CapturedEmail {
  sequence: number;
  from: string;
  to: string;
  subject: string;
  body: string;
  sentAt: string;
}

export interface ComponentSpec {
  name: string;
  category: string;
  role: string;
  version: string;
  license: string;
  platform: string;
  repositoryUrl: string;
  registryUrl: string;
  purpose: string;
  providesInterfaces: string[];
  requiresInterfaces: string[];
}

export interface ComponentRegistryResponse {
  project: string;
  course: string;
  institution: string;
  group: string;
  components: ComponentSpec[];
}

export interface FaultStates {
  simulateOcrFailure: boolean;
  simulateEmailFailure: boolean;
}
