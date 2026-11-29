import axios from 'axios';

// Dynamically determine the backend API URL.
// In development, fallback to '' which uses Vite's /api proxy to localhost:8000.
// In production, VITE_API_URL is set to the deployed Render backend URL.
// Current Render backend: https://data-backend-2.onrender.com
export const BACKEND_URL = (import.meta.env.VITE_API_URL || 'https://data-backend-2.onrender.com').replace(/\/+$/, '');

const api = axios.create({
  baseURL: `${BACKEND_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for clear error formatting
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.response?.data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

export const DatasetAPI = {
  upload: (formData) => api.post('/datasets/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  loadSample: (sampleType) => api.post(`/datasets/sample/${sampleType}`),
  list: () => api.get('/datasets'),
  get: (id) => api.get(`/datasets/${id}`),
  preview: (id, params) => api.get(`/datasets/${id}/preview`, { params }),
  delete: (id) => api.delete(`/datasets/${id}`),
};

export const ProfilingAPI = {
  getProfile: (id) => api.get(`/datasets/${id}/profile`),
  getColumns: (id) => api.get(`/datasets/${id}/columns`),
  updateColumns: (id, data) => api.post(`/datasets/${id}/columns/update`, data),
};

export const CleaningAPI = {
  preview: (id, data) => api.post(`/datasets/${id}/cleaning/preview`, data),
  apply: (id, data) => api.post(`/datasets/${id}/cleaning/apply`, data),
  getHistory: (id) => api.get(`/datasets/${id}/cleaning/history`),
  undo: (id) => api.post(`/datasets/${id}/cleaning/undo`),
  redo: (id) => api.post(`/datasets/${id}/cleaning/redo`),
  getVersions: (id) => api.get(`/datasets/${id}/versions`),
};

export const EDAAPI = {
  getOverview: (id) => api.get(`/datasets/${id}/eda/overview`),
  getStatistics: (id) => api.get(`/datasets/${id}/eda/statistics`),
  univariate: (id, data) => api.post(`/datasets/${id}/eda/univariate`, data),
  bivariate: (id, data) => api.post(`/datasets/${id}/eda/bivariate`, data),
  correlation: (id, params) => api.get(`/datasets/${id}/eda/correlation`, { params }),
  pca: (id) => api.get(`/datasets/${id}/eda/pca`),
};

export const HypothesisAPI = {
  generate: (id) => api.post(`/datasets/${id}/hypotheses/generate`),
  create: (id, data) => api.post(`/datasets/${id}/hypotheses`, data),
  list: (id) => api.get(`/datasets/${id}/hypotheses`),
  test: (hypothesisId, data) => api.post(`/hypotheses/${hypothesisId}/test`, data),
  multipleCorrection: (data) => api.post('/hypotheses/multiple-correction', data),
};

export const FeatureAPI = {
  create: (id, data) => api.post(`/datasets/${id}/features/create`, data),
  select: (id, data) => api.post(`/datasets/${id}/features/select`, data),
};

export const ModelAPI = {
  recommend: (id, data) => api.post(`/datasets/${id}/models/recommend`, data),
  startTraining: (id, data) => api.post(`/datasets/${id}/training/start`, data),
  getTrainingStatus: (jobId) => api.get(`/training/${jobId}/status`),
  listModels: (id) => api.get(`/datasets/${id}/models`),
  getEvaluation: (modelId) => api.get(`/models/${modelId}/evaluation`),
  getFeatureImportance: (modelId) => api.get(`/models/${modelId}/feature-importance`),
  downloadModelUrl: (modelId) => `${BACKEND_URL}/api/v1/models/${modelId}/download`,
};

export const AIAPI = {
  getStatus: () => api.get('/ai/status'),
  chat: (id, data) => api.post(`/datasets/${id}/ai/chat`, data),
  getRecommendations: (id, stage) => api.get(`/datasets/${id}/ai/recommendations`, { params: { stage } }),
};

export const ReportAPI = {
  generate: (id, data) => api.post(`/datasets/${id}/reports/generate`, data),
  downloadReportUrl: (reportId) => `${BACKEND_URL}/api/v1/reports/${reportId}/download`,
  exportDatasetUrl: (id, format) => `${BACKEND_URL}/api/v1/datasets/${id}/export?format=${format}`,
};

export default api;
