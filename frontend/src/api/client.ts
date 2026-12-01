import axios from 'axios';
import {
  User,
  Complaint,
  ComplaintPreview,
  ComplaintCreateResponse,
  SummaryAnalytics,
  HeatmapPoint,
  TrendPoint,
} from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '';

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
});

// Interceptor to attach Bearer Auth Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civiclens_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authApi = {
  login: async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  register: async (name: string, email: string, password: string, role = 'citizen') => {
    const res = await api.post('/auth/register', { name, email, password, role });
    return res.data;
  },
  getMe: async (): Promise<User> => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  getAuthorities: async (): Promise<User[]> => {
    const res = await api.get('/auth/authorities');
    return res.data;
  },
  listUsers: async (): Promise<User[]> => {
    const res = await api.get('/auth/users');
    return res.data;
  },
  createUser: async (name: string, email: string, password: string, role: string): Promise<User> => {
    const res = await api.post('/auth/users', { name, email, password, role });
    return res.data;
  },
  updateUserRole: async (userId: number, role: string): Promise<User> => {
    const res = await api.patch(`/auth/users/${userId}/role`, { role });
    return res.data;
  },
};

// Complaints API
export const complaintsApi = {
  preview: async (file: File): Promise<ComplaintPreview> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/complaints/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  create: async (
    file: File,
    lat: number,
    lon: number,
    description?: string,
    addressText?: string,
    correctedIssueType?: string
  ): Promise<ComplaintCreateResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('latitude', lat.toString());
    formData.append('longitude', lon.toString());
    if (description) formData.append('description', description);
    if (addressText) formData.append('address_text', addressText);
    if (correctedIssueType) formData.append('corrected_issue_type', correctedIssueType);

    const res = await api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  list: async (params?: {
    status?: string;
    issue_type?: string;
    severity?: string;
    search?: string;
    bbox?: string;
    sort_by?: 'priority' | 'created_at';
    page?: number;
    limit?: number;
  }): Promise<Complaint[]> => {
    const res = await api.get('/complaints', { params });
    return res.data;
  },
  getById: async (id: number): Promise<Complaint> => {
    const res = await api.get(`/complaints/${id}`);
    return res.data;
  },
  updateStatus: async (
    id: number,
    status: string,
    note?: string,
    resolvedFile?: File
  ): Promise<Complaint> => {
    const params: Record<string, string> = { status };
    if (note && note.trim()) {
      params.note = note.trim();
    }

    if (resolvedFile) {
      const formData = new FormData();
      formData.append('resolved_file', resolvedFile);
      const res = await api.patch(`/complaints/${id}/status`, formData, { params });
      return res.data;
    }

    const res = await api.patch(`/complaints/${id}/status`, null, { params });
    return res.data;
  },
  assign: async (id: number, assignedToUserId: number): Promise<Complaint> => {
    const res = await api.patch(`/complaints/${id}/assign`, { assigned_to: assignedToUserId });
    return res.data;
  },
};

// Analytics API
export const analyticsApi = {
  getSummary: async (): Promise<SummaryAnalytics> => {
    const res = await api.get('/analytics/summary');
    return res.data;
  },
  getHeatmap: async (): Promise<HeatmapPoint[]> => {
    const res = await api.get('/analytics/heatmap');
    return res.data;
  },
  getTrends: async (): Promise<{ trends: TrendPoint[] }> => {
    const res = await api.get('/analytics/trends');
    return res.data;
  },
};
