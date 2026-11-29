/**
 * Auth Service API Client
 * Handles all API calls to the external Auth Service
 */

import {
  getAccessToken,
  requireAccessToken,
  removeAccessToken,
  clearActiveOrganization,
} from './auth';
import type {
  User,
  ApiError,
  OrganizationMember,
  Organization,
  CreateOrganizationRequest,
  UpdateOrganizationRequest,
  ClientApp,
  UpdateClientAppRequest,
  CreateClientAppRequest,
  AppUser,
  AppUserListParams,
  AppUserListResponse,
  Notification,
} from '@/types';

const AUTH_API_BASE = process.env.NEXT_PUBLIC_AUTH_API || 'https://auth.bagdja.com';

/**
 * Request ke auth service dengan token login user saja.
 * Tanpa `x-api-token`: Console tidak memegang secret client app
 * (core-service-flag-removal-plan.md P5.1).
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  requireUserAuth = true,
): Promise<T> {
  // Get user access token (if authenticated)
  const userToken = requireUserAuth ? requireAccessToken() : getAccessToken();
  
  const url = `${AUTH_API_BASE}${endpoint}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Add user token if available (for authenticated endpoints)
  if (userToken) {
    headers['Authorization'] = `Bearer ${userToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error: ApiError = {
      message: 'An error occurred',
      statusCode: response.status,
    };

    try {
      const data = await response.json();
      error.message = data.message || data.error || error.message;
    } catch {
      error.message = response.statusText || error.message;
    }

    // Clear user token on 401
    if (response.status === 401) {
      removeAccessToken();
      // Also clear cookie
      if (typeof window !== 'undefined') {
        document.cookie = 'bagdja_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      }
    }

    throw error;
  }

  return response.json();
}

/**
 * Get current user profile
 */
export async function getProfile(): Promise<User> {
  const response = await apiRequest<{ user: User; clientApp?: { id: string; appId: string; appName: string } }>('/auth/me');
  // Extract user from response (auth service returns { user, clientApp })
  return response.user;
}

/**
 * Get user's organizations
 */
export async function getOrganizations(): Promise<Organization[]> {
  return apiRequest<Organization[]>('/auth/organizations');
}

/**
 * Create a new organization
 */
