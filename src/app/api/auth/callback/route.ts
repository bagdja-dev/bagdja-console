/**
 * OAuth Callback Handler - Server-side Code Exchange
 * POST /api/auth/callback
 * 
 * Handles OAuth callback from bagdja-login
 * Exchanges authorization code for access token
 * Returns secure httpOnly cookie + redirect path
 */

import { NextRequest, NextResponse } from 'next/server';
import { decryptState } from '@/lib/oauth';

const AUTH_API = process.env.NEXT_PUBLIC_AUTH_API || 'https://auth.bagdja.com';
const SESSION_ENCRYPTION_KEY = process.env.SESSION_ENCRYPTION_KEY || '';
const NEXT_PUBLIC_CLIENT_ID =
  process.env.NEXT_PUBLIC_CLIENT_ID ||
  process.env.NEXT_PUBLIC_CLIENT_APP_ID ||
  'user-console';

interface TokenExchangeRequest {
  code?: string;
  state?: string;
  code_verifier?: string;
}

/**
 * Validate callback request
 */
function validateRequest(body: TokenExchangeRequest): { valid: boolean; error?: string } {
  if (!body.code) {
    return { valid: false, error: 'code is required' };
  }

  if (!body.state) {
    return { valid: false, error: 'state is required' };
  }

  if (!body.code_verifier) {
    return { valid: false, error: 'code_verifier is required' };
  }

  return { valid: true };
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const redirectUri =
      process.env.NEXT_PUBLIC_REDIRECT_URI ||
      `${request.nextUrl.origin}/auth/callback`;

    if (!SESSION_ENCRYPTION_KEY) {
      console.error('SESSION_ENCRYPTION_KEY not configured');
      return NextResponse.json(
        { error: 'Server misconfiguration' },
        { status: 500 }
      );
    }

    const body: TokenExchangeRequest = await request.json();

    // Validate request
    const validation = validateRequest(body);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || 'Invalid request' },
        { status: 400 }
      );
    }

    // Decrypt and validate state parameter
    const statePayload = await decryptState(body.state!, SESSION_ENCRYPTION_KEY);

    if (!statePayload) {
      return NextResponse.json(
        { error: 'Invalid or expired state parameter' },
        { status: 400 }
      );
    }

    // Extract path from state
    const redirectPath = statePayload.path || '/dashboard';

    // Tukar code → access token langsung ke bagdja-auth (sama dengan app lain).
    // Public client + PKCE S256: tidak ada client_secret.
    const tokenResponse = await fetch(`${AUTH_API}/oauth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code: body.code,
        code_verifier: body.code_verifier,
        redirect_uri: redirectUri,
        client_id: NEXT_PUBLIC_CLIENT_ID,
      }),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.json().catch(() => ({}));
      console.error('Token exchange failed:', error);
      // Format error NestJS bagdja-auth: { message, error, statusCode }.
      const message = Array.isArray(error.message)
        ? error.message.join(', ')
        : error.message || error.error;
      return NextResponse.json(
        { error: message || 'Token exchange failed' },
        { status: tokenResponse.status }
      );
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    if (!accessToken) {
      return NextResponse.json(
        { error: 'No access token in response' },
        { status: 500 }
      );
    }

    // Create response with secure httpOnly cookie
    const response = NextResponse.json(
      {
        success: true,
        redirectPath,
        access_token: accessToken,
      },
      { status: 200 }
    );

    // Set httpOnly, Secure cookie with token
    // The cookie name should match what middleware expects
    response.cookies.set({
      name: 'bagdja_auth_token',
      value: accessToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: tokenData.expires_in || 3600, // 1 hour default
      path: '/',
    });

    // Also set a non-httpOnly cookie for client-side JavaScript if needed
    // This can be used by fetch interceptors, but token is primarily in httpOnly
    response.cookies.set({
      name: 'bagdja_access_token_flag',
      value: 'set', // Just a flag to indicate token is set
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: tokenData.expires_in || 3600,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
