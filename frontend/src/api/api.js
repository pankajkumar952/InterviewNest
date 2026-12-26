// frontend/src/api/api.js
import axios from 'axios';

const configuredBackendUrl = import.meta.env.VITE_BACKEND_URL?.trim();
const defaultBackendUrl = import.meta.env.DEV ? 'http://localhost:7000' : '';
const backendUrl = configuredBackendUrl || defaultBackendUrl;

if (!backendUrl) {
  throw new Error('VITE_BACKEND_URL must be configured for production builds');
}

export const BACKEND_URL = backendUrl.replace(/\/+$/, '');
export const AUTH_CHANGED_EVENT = 'hiremind:auth-changed';
const pendingIdempotencyKeys = new Map();

const API = axios.create({
  baseURL: `${BACKEND_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export const setLocalUser = (user) => {
  localStorage.removeItem('token');
  localStorage.setItem('user', JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
};

export const clearLocalUser = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
};

export const logout = async () => {
  await API.post('/auth/logout');
  clearLocalUser();
};

const createIdempotencyKey = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const postIdempotently = async (action, url, data) => {
  const fingerprint = `${action}:${JSON.stringify(data)}`;
  let key = pendingIdempotencyKeys.get(fingerprint);
  if (!key) {
    key = createIdempotencyKey();
    pendingIdempotencyKeys.set(fingerprint, key);
  }
  const response = await API.post(url, data, { headers: { 'Idempotency-Key': key } });
  pendingIdempotencyKeys.delete(fingerprint);
  return response;
};

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const signup = (data) => API.post('/auth/signup', data);
export const login = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');
export const getSession = () => API.get('/auth/session');
export const loginUser = (data) => API.post('/auth/login', data);   // compatibility
export const registerUser = (data) => API.post('/auth/signup', data);  // compatibility

// ─── Meetings ─────────────────────────────────────────────────────────────────
export const createMeeting = (data) => API.post('/meetings/create', data);
export const joinMeeting = (roomId) => API.post(`/meetings/${roomId}/join`);
export const getMyMeetings = () => API.get('/meetings/my-meetings');
export const getIceServers = () => API.get('/meetings/ice-servers');
export const endMeeting = (roomId) => API.post(`/meetings/${roomId}/end`);

// ─── Recruiter-assigned AI interviews ─────────────────────────────────────────
export const createAIInterviewAssignment = (data) =>
  postIdempotently('ai-interview-create', '/ai-interviews', data);
export const bookMentorSession = (data) =>
  postIdempotently('mentorship-booking-email', '/mentorship/book', data);
export const getCandidateAIInterviews = () => API.get('/ai-interviews/candidate');
export const getRecruiterAIInterviews = () => API.get('/ai-interviews/recruiter');
export const startAIInterviewAssignment = (id) => API.post(`/ai-interviews/${id}/start`);
export const updateAIInterviewDecision = (id, data) =>
  API.patch(`/ai-interviews/${id}/decision`, data);

// ─── Reports (via /ai routes — matches aiController + ai.js routes) ──────────
export const saveReport = (data) => API.post('/ai/save-report', data);
export const getMyReports = () => API.get('/ai/my-reports');

export const generateRoadmap = (data) => API.post('/ai/generate-roadmap', data);

// ─── AI ───────────────────────────────────────────────────────────────────────
export const generateQuestions = (role, count = 5, language = 'english') =>
  API.post('/ai/generate-questions', { role, count, language });

export const analyzeAnswer = (question, answer, role = '', language = 'english') =>
  API.post('/ai/analyze-answer', { question, answer, role, language });

export const getAIResponse = (context, userMessage) =>
  API.post('/ai/get-response', { context, userMessage });

export const chatWithAssistant = (messages) =>
  API.post('/ai/assistant-chat', { messages });

export const createLiveAvatarSessionToken = (avatarId) =>
  API.post('/avatar/session-token', { avatarId });

export default API;