export async function createOrganization(data: CreateOrganizationRequest): Promise<Organization> {
  return apiRequest<Organization>('/auth/organizations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * Update an organization
 */
export async function updateOrganization(
  orgId: string,
  data: UpdateOrganizationRequest
): Promise<Organization> {
  return apiRequest<Organization>(`/auth/organizations/${encodeURIComponent(orgId)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * Soft-delete an organization. The Auth service deactivates it and retains
 * memberships and related records.
 */
export async function deleteOrganization(orgId: string): Promise<Organization> {
  return apiRequest<Organization>(
    `/auth/organizations/${encodeURIComponent(orgId)}`,
    { method: 'DELETE' },
  );
}

/**
 * Get active organization ID from sessionStorage
 */
function getActiveOrganizationId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return sessionStorage.getItem('activeOrganizationId');
}

/**
 * Get user's client apps (owned apps)
 */
export async function getUserById(userId: string): Promise<User> {
  const token = requireAccessToken();

  const response = await fetch(`${AUTH_API_BASE}/auth/users/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Failed to fetch user' }));
    throw {
      message: error.message || 'Failed to fetch user',
      statusCode: response.status,
    } as ApiError;
  }

  return response.json();
}

/**
 * Anggota aktif organisasi (slug atau UUID). Hanya anggota organisasi itu
 * yang boleh memanggil; owner di urutan pertama.
 */
export async function getOrganizationMembers(orgKey: string): Promise<OrganizationMember[]> {
  const token = requireAccessToken();

  const response = await fetch(
    `${AUTH_API_BASE}/auth/organizations/${encodeURIComponent(orgKey)}/members`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Failed to load organization members' }));
    throw {
      message: error.message || 'Failed to load organization members',
      statusCode: response.status,
    } as ApiError;
  }

  return response.json();
}

/**
 * Find user by username or email
 */
export async function findUserByUsernameOrEmail(identifier: string): Promise<User> {
  const token = requireAccessToken();

  const response = await fetch(`${AUTH_API_BASE}/auth/users/search/${encodeURIComponent(identifier)}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Failed to find user' }));
    throw {
      message: error.message || 'Failed to find user',
      statusCode: response.status,
    } as ApiError;
  }

  return response.json();
}

export async function getClientApps(): Promise<ClientApp[]> {
  const orgId = getActiveOrganizationId();
  if (!orgId) {
    throw new Error('No active organization selected');
  }
  return apiRequest<ClientApp[]>(`/auth/client-apps?orgId=${encodeURIComponent(orgId)}`);
}

/**
 * Create a new client app
 */
export async function createClientApp(data: CreateClientAppRequest): Promise<ClientApp> {
  const orgId = getActiveOrganizationId();
  if (!orgId) {
    throw new Error('No active organization selected');
  }
  // Ensure user access token is sent explicitly for endpoints requiring user authentication
  const userToken = requireAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${userToken}`,
  };

  return apiRequest<ClientApp>(`/auth/client-apps?orgId=${encodeURIComponent(orgId)}`, {
    method: 'POST',
    body: JSON.stringify(data),
    headers,
  });
}

/**
 * Regenerate app secret for a client app
 */
export async function regenerateAppSecret(clientAppId: string): Promise<{ app_secret: string }> {
  return apiRequest<{ app_secret: string }>(`/auth/client-apps/${clientAppId}/regenerate-secret`, {
    method: 'POST',
  });
}

/**
 * User yang pernah login ke App (lewat OAuth), terbaru di atas.
 * Hanya anggota aktif org pemilik App.
 */
export async function getAppUsers(
  appId: string,
  params: AppUserListParams = {},
): Promise<AppUserListResponse> {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.status) query.set('status', params.status);
  const qs = query.toString();
  const res = await apiRequest<AppUserListResponse | AppUser[]>(
    `/auth/client-apps/${appId}/users${qs ? `?${qs}` : ''}`,
  );
  // auth lama mengembalikan array kosong; jaga-jaga selama urutan deploy.
  if (Array.isArray(res)) {
    return { data: res, total: res.length, page: 1, limit: res.length };
  }
  return res;
}

/** Riwayat login satu user ke App; 404 bila user belum pernah login. */
export async function getAppUser(appId: string, userId: string): Promise<AppUser> {
  return apiRequest<AppUser>(`/auth/client-apps/${appId}/users/${userId}`);
}

/**
 * Get public app details by app ID (for subscribed apps)
 */
export async function getPublicAppDetails(appId: string): Promise<ClientApp> {
  return apiRequest<ClientApp>(`/auth/client-apps/public/${appId}`);
}

/**
 * Logout user
 */
export function logout(): void {
  // Clear client-side state
  removeAccessToken();
  clearActiveOrganization();
  
  // Call server-side logout to clear httpOnly cookies
  fetch('/api/auth/logout', { method: 'POST' }).catch(err => {
    console.error('Server-side logout failed:', err);
  });
}

// Event hub (event-service): lihat lib/events-console-api.ts (endpoint /console/*).

/**
 * Get all organizations (Admin lookup)
 */
export async function getAllOrganizations(): Promise<Organization[]> {
  return apiRequest<Organization[]>('/auth/organizations/all');
}

/**
 * Supported wallet/payment currencies from auth configs (SUPPORTED_CURRENCIES).
 */
export async function getSupportedCurrencies(): Promise<string[]> {
  return apiRequest<string[]>('/auth/config/supported-currencies');
}

/**
 * Get all apps for a specific organization by slug
 */
export async function getAppsByOrgSlug(orgSlug: string): Promise<ClientApp[]> {
  return apiRequest<ClientApp[]>(`/auth/organizations/${orgSlug}/apps`);
}

/**
 * Get current user notifications
 */
export async function getNotifications(params?: { limit?: number; offset?: number }): Promise<Notification[]> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit));
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset));
  const qs = searchParams.toString();
  return apiRequest<Notification[]>(`/auth/notifications${qs ? `?${qs}` : ''}`);
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(id: string): Promise<Notification> {
  return apiRequest<Notification>(`/auth/notifications/${id}/read`, {
    method: 'PATCH',
  });
}

/**
 * Delete notification
 */
export async function deleteNotification(id: string): Promise<{ success: boolean }> {
  return apiRequest<{ success: boolean }>(`/auth/notifications/${id}`, {
    method: 'DELETE',
  });
}

/**
 * Update OAuth redirect URIs for a client app
 */
export async function updateOAuthRedirectUris(clientAppId: string, oauthRedirectUris: string[]): Promise<ClientApp> {
  return apiRequest<ClientApp>(`/auth/client-apps/${clientAppId}/oauth-redirect-uris`, {
    method: 'PATCH',
    body: JSON.stringify({ oauthRedirectUris }),
  });
}

export async function updateClientApp(
  clientAppId: string,
  payload: UpdateClientAppRequest,
): Promise<ClientApp> {
  return apiRequest<ClientApp>(`/auth/client-apps/${clientAppId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
