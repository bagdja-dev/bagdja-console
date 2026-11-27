/**
 * Authentication token helpers
 * Handles token storage and retrieval
 * Stores in both sessionStorage (for client-side) and cookie (for middleware)
 */

const ACCESS_TOKEN_KEY = 'bagdja_access_token';
const COOKIE_NAME = 'bagdja_auth_token';
const ACTIVE_ORG_ID_KEY = 'activeOrganizationId';
const ACTIVE_ORG_SLUG_KEY = 'activeOrganizationSlug';

export type ActiveOrganizationRef = {
  orgId: string;
};

/**
 * Store access token in memory (sessionStorage) and cookie
 */
export function setAccessToken(token: string): void {
  if (typeof window !== 'undefined') {
    // Store in sessionStorage for client-side access
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    
    // Also set cookie for middleware to check
    // Cookie expires when browser closes (session cookie)
    const cookieParts = [`${COOKIE_NAME}=${encodeURIComponent(token)}`, 'path=/', 'SameSite=Lax'];
    if (window.location.protocol === 'https:') {
      cookieParts.push('Secure');
    }
    document.cookie = cookieParts.join('; ');
  }
}

/**
 * Get access token from storage
 */
export function getAccessToken(): string | null {
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  }
  return null;
}

export function requireAccessToken(): string {
  const token = getAccessToken();
  if (!token) throw new Error('User not authenticated');
  return token;
}

/**
 * Remove access token from storage and cookie
 */
export function removeAccessToken(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    // Remove cookie by setting it to expire
    document.cookie = `${COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}

/**
 * Persist active org for APIs. `orgId` is the slug identity (immutable).
 */
export function setActiveOrganization(org: ActiveOrganizationRef): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(ACTIVE_ORG_ID_KEY, org.orgId);
  sessionStorage.setItem(ACTIVE_ORG_SLUG_KEY, org.orgId);
}

export function getActiveOrganizationId(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACTIVE_ORG_ID_KEY);
}

/** Organization slug for payment-service (wallets, payouts, billing rows use org slug). */
export function getActiveOrganizationSlug(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    sessionStorage.getItem(ACTIVE_ORG_SLUG_KEY) ||
    sessionStorage.getItem(ACTIVE_ORG_ID_KEY)
  );
}

export function clearActiveOrganization(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(ACTIVE_ORG_ID_KEY);
  sessionStorage.removeItem(ACTIVE_ORG_SLUG_KEY);
}
