/**
 * Infrastructure › Knowledge Config — konfigurasi LLM & embedding bertingkat
 * default → org → app di bagdja-knowledge-service
 * (`/v1/console/infra/llm-configurations`, plan/knowledge-service/overview.md §4.3, §10.5).
 *
 * Hanya anggota org sistem dengan `console.infra.llm-config.view` / `.manage`
 * (keputusan D12). API key write-only: respons hanya `apiKeySet` + `apiKeyLast4`.
 * Tipe di sini sama persis dengan DTO knowledge-service
 * (src/llm-config/dto/llm-configuration-*.dto.ts).
 */

import { consoleUserRequest, requireServiceBase } from "./console-user-api";

export type LlmProvider = "nvidia" | "openai" | "ollama" | "custom";
export type CredentialScope = "default" | "org" | "app";

/** Wajib untuk embedding: kolom document_chunk.embedding adalah vector(768) (D4). */
export const REQUIRED_EMBED_DIMENSIONS = 768;

export const LLM_PROVIDER_PRESETS: Record<
  LlmProvider,
  { label: string; baseUrl: string; description: string }
> = {
  nvidia: {
    label: "NVIDIA",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    description: "NVIDIA API Catalog (OpenAI-compatible)",
  },
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    description: "OpenAI API",
  },
  ollama: {
    label: "Ollama",
    baseUrl: "http://localhost:11434/v1",
    description: "Ollama self-hosted, tanpa API key",
  },
  custom: {
    label: "Custom",
    baseUrl: "",
    description: "Endpoint OpenAI-compatible lain",
  },
};

export interface ChatSectionInput {
  provider: LlmProvider;
  baseUrl: string;
  /** Kosong/tidak dikirim = pertahankan key tersimpan. */
  apiKey?: string;
  clearApiKey?: boolean;
  model: string;
  maxTokens?: number;
  extraBody?: Record<string, unknown>;
  /** The model supports function calling; needed for live tools (Integrasi API). */
  supportsTools?: boolean;
}

export interface EmbedSectionInput {
  provider: LlmProvider;
  baseUrl: string;
  apiKey?: string;
  clearApiKey?: boolean;
  model: string;
  dimensions: number;
  inputType?: boolean;
  batchSize?: number;
  truncate?: boolean;
}

export interface CreateLlmConfigurationInput {
  orgId: string;
  appId: string;
  label?: string;
  chat?: ChatSectionInput;
  embed?: EmbedSectionInput;
  isActive?: boolean;
}

export interface UpdateLlmConfigurationInput {
  label?: string | null;
  /** undefined = tidak diubah, null = hapus bagian (warisi dari level berikutnya). */
  chat?: ChatSectionInput | null;
  embed?: EmbedSectionInput | null;
  isActive?: boolean;
}

export interface ChatSection {
  provider: LlmProvider;
  baseUrl: string;
  model: string;
  maxTokens: number | null;
  extraBody: Record<string, unknown> | null;
  supportsTools: boolean;
  apiKeySet: boolean;
  apiKeyLast4: string | null;
}

export interface EmbedSection {
  provider: LlmProvider;
  baseUrl: string;
  model: string;
  dimensions: number;
  inputType: boolean;
  batchSize: number;
  truncate: boolean;
  apiKeySet: boolean;
  apiKeyLast4: string | null;
}

export interface LlmConfiguration {
  orgId: string;
  appId: string;
  scope: CredentialScope;
  label: string | null;
  chat: ChatSection | null;
  embed: EmbedSection | null;
  isActive: boolean;
  createdByUserId: string | null;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EffectiveSource {
  scope: CredentialScope;
  sourceOrgId: string;
  sourceAppId: string;
}

export interface EffectiveLlmConfiguration {
  orgId: string;
  appId: string;
  chat: (ChatSection & EffectiveSource) | null;
  embed: (EmbedSection & EffectiveSource) | null;
}

export interface LlmTestChatResult {
  ok: boolean;
  model: string;
  latencyMs: number;
  sample: string | null;
  error: string | null;
}

export interface LlmTestEmbedResult {
  ok: boolean;
  model: string;
  latencyMs: number;
  dimensions: number | null;
  error: string | null;
}

export interface LlmTestResult {
  chat: LlmTestChatResult | null;
  embed: LlmTestEmbedResult | null;
}

export interface TestLlmConfigurationInput {
  orgId: string;
  appId: string;
  chat?: ChatSectionInput;
  embed?: EmbedSectionInput;
}

export interface ReindexImpactItem {
  orgId: string;
  appId: string;
  effectiveEmbedModel: string | null;
  documentCount: number;
}

export interface ReindexImpact {
  items: ReindexImpactItem[];
  totalDocuments: number;
}

export interface ReindexResult {
  matchedDocuments: number;
  queuedJobs: number;
}

const BASE = "/v1/console/infra/llm-configurations";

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

function scopeQuery(orgId: string, appId: string): string {
  return `?${new URLSearchParams({ orgId, appId }).toString()}`;
}

export function getLlmConfigurations(params?: {
  orgId?: string;
  appId?: string;
}): Promise<LlmConfiguration[]> {
  const qs = new URLSearchParams();
  if (params?.orgId) qs.append("orgId", params.orgId);
  if (params?.appId) qs.append("appId", params.appId);
  const query = qs.toString();
  return request<LlmConfiguration[]>(query ? `?${query}` : "", {
    method: "GET",
  });
}

export function createLlmConfiguration(
  payload: CreateLlmConfigurationInput,
): Promise<LlmConfiguration> {
  return request<LlmConfiguration>("", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateLlmConfiguration(
  orgId: string,
  appId: string,
  payload: UpdateLlmConfigurationInput,
): Promise<LlmConfiguration> {
  return request<LlmConfiguration>(levelPath(orgId, appId), {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteLlmConfiguration(
  orgId: string,
  appId: string,
): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(levelPath(orgId, appId), {
    method: "DELETE",
  });
}

export function testLlmConfiguration(
  payload: TestLlmConfigurationInput,
): Promise<LlmTestResult> {
  return request<LlmTestResult>("/test", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getEffectiveLlmConfiguration(
  orgId: string,
  appId: string,
): Promise<EffectiveLlmConfiguration> {
  return request<EffectiveLlmConfiguration>(
    `/effective${scopeQuery(orgId, appId)}`,
    { method: "GET" },
  );
}

export function getReindexImpact(
  orgId: string,
  appId: string,
): Promise<ReindexImpact> {
  return request<ReindexImpact>(`/reindex-impact${scopeQuery(orgId, appId)}`, {
    method: "GET",
  });
}

export function reindexOutdatedDocuments(
  orgId: string,
  appId: string,
): Promise<ReindexResult> {
  return request<ReindexResult>("/reindex", {
    method: "POST",
    body: JSON.stringify({ orgId, appId }),
  });
}
