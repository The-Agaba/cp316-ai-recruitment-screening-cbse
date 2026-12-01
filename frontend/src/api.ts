import axios from 'axios';
import type {
  AuthUser,
  CandidateApplication,
  JobCandidateReviewOption,
  JobPosting,
  ScreeningResultResponse,
  StatusUpdateResponse,
} from './types';

const api = axios.create({
  baseURL: '/api',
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
};
