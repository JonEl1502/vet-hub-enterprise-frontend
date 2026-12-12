/**
 * Users API Module
 */

import { get, post, put, del } from '../api/client';
import { ENDPOINTS } from '../api/config';
import { RequestOptions, ApiResponse } from '../api/types';

/**
 * User data type
 */
export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  avatarUrl?: string;
  avatar?: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** Shape returned by the admin directory endpoint (adds membership ids). */
export interface AdminUserRow extends User {
  clinicIds?: string[];
  /** Email-verification gate state (migration 110). */
  emailVerified?: boolean;
  /**
   * Name PARTS, as the server stores them.
   *
   * ⚠️ `name` is COMPOSED (`title firstName secondName surname`) and is not a
   * column — writing it back does nothing. An edit form has to post the parts,
   * which is why they are listed here explicitly rather than left to `any`.
   * `formatUser` already returns all of them, so an editor can prefill from a
   * list row without a second fetch.
   */
  title?: string | null;
  firstName?: string;
  secondName?: string | null;
  surname?: string;
}

export type AdminUserType = 'all' | 'staff' | 'platform' | 'clinic' | 'supplier' | 'freelancer' | 'client';

export interface AdminUserFilters {
  search?: string;
  clinicId?: string | number;
  role?: string;
  /**
   * Role GROUP. Applied server-side — the list is capped at 500 rows and pet
   * owners outnumber staff heavily, so without this the staff are truncated
   * away before any browser-side filter could find them.
   */
  userType?: AdminUserType;
  status?: 'active' | 'inactive' | 'all';
}

/** How many users exist per group — from the DB, so the row cap can't skew it. */
export interface AdminUserCounts {
  all: number;
  staff: number;
  platform: number;
  clinic: number;
  supplier: number;
  freelancer: number;
  client: number;
}

/**
 * Users API
 */
export const usersAPI = {
  /**
   * Get all users
   */
  getAll: async (
    options?: RequestOptions
  ): Promise<ApiResponse<{ users: User[] }>> => {
    return get(ENDPOINTS.USERS.BASE, {
      cache: true,
      ...options,
    });
  },

  /**
   * Admin-only: global user directory with optional filters.
   */
  adminList: async (
    filters?: AdminUserFilters,
    options?: RequestOptions
  ): Promise<ApiResponse<{ users: AdminUserRow[]; counts?: AdminUserCounts; truncated?: boolean; limit?: number }>> => {
    const qs = new URLSearchParams();
    if (filters?.search) qs.set('search', filters.search);
    if (filters?.clinicId) qs.set('clinicId', String(filters.clinicId));
    if (filters?.role) qs.set('role', filters.role);
    if (filters?.userType && filters.userType !== 'all') qs.set('userType', filters.userType);
    if (filters?.status) qs.set('status', filters.status);
    const q = qs.toString();
    return get(`/users/admin/all${q ? `?${q}` : ''}`, { cache: false, ...options });
  },

  /**
   * Get user by ID
   */
  getById: async (
    id: number,
    options?: RequestOptions
  ): Promise<ApiResponse<{ user: User }>> => {
    return get(ENDPOINTS.USERS.BY_ID(id), {
      cache: true,
      ...options,
    });
  },

  /**
   * Create new user
   */
  create: async (
    data: Partial<User>,
    options?: RequestOptions
  ): Promise<ApiResponse<{ user: User }>> => {
    return post(ENDPOINTS.USERS.BASE, data, {
      showError: true,
      ...options,
    });
  },

  /**
   * Update user
   */
  update: async (
    id: number,
    data: Partial<User>,
    options?: RequestOptions
  ): Promise<ApiResponse<{ user: User }>> => {
    return put(ENDPOINTS.USERS.BY_ID(id), data, {
      showError: true,
      ...options,
    });
  },

  /**
   * Admin: set (overwrite) a user's password to a known, permanent value.
   */
  /** Clinic owner: set a team member's password and/or mark their email verified. */
  setStaffCredentials: (id: string, body: { password?: string; emailVerified?: boolean }, options?: RequestOptions): Promise<ApiResponse<any>> =>
    post(`/users/${id}/staff-credentials`, body, { showError: true, ...options }),

  setPassword: async (
    id: number | string,
    password: string,
    options?: RequestOptions
  ): Promise<ApiResponse<{ id: string; email: string }>> => {
    return post(`/users/${id}/set-password`, { password }, {
      showError: true,
      ...options,
    });
  },

  /**
   * Admin bypass for the email-verification gate — vouch for an account that
   * can't complete OTP (onboarded by phone, unreachable mailbox).
   */
  setEmailVerified: (id: string | number, verified = true): Promise<ApiResponse<{ id: string; email: string; emailVerified: boolean }>> =>
    post(`/users/${id}/email-verified`, { verified }, { showError: true }),

  /**
   * Delete user
   */
  delete: async (
    id: number,
    options?: RequestOptions
  ): Promise<ApiResponse<{ message: string }>> => {
    return del(ENDPOINTS.USERS.BY_ID(id), {
      showError: true,
      ...options,
    });
  },
};

