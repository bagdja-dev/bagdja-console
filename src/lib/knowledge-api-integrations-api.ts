/**
 * Knowledge › Integrasi API — bagdja-knowledge-service
 * `/v1/console/apps/:appId/knowledge/api-collections/*` (plan/knowledge-service/execution-plan.md §6.A).
 *
 * Dijaga USER: Bearer + header `x-organization-id` = org pemilik App.
 * Permission: knowledge.api.view (lihat) / knowledge.api.manage (ubah, credential, tes panggil).
 * Tipe di sini sama persis dengan DTO knowledge-service (src/api-integrations/dto).
 * Credential hanya bisa dikirim, tidak pernah dibaca kembali: respons hanya `credentialSet`.
 */

import {
  consoleUserRequest,
  requireServiceBase,
  type AppScope,
} from "./console-user-api";

export type ApiAuthType =
  | "none"
  | "bearer"
  | "api_key"
  | "oauth2_client_credentials"
  | "login";
export type ApiAuthLocation = "header" | "query";
export type IntegrationStatus = "active" | "disabled" | "error";
export type EndpointParameterType = "string" | "number" | "boolean";
export type EndpointParameterSource = "llm" | "context";

export interface OAuth2AuthConfig {
  tokenUrl: string;
  scope?: string;
  audience?: string;
}

export interface LoginAuthConfig {
  loginUrl: string;
  /** JSON body, e.g. {"username":"{{username}}","password":"{{password}}"}. */
  bodyTemplate: string;
  /** Dot path of the token in the login response, e.g. data.accessToken. */
  tokenPath: string;
  expiresInPath?: string;
  ttlSeconds?: number;
  tokenHeader?: string;
  tokenPrefix?: string;
}

/** Secrets: write-only. Fields left out keep the stored value. */
export interface IntegrationCredential {
  token?: string;
  clientId?: string;
  clientSecret?: string;
  loginFields?: Record<string, string>;
}

/** ApiCollectionResponseDto. */
export interface ApiCollection {
  id: number;
  externalRef: string | null;
  name: string;
  description: string | null;
  baseUrl: string;
  authType: ApiAuthType;
  authName: string | null;
  authIn: ApiAuthLocation;
  oauth2: OAuth2AuthConfig | null;
  login: LoginAuthConfig | null;
  credentialSet: boolean;
  /** login: names of the stored fields (not their values). */
  credentialFields: string[];
  status: IntegrationStatus;
  lastCheckedAt: string | null;
  lastError: string | null;
  endpointCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Auth fields shared by Integrasi API and Koneksi MCP requests (D40). */
export interface IntegrationAuthFields {
  description?: string | null;
  authType?: ApiAuthType;
  authName?: string | null;
  authIn?: ApiAuthLocation;
  oauth2?: OAuth2AuthConfig;
  login?: LoginAuthConfig;
  credential?: IntegrationCredential;
  clearCredential?: boolean;
}

/** CreateApiCollectionDto. */
export interface CreateApiCollectionInput extends IntegrationAuthFields {
  name: string;
  baseUrl: string;
  externalRef?: string;
}

/** UpdateApiCollectionDto. */
export interface UpdateApiCollectionInput extends IntegrationAuthFields {
  name?: string;
  baseUrl?: string;
  status?: "active" | "disabled";
}

export interface EndpointParameter {
  name: string;
  description: string;
  type: EndpointParameterType;
  required: boolean;
  example: string | null;
  source: EndpointParameterSource;
  contextKey: "external_ref" | null;
}

export interface EndpointParameterInput {
  name: string;
  description: string;
  type?: EndpointParameterType;
  required?: boolean;
  example?: string;
  source?: EndpointParameterSource;
  contextKey?: "external_ref";
}

/** ApiEndpointResponseDto. */
export interface ApiEndpoint {
  id: number;
  apiCollectionId: number;
  name: string;
  /** Name the model sees: api_<id>_<name>. */
  toolName: string;
  title: string;
  description: string;
  pathTemplate: string;
  parameters: EndpointParameter[];
  responseFields: string[] | null;
  publicSafe: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/** CreateApiEndpointDto (PATCH takes any subset). */
export interface ApiEndpointInput {
  name: string;
  title: string;
  description: string;
  pathTemplate: string;
  parameters?: EndpointParameterInput[];
  responseFields?: string[] | null;
  publicSafe?: boolean;
  enabled?: boolean;
}

/** TestApiEndpointResponseDto: the whole response, for the owner only. */
export interface ApiEndpointTestResult {
  ok: boolean;
  status: number | null;
  url: string;
  durationMs: number;
  response: unknown;
  filtered: unknown;
  fieldPaths: string[];
  error: string | null;
}

function knowledgeBase(): string {
  return requireServiceBase(
    process.env.NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL,
    "NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL",
  );
}

function request<T>(
  scope: AppScope,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return consoleUserRequest<T>(
    knowledgeBase(),
    `/v1/console/apps/${encodeURIComponent(scope.appId)}/knowledge/api-collections${path}`,
    {
      ...options,
      headers: {
        "x-organization-id": scope.orgId,
        ...(options.headers as Record<string, string>),
      },
    },
  );
}

// ─── Collections ─────────────────────────────────────────────────────────

export async function listApiCollections(
  scope: AppScope,
): Promise<ApiCollection[]> {
  const result = await request<{ items: ApiCollection[] }>(scope, "", {
    method: "GET",
  });
  return result.items;
}

export function createApiCollection(
  scope: AppScope,
  input: CreateApiCollectionInput,
): Promise<ApiCollection> {
  return request<ApiCollection>(scope, "", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateApiCollection(
  scope: AppScope,
  id: number,
  input: UpdateApiCollectionInput,
): Promise<ApiCollection> {
  return request<ApiCollection>(scope, `/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/** 409 while widgets still use the collection; the message names how many. */
export function deleteApiCollection(
  scope: AppScope,
  id: number,
): Promise<{ deleted: boolean }> {
  return request(scope, `/${id}`, { method: "DELETE" });
}

// ─── Endpoints ───────────────────────────────────────────────────────────

export async function listApiEndpoints(
  scope: AppScope,
  collectionId: number,
): Promise<ApiEndpoint[]> {
  const result = await request<{ items: ApiEndpoint[] }>(
    scope,
    `/${collectionId}/endpoints`,
    { method: "GET" },
  );
  return result.items;
}

export function createApiEndpoint(
  scope: AppScope,
  collectionId: number,
  input: ApiEndpointInput,
): Promise<ApiEndpoint> {
  return request<ApiEndpoint>(scope, `/${collectionId}/endpoints`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateApiEndpoint(
  scope: AppScope,
  collectionId: number,
  endpointId: number,
  input: Partial<ApiEndpointInput>,
): Promise<ApiEndpoint> {
  return request<ApiEndpoint>(
    scope,
    `/${collectionId}/endpoints/${endpointId}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
}

export function deleteApiEndpoint(
  scope: AppScope,
  collectionId: number,
  endpointId: number,
): Promise<{ deleted: boolean }> {
  return request(scope, `/${collectionId}/endpoints/${endpointId}`, {
    method: "DELETE",
  });
}

export function testApiEndpoint(
  scope: AppScope,
  collectionId: number,
  endpointId: number,
  input: { arguments?: Record<string, unknown>; externalRef?: string },
): Promise<ApiEndpointTestResult> {
  return request<ApiEndpointTestResult>(
    scope,
    `/${collectionId}/endpoints/${endpointId}/test`,
    { method: "POST", body: JSON.stringify(input) },
  );
}
