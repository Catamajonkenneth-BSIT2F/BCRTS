import { User, DocumentType, DocumentRequest, NotificationItem } from '../types';

const API_BASE = '/api/v1';

export const getToken = () => localStorage.getItem('bcrts_token');
export const setToken = (t: string) => localStorage.setItem('bcrts_token', t);
export const removeToken = () => localStorage.removeItem('bcrts_token');

export async function apiCall(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(errorData.message || `API error: ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Mappers
export function mapUser(u: any): User {
  if (!u) return u;
  return {
    id: u.userId ?? u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    contactNumber: u.contactNumber || '',
    birthDate: u.birthDate || null,
    address: u.address || null,
    verified: u.verified ?? false,
    verifiedBy: u.verifiedBy || null,
    verifiedAt: u.verifiedAt ? String(u.verifiedAt).slice(0, 16).replace('T', ' ') : null,
    strikes: u.strikes ?? 0,
    createdAt: u.createdAt ? String(u.createdAt).slice(0, 16).replace('T', ' ') : undefined,
  };
}

export function mapDocType(dt: any): DocumentType {
  if (!dt) return dt;
  return {
    id: dt.documentTypeId ?? dt.id,
    documentName: dt.documentName,
    description: dt.description || '',
    processingTime: dt.processingTime || '3 days',
    isAvailable: dt.isAvailable ?? true,
  };
}

export function mapRequest(r: any): DocumentRequest {
  if (!r) return r;
  const history = (r.statusHistories || r.h || []).map((h: any) => {
    if (Array.isArray(h)) return h;
    return [
      h.newStatus || h[0],
      h.updatedAt ? String(h.updatedAt).slice(0, 16).replace('T', ' ') : (h[1] || ''),
      h.updatedByUserId ?? h[2] ?? 1,
      h.remarks || h[3] || '',
    ];
  });
  return {
    id: r.requestId ?? r.id,
    rid: r.userId ?? r.rid,
    tid: r.documentTypeId ?? r.tid,
    purpose: r.purpose || '',
    status: r.status || 'Pending',
    requestDate: r.requestDate ? String(r.requestDate).slice(0, 16).replace('T', ' ') : '',
    h: history.length > 0 ? history : [['Pending', r.requestDate ? String(r.requestDate).slice(0, 16).replace('T', ' ') : '', r.userId ?? r.rid ?? 1, 'Request submitted']],
  };
}

export function mapNotification(n: any): NotificationItem {
  if (!n) return n;
  return {
    id: n.notificationId ?? n.id,
    rq: n.requestId ?? n.rq ?? null,
    uid: n.userId ?? n.uid,
    ch: n.channel ?? n.ch ?? 'System',
    m: n.message ?? n.m ?? '',
    read: n.isRead ?? n.read ?? false,
    t: n.sentAt ? String(n.sentAt).slice(0, 16).replace('T', ' ') : (n.t || ''),
  };
}

// API Methods
export async function loginApi(credentials: { email: string; password: string }) {
  const res = await apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  if (res && res.accessToken) {
    setToken(res.accessToken);
  }
  return res;
}

export async function registerApi(data: any) {
  return apiCall('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getProfileApi() {
  const res = await apiCall('/auth/me');
  return mapUser(res);
}

export async function getUsersApi() {
  const res = await apiCall('/users');
  return (res || []).map(mapUser);
}

export async function createUserApi(data: any) {
  const res = await apiCall('/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return mapUser(res);
}

export async function updateUserApi(id: number, data: any) {
  const res = await apiCall(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return mapUser(res);
}

export async function deleteUserApi(id: number) {
  return apiCall(`/users/${id}`, {
    method: 'DELETE',
  });
}

export async function getDocumentTypesApi() {
  const res = await apiCall('/document-types');
  return (res || []).map(mapDocType);
}

export async function createDocumentTypeApi(data: any) {
  const res = await apiCall('/document-types', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return mapDocType(res);
}

export async function updateDocumentTypeApi(id: number, data: any) {
  const res = await apiCall(`/document-types/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return mapDocType(res);
}

export async function deleteDocumentTypeApi(id: number) {
  return apiCall(`/document-types/${id}`, {
    method: 'DELETE',
  });
}

export async function getDocumentRequestsApi() {
  const res = await apiCall('/document-requests');
  return (res || []).map(mapRequest);
}

export async function createDocumentRequestApi(data: { documentTypeId: number; purpose: string }) {
  const res = await apiCall('/document-requests', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return mapRequest(res);
}

export async function updateDocumentRequestStatusApi(id: number, data: { status: string; remarks?: string }) {
  const res = await apiCall(`/document-requests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return mapRequest(res);
}

export async function deleteDocumentRequestApi(id: number) {
  return apiCall(`/document-requests/${id}`, {
    method: 'DELETE',
  });
}

export async function getNotificationsApi() {
  const res = await apiCall('/notifications');
  return (res || []).map(mapNotification);
}

export async function updateNotificationApi(id: number, data: { isRead: boolean }) {
  const res = await apiCall(`/notifications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return mapNotification(res);
}
