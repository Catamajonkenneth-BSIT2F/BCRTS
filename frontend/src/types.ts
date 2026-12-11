export type Role = 'Resident' | 'Staff' | 'Admin';

export type RequestStatus = 'Pending' | 'Processing' | 'Approved' | 'Released' | 'Expired';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  contactNumber?: string | null;
  birthDate?: string | null;
  address?: string | null;
  verified?: boolean;
  verifiedBy?: number | null;
  verifiedAt?: string | null;
  strikes?: number;
  createdAt?: string;
}

export interface DocumentType {
  id: number;
  documentName: string;
  description: string;
  processingTime: string;
  isAvailable: boolean;
}

export interface StatusHistoryEntry {
  status: RequestStatus;
  timestamp: string;
  updatedByUserId: number;
  remarks: string;
}

export interface DocumentRequest {
  id: number;
  rid: number; // resident id
  tid: number; // document type id
  purpose: string;
  status: RequestStatus;
  requestDate: string;
  h: [RequestStatus, string, number, string][]; // [status, timestamp, userId, remarks]
}

export interface NotificationItem {
  id: number;
  rq: number | null;
  uid: number;
  ch: 'Email' | 'SMS' | 'System';
  m: string;
  read: boolean;
  t: string;
}
