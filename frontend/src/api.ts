import axios from 'axios';
import type {
  AuthUser,
  CandidateApplication,
  CapturedEmail,
  ComponentRegistryResponse,
  FaultStates,
  JobPosting,
  SampleResumeDescriptor,
  ScreeningResultResponse,
  StatusUpdateResponse,
} from './types';

const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('cp316_auth');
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
  create: async (payload: {
    title: string;
    department: string;
    location: string;
    description: string;
    requiredSkills: string;
    preferredSkills: string;
    minExperienceYears: number;
    requiredEducation: string;
    preferredCertifications: string;
  }): Promise<JobPosting> => {
    const { data } = await api.post<JobPosting>('/jobs', payload);
    return data;
  },
  update: async (
    id: number,
    payload: {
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
  ): Promise<JobPosting> => {
    const { data } = await api.put<JobPosting>(`/jobs/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/jobs/${id}`);
  },
};

export const applicationsApi = {
  screenUpload: async (formData: FormData): Promise<ScreeningResultResponse> => {
    const { data } = await api.post<ScreeningResultResponse>('/applications/screen', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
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

export const demoApi = {
  listSamples: async (): Promise<SampleResumeDescriptor[]> => {
    const { data } = await api.get<SampleResumeDescriptor[]>('/demo/samples');
    return data;
  },
  screenSample: async (
    sampleFilename: string,
    jobId: number,
    sendEmail: boolean
  ): Promise<ScreeningResultResponse> => {
    const { data } = await api.post<ScreeningResultResponse>('/demo/samples/screen', null, {
      params: { sampleFilename, jobId, sendEmail },
    });
    return data;
  },
  getFaults: async (): Promise<FaultStates> => {
    const { data } = await api.get<FaultStates>('/demo/faults');
    return data;
  },
  setFaults: async (faults: Partial<FaultStates>): Promise<FaultStates> => {
    const { data } = await api.post<FaultStates>('/demo/faults', faults);
    return data;
  },
  listEmails: async (): Promise<CapturedEmail[]> => {
    const { data } = await api.get<CapturedEmail[]>('/demo/emails');
    return data;
  },
  clearEmails: async (): Promise<void> => {
    await api.delete('/demo/emails');
  },
};

export const componentsApi = {
  getRegistry: async (): Promise<ComponentRegistryResponse> => {
    const { data } = await api.get<ComponentRegistryResponse>('/components/registry');
    return data;
  },
};
