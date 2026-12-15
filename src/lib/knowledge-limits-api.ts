/**
 * Infrastructure › Knowledge Config › Batas Pemakaian — batas dokumen, folder, storage, dan
 * pertanyaan per hari bertingkat default → org → app di bagdja-knowledge-service
 * (`/v1/console/infra/limit-configurations`, plan/knowledge-service/execution-plan.md Fase 2.5, D22).
 *
 * Baris org = batas untuk TIAP App di org itu (bukan kuota bersama). Nilai `null` = warisi
 * dari level berikutnya. Hanya org sistem dengan `console.infra.llm-config.view` / `.manage`.
 * Tipe di sini sama persis dengan DTO knowledge-service
 * (src/limit-config/dto/limit-configuration-*.dto.ts).
 */

import { consoleUserRequest, requireServiceBase } from "./console-user-api";
import type { CredentialScope } from "./llm-configurations-api";

export interface LimitConfiguration {
  orgId: string;
  appId: string;
  scope: CredentialScope;
  label: string | null;
  /** null = diwarisi dari level berikutnya. */
  maxDocuments: number | null;
  maxFolders: number | null;
  maxStorageMb: number | null;
  maxAsksPerDay: number | null;
  /** Integrasi API / Koneksi MCP / panggilan tool per hari (Fase 6); 0 = fitur mati. */
  maxApiCollections: number | null;
  maxMcpConnections: number | null;
  maxToolCallsPerDay: number | null;
  /** Kredit "Didukung Bagdja" di widget; null = warisi. */
  showBranding: boolean | null;
  isActive: boolean;
  createdByUserId: string | null;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLimitConfigurationInput {
  orgId: string;
  appId: string;
  label?: string | null;
  maxDocuments?: number | null;
  maxFolders?: number | null;
  maxStorageMb?: number | null;
  maxAsksPerDay?: number | null;
  maxApiCollections?: number | null;
  maxMcpConnections?: number | null;
  maxToolCallsPerDay?: number | null;
  showBranding?: boolean | null;
  isActive?: boolean;
}

/** undefined = tidak diubah, null = warisi (tidak boleh di level Default). */
export interface UpdateLimitConfigurationInput {
  label?: string | null;
  maxDocuments?: number | null;
  maxFolders?: number | null;
  maxStorageMb?: number | null;
  maxAsksPerDay?: number | null;
  maxApiCollections?: number | null;
  maxMcpConnections?: number | null;
  maxToolCallsPerDay?: number | null;
  showBranding?: boolean | null;
  isActive?: boolean;
}

export interface LimitSource {
  /** 'built-in' hanya bila baris Default hilang. */
  scope: CredentialScope | "built-in";
  orgId: string;
  appId: string;
}

export interface EffectiveLimits {
  orgId: string;
  appId: string;
  maxDocuments: number;
  maxFolders: number;
  maxStorageMb: number;
  maxAsksPerDay: number;
  maxApiCollections: number;
  maxMcpConnections: number;
  maxToolCallsPerDay: number;
  showBranding: boolean;
  sources: {
    maxDocuments: LimitSource;
    maxFolders: LimitSource;
    maxStorageMb: LimitSource;
    maxAsksPerDay: LimitSource;
    maxApiCollections: LimitSource;
    maxMcpConnections: LimitSource;
    maxToolCallsPerDay: LimitSource;
    showBranding: LimitSource;
  };
  usage: {
    documentCount: number;
    folderCount: number;
    storageBytes: number;
    asksToday: number;
  };
}

const BASE = "/v1/console/infra/limit-configurations";

function knowledgeBase(): string {
  return requireServiceBase(
    process.env.NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL,
    "NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL",
  );
}

function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return consoleUserRequest<T>(knowledgeBase(), `${BASE}${path}`, options);
}

function levelPath(orgId: string, appId: string): string {
  return `/${encodeURIComponent(orgId)}/${encodeURIComponent(appId)}`;
}

export function getLimitConfigurations(params?: {
  orgId?: string;
  appId?: string;
}): Promise<LimitConfiguration[]> {
  const qs = new URLSearchParams();
  if (params?.orgId) qs.append("orgId", params.orgId);
  if (params?.appId) qs.append("appId", params.appId);
  const query = qs.toString();
  return request<LimitConfiguration[]>(query ? `?${query}` : "", {
    method: "GET",
  });
}

export function createLimitConfiguration(
  payload: CreateLimitConfigurationInput,
): Promise<LimitConfiguration> {
  return request<LimitConfiguration>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateLimitConfiguration(
  orgId: string,
  appId: string,
  payload: UpdateLimitConfigurationInput,
): Promise<LimitConfiguration> {
  return request<LimitConfiguration>(levelPath(orgId, appId), {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteLimitConfiguration(
  orgId: string,
  appId: string,
): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(levelPath(orgId, appId), {
    method: "DELETE",
  });
}

export function getEffectiveLimits(
  orgId: string,
  appId: string,
): Promise<EffectiveLimits> {
  const qs = new URLSearchParams({ orgId, appId }).toString();
  return request<EffectiveLimits>(`/effective?${qs}`, { method: "GET" });
}
