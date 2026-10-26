/**
 * Authentication and User Role Types
 */

export type UserRole = 'ADMIN' | 'MEMBER';
export type AccountStatus = 'ACTIVE' | 'DISABLED';

export interface UserRecord {
  uid: string;
  fullName: string;
  mobileE164: string;
  email: string | null;
  role: UserRole;
  status: AccountStatus;
  preferredLanguage: 'en' | 'gu';
  mustChangePassword?: boolean;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface AuthMapping {
  mobileE164: string;
  uid: string;
  syntheticEmail: string;
  createdAt: string;
}

export interface SessionUser {
  uid: string;
  fullName: string;
  mobileE164: string;
  email: string | null;
  role: UserRole;
  status: AccountStatus;
  preferredLanguage: 'en' | 'gu';
  mustChangePassword?: boolean;
}

export interface LoginResponse {
  success: boolean;
  user?: SessionUser;
  customToken?: string;
  mustChangePassword?: boolean;
  error?: string;
}
