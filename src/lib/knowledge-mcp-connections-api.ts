/**
 * Knowledge › Koneksi MCP — bagdja-knowledge-service
 * `/v1/console/apps/:appId/knowledge/mcp-connections/*` (plan/knowledge-service/execution-plan.md §6.B).
 *
 * Dijaga USER: Bearer + header `x-organization-id` = org pemilik App.
 * Permission: knowledge.mcp.view (lihat) / knowledge.mcp.manage (ubah, sinkron, credential, tes tool).
 * Tipe di sini sama persis dengan DTO knowledge-service (src/mcp-connections/dto).
 * Credential dan rahasia konteks hanya bisa dikirim / ditampilkan sekali, tidak pernah dibaca kembali.
 */

import {
  consoleUserRequest,
  requireServiceBase,
  type AppScope,
} from "./console-user-api";
import type {
  ApiAuthLocation,
  ApiAuthType,
  IntegrationAuthFields,
  IntegrationStatus,
  LoginAuthConfig,
  OAuth2AuthConfig,
} from "./knowledge-api-integrations-api";

/** McpConnectionResponseDto. */
export interface McpConnection {
  id: number;
  externalRef: string | null;
  name: string;
  description: string | null;
  serverUrl: string;
  authType: ApiAuthType;
  authName: string | null;
  authIn: ApiAuthLocation;
  oauth2: OAuth2AuthConfig | null;
  login: LoginAuthConfig | null;
  credentialSet: boolean;
  credentialFields: string[];
  /** serverInfo from the last sync. */
  serverName: string | null;
  serverVersion: string | null;
  status: IntegrationStatus;
  lastSyncedAt: string | null;
  lastError: string | null;
  toolCount: number;
  enabledToolCount: number;
  createdAt: string;
  updatedAt: string;
}

/** CreateMcpConnectionDto. */
export interface CreateMcpConnectionInput extends IntegrationAuthFields {
  name: string;
  serverUrl: string;
  externalRef?: string;
}

/** UpdateMcpConnectionDto. */
export interface UpdateMcpConnectionInput extends IntegrationAuthFields {
  name?: string;
  serverUrl?: string;
  status?: "active" | "disabled";
}

/** McpToolResponseDto. */
export interface McpTool {
  id: number;
  mcpConnectionId: number;
  remoteName: string;
  name: string;
  /** Name the model sees: mcp_<id>_<name>. */
  toolName: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  readOnly: boolean;
  publicSafe: boolean;
  enabled: boolean;
  missingOnServer: boolean;
  createdAt: string;
  updatedAt: string;
}

/** SyncMcpToolsResponseDto. */
export interface McpSyncResult {
  connection: McpConnection;
  added: number;
  updated: number;
  missing: number;
  skipped: Array<{ remoteName: string; reason: string }>;
  tools: McpTool[];
}

/** TestMcpToolResponseDto: the whole result, for the owner only. */
export interface McpToolTestResult {
  ok: boolean;
  durationMs: number;
  response: unknown;
  data: unknown;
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
    `/v1/console/apps/${encodeURIComponent(scope.appId)}/knowledge/mcp-connections${path}`,
    {
      ...options,
      headers: {
        "x-organization-id": scope.orgId,
        ...(options.headers as Record<string, string>),
      },
    },
  );
}

// ─── Connections ─────────────────────────────────────────────────────────

export async function listMcpConnections(
  scope: AppScope,
): Promise<McpConnection[]> {
  const result = await request<{ items: McpConnection[] }>(scope, "", {
    method: "GET",
  });
  return result.items;
}

/** The context secret is in this response only. */
export function createMcpConnection(
  scope: AppScope,
  input: CreateMcpConnectionInput,
): Promise<{ connection: McpConnection; contextSecret: string }> {
  return request(scope, "", { method: "POST", body: JSON.stringify(input) });
}

export function updateMcpConnection(
  scope: AppScope,
  id: number,
  input: UpdateMcpConnectionInput,
): Promise<McpConnection> {
  return request<McpConnection>(scope, `/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/** 409 while widgets still use the connection. */
export function deleteMcpConnection(
  scope: AppScope,
  id: number,
): Promise<{ deleted: boolean }> {
  return request(scope, `/${id}`, { method: "DELETE" });
}

/** A new context secret; the old one stops working at once. */
export function rotateMcpContextSecret(
  scope: AppScope,
  id: number,
): Promise<{ contextSecret: string }> {
  return request(scope, `/${id}/rotate-context-secret`, { method: "POST" });
}

/** tools/list → tools; 400 with the reason when the server cannot be reached. */
export function syncMcpTools(
  scope: AppScope,
  id: number,
): Promise<McpSyncResult> {
  return request<McpSyncResult>(scope, `/${id}/sync`, { method: "POST" });
}

// ─── Tools ───────────────────────────────────────────────────────────────

export async function listMcpTools(
  scope: AppScope,
  connectionId: number,
): Promise<McpTool[]> {
  const result = await request<{ items: McpTool[] }>(
    scope,
    `/${connectionId}/tools`,
    { method: "GET" },
  );
  return result.items;
}

export function updateMcpTool(
  scope: AppScope,
  connectionId: number,
  toolId: number,
  input: { enabled?: boolean; publicSafe?: boolean; readOnly?: boolean },
): Promise<McpTool> {
  return request<McpTool>(scope, `/${connectionId}/tools/${toolId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function testMcpTool(
  scope: AppScope,
  connectionId: number,
  toolId: number,
  input: { arguments?: Record<string, unknown>; externalRef?: string },
): Promise<McpToolTestResult> {
  return request<McpToolTestResult>(
    scope,
    `/${connectionId}/tools/${toolId}/test`,
    { method: "POST", body: JSON.stringify(input) },
  );
}
