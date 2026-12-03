import axios from 'axios';
import type {
  AuthUser,
  CandidateApplication,
  CreateQuizQuestionPayload,
  GithubVerificationResponse,
  JobCandidateReviewOption,
  JobPosting,
  JobQuizConfig,
  QuizBankListResponse,
  QuizBankQuestion,
  QuizPaperResponse,
  QuizResultResponse,
  ScreeningResultResponse,
  StatusUpdateResponse,
  VerificationResponse,
} from './types';

function resolveApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (!configured) {
    return '/api';
  }
  const clean = configured.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
});

api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('talentscreen_auth') ?? localStorage.getItem('cp316_auth');
  if (raw) {
    try {
      const user: AuthUser = JSON.parse(raw);
      if (user.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {
      // Ignore malformed storage
    }
  }
  return config;
});

export interface JobPayload {
  title: string;
  department: string;
  location: string;
  description: string;
  requiredSkills: string;
  preferredSkills: string;
  minExperienceYears: number;
  requiredEducation: string;
  preferredCertifications: string;
}

export const authApi = {
  login: async (email: string, password: string): Promise<AuthUser> => {
    const { data } = await api.post<AuthUser>('/auth/login', { email, password });
    return data;
  },
  register: async (
    fullName: string,
    email: string,
    password: string,
    role: 'RECRUITER' | 'CANDIDATE'
  ): Promise<AuthUser> => {
    const { data } = await api.post<AuthUser>('/auth/register', { fullName, email, password, role });
    return data;
  },
  verifyEmail: async (token: string): Promise<VerificationResponse> => {
    const { data } = await api.get<VerificationResponse>('/auth/verify-email', {
      params: { token },
    });
    return data;
  },
  resendVerification: async (email?: string): Promise<VerificationResponse> => {
    const { data } = await api.post<VerificationResponse>('/auth/resend-verification', null, {
      params: email ? { email } : undefined,
    });
    return data;
  },
};

export const jobsApi = {
  list: async (): Promise<JobPosting[]> => {
    const { data } = await api.get<JobPosting[]>('/jobs');
    return data;
  },
  create: async (payload: JobPayload): Promise<JobPosting> => {
    const { data } = await api.post<JobPosting>('/jobs', payload);
    return data;
  },
  update: async (id: number, payload: JobPayload): Promise<JobPosting> => {
    const { data } = await api.put<JobPosting>(`/jobs/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/jobs/${id}`);
  },
  getQuizConfig: async (id: number): Promise<JobQuizConfig> => {
    const { data } = await api.get<JobQuizConfig>(`/jobs/${id}/quiz-config`);
    return data;
  },
  updateQuizConfig: async (
    id: number,
    payload: { questionIds: number[]; questionCount: number; timeLimitSeconds: number }
  ): Promise<JobQuizConfig> => {
    const { data } = await api.put<JobQuizConfig>(`/jobs/${id}/quiz-config`, payload);
    return data;
  },
};

export const quizBankApi = {
  list: async (params?: { category?: string; difficulty?: string; query?: string }): Promise<QuizBankListResponse> => {
    const { data } = await api.get<QuizBankListResponse>('/quiz-bank', { params });
    return data;
  },
  create: async (payload: CreateQuizQuestionPayload): Promise<QuizBankQuestion> => {
    const { data } = await api.post<QuizBankQuestion>('/quiz-bank', payload);
    return data;
  },
  update: async (id: number, payload: CreateQuizQuestionPayload): Promise<QuizBankQuestion> => {
    const { data } = await api.put<QuizBankQuestion>(`/quiz-bank/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/quiz-bank/${id}`);
  },
};

export interface CandidateDirectoryEntry {
  fullName: string;
  email: string;
}

export const applicationsApi = {
  screenUpload: async (formData: FormData): Promise<ScreeningResultResponse> => {
    const { data } = await api.post<ScreeningResultResponse>('/applications/screen', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  listCandidates: async (): Promise<CandidateDirectoryEntry[]> => {
    const { data } = await api.get<CandidateDirectoryEntry[]>('/applications/candidates');
    return data;
  },
  reviewOptionsByJob: async (jobId: number): Promise<JobCandidateReviewOption[]> => {
    const { data } = await api.get<JobCandidateReviewOption[]>('/applications/review-options', {
      params: { jobId },
    });
    return data;
  },
  downloadResume: async (id: number, filename: string): Promise<void> => {
    const response = await api.get<Blob>(`/applications/${id}/resume`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `resume-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  fetchResumeBlobUrl: async (id: number): Promise<string> => {
    const response = await api.get<Blob>(`/applications/${id}/resume`, {
      params: { inline: true },
      responseType: 'blob',
    });
    return window.URL.createObjectURL(response.data);
  },
  search: async (params: { jobId?: number; status?: string; query?: string }): Promise<CandidateApplication[]> => {
    const { data } = await api.get<CandidateApplication[]>('/applications', { params });
    return data;
  },
  myApplications: async (): Promise<CandidateApplication[]> => {
    const { data } = await api.get<CandidateApplication[]>('/applications/my');
    return data;
  },
  getById: async (id: number): Promise<CandidateApplication> => {
    const { data } = await api.get<CandidateApplication>(`/applications/${id}`);
    return data;
  },
  updateStatus: async (id: number, status: 'SCREENED' | 'SHORTLISTED' | 'REJECTED'): Promise<StatusUpdateResponse> => {
    const { data } = await api.patch<StatusUpdateResponse>(`/applications/${id}/status`, { status });
    return data;
  },
  getQuiz: async (id: number): Promise<QuizPaperResponse> => {
    const { data } = await api.get<QuizPaperResponse>(`/applications/${id}/quiz`);
    return data;
  },
  submitQuiz: async (
    id: number,
    answers: Record<string, number>,
    submissionReason: 'MANUAL' | 'TIME_LIMIT' | 'SCREEN_SWITCH' | 'PAGE_SWITCH' = 'MANUAL'
  ): Promise<QuizResultResponse> => {
    const { data } = await api.post<QuizResultResponse>(`/applications/${id}/quiz`, {
      answers,
      submissionReason,
    });
    return data;
  },
  verifyGithub: async (id: number): Promise<GithubVerificationResponse> => {
    const { data } = await api.get<GithubVerificationResponse>(`/applications/${id}/verify-github`);
    return data;
  },
};
