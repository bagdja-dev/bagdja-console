/**
 * Tab Knowledge di Applications › Owned › [App] — bagdja-knowledge-service
 * `/v1/console/apps/:appId/knowledge/*` (plan/knowledge-service/overview.md §10).
 *
 * Dijaga USER: Bearer + header `x-organization-id` = org pemilik App.
 * Permission: knowledge.documents.view / .manage, knowledge.widgets.manage, knowledge.usage.view.
 * Integrasi API (koleksi & endpoint) ada di knowledge-api-integrations-api.ts.
 * Tipe di sini sama persis dengan DTO knowledge-service
 * (src/folders/dto, src/documents/dto, src/ask/dto, src/limits/dto, src/widgets/dto).
 */

import { requireAccessToken } from "./auth";
import {
  consoleUserRequest,
  describeForbidden,
  requireServiceBase,
  type AppScope,
} from "./console-user-api";
import type { ApiError } from "@/types";

export type DocumentStatus =
  "uploading" | "pending" | "processing" | "ready" | "failed";

export interface KnowledgeFolder {
  id: number;
  parentId: number | null;
  name: string;
  path: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeFolderNode {
  id: number;
  parentId: number | null;
  name: string;
  path: string;
  documentCount: number;
  children: KnowledgeFolderNode[];
}

export interface DeleteFolderResult {
  success: boolean;
  deletedFolders: number;
  deletedDocuments: number;
}

export interface KnowledgeDocument {
  id: number;
  folderId: number;
  name: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  errorMessage: string | null;
  embedModel: string | null;
  chunkCount: number;
  indexedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentUploadResult {
  document: KnowledgeDocument;
  duplicate: boolean;
}

export interface DocumentPage {
  items: KnowledgeDocument[];
  total: number;
  page: number;
  pageSize: number;
}

export interface UploadUrlResult {
  document: KnowledgeDocument;
  uploadUrl: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresAt: string;
}

export interface AskHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AskInput {
  question: string;
  folderIds: number[];
  includeSubfolders?: boolean;
  documentIds?: number[];
  topK?: number;
  history?: AskHistoryTurn[];
  systemPrompt?: string;
  /** Integrasi API collections the model may call for live data (max 3 calls per question). */
  apiCollectionIds?: number[];
  /** Koneksi MCP connections whose enabled read-only tools the model may call (shares the 3 calls). */
  mcpConnectionIds?: number[];
  /** Tenant for context parameters; never seen by the model. */
  context?: { externalRef?: string };
}

/** AskToolSourceDto: one live-data call made for the answer. */
export interface AskToolSource {
  toolName: string;
  title: string;
  kind: "api" | "mcp";
  groupName: string;
  ok: boolean;
  fetchedAt: string;
  durationMs: number;
  /** Start of the data the model received (max 500 chars), after response_fields. */
  excerpt: string;
  cited: boolean;
}

export type ToolStatus = "running" | "ok" | "error";

export type ToolsSkipped =
  | "model_without_tools"
  | "daily_limit"
  | "selection_failed"
  | null;

export interface AskSource {
  documentId: number;
  documentName: string;
  folderId: number | null;
  chunkIndex: number;
  score: number;
  excerpt: string;
  /** True when the answer cited this source with an [n] marker. */
  cited: boolean;
}

export interface AskMetrics {
  chatModel: string;
  embedModel: string;
  retrievalMs: number;
  generationMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  topScore: number | null;
  toolCallCount: number;
  toolErrorCount: number;
  toolMs: number;
  toolsSkipped: ToolsSkipped;
}

export interface KnowledgeUsage {
  documentCount: number;
  storageBytes: number;
  asksToday: number;
  limits: {
    tier: string;
    maxDocuments: number;
    maxStorageBytes: number;
    maxAsksPerDay: number;
    maxUploadBytes: number;
    maxDirectUploadBytes: number;
  };
}

export interface DailyUsageItem {
  /** YYYY-MM-DD, Asia/Jakarta. */
  date: string;
  total: number;
  api: number;
  widget: number;
  console: number;
  tokens: number;
}

export type WidgetLanguage = "id" | "en";
export type WidgetPosition = "bottom-right" | "bottom-left";
export type WidgetMode = "light" | "dark" | "auto";

export interface WidgetTheme {
  title: string | null;
  primaryColor: string | null;
  position: WidgetPosition;
  avatarUrl: string | null;
  mode: WidgetMode;
}

/** WidgetKeyResponseDto. */
export interface WidgetKey {
  id: number;
  orgId: string;
  appId: string;
  publicKey: string;
  name: string;
  externalRef: string | null;
  metadata: Record<string, unknown> | null;
  folderIds: number[];
  includeSubfolders: boolean;
  /** Integrasi API collections; the widget uses only their public_safe endpoints. */
  apiCollectionIds: number[];
  /** Koneksi MCP; the widget uses only their enabled, read-only, public_safe tools. */
  mcpConnectionIds: number[];
  allowedOrigins: string[];
  rateLimitPerMinute: number;
  dailyQuota: number;
  systemPrompt: string | null;
  language: WidgetLanguage;
  welcomeMessage: string | null;
  suggestedQuestions: string[];
  fallbackMessage: string | null;
  theme: WidgetTheme;
  isActive: boolean;
  /** Whether visitors see the "Sumber:" list under an answer. */
  showSources: boolean;
  asksToday: number;
  snippet: string;
  createdAt: string;
  updatedAt: string;
}

/** CreateWidgetKeyDto (PATCH takes any subset). */
export interface WidgetKeyInput {
  name: string;
  folderIds: number[];
  includeSubfolders?: boolean;
  apiCollectionIds?: number[];
  mcpConnectionIds?: number[];
  allowedOrigins: string[];
  rateLimitPerMinute?: number;
  dailyQuota?: number;
  systemPrompt?: string | null;
  language?: WidgetLanguage;
  welcomeMessage?: string | null;
  suggestedQuestions?: string[] | null;
  fallbackMessage?: string | null;
  theme?: {
    title?: string;
    primaryColor?: string;
    position?: WidgetPosition;
    avatarUrl?: string;
    mode?: WidgetMode;
  } | null;
  externalRef?: string | null;
  metadata?: Record<string, unknown> | null;
  isActive?: boolean;
  showSources?: boolean;
}

/** Same set the service accepts; the real type is checked from the file content. */
export const KNOWLEDGE_ACCEPT = ".pdf,.docx,.txt,.md,.markdown";

function knowledgeBase(): string {
  return requireServiceBase(
    process.env.NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL,
    "NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL",
  );
}

function appPath(scope: AppScope, path: string): string {
  return `/v1/console/apps/${encodeURIComponent(scope.appId)}/knowledge${path}`;
}

function request<T>(
  scope: AppScope,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return consoleUserRequest<T>(knowledgeBase(), appPath(scope, path), {
    ...options,
    headers: {
      "x-organization-id": scope.orgId,
      ...(options.headers as Record<string, string>),
    },
  });
}

// ─── Folders ─────────────────────────────────────────────────────────────

export async function getFolderTree(
  scope: AppScope,
): Promise<KnowledgeFolderNode[]> {
  const result = await request<{ items: KnowledgeFolderNode[] }>(
    scope,
    "/folders/tree",
    { method: "GET" },
  );
  return result.items;
}

export function createFolder(
  scope: AppScope,
  input: { name: string; parentId?: number | null },
): Promise<KnowledgeFolder> {
  return request<KnowledgeFolder>(scope, "/folders", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateFolder(
  scope: AppScope,
  folderId: number,
  input: { name?: string; parentId?: number | null },
): Promise<KnowledgeFolder> {
  return request<KnowledgeFolder>(scope, `/folders/${folderId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteFolder(
  scope: AppScope,
  folderId: number,
  recursive: boolean,
): Promise<DeleteFolderResult> {
  return request<DeleteFolderResult>(
    scope,
    `/folders/${folderId}${recursive ? "?recursive=true" : ""}`,
    {
      method: "DELETE",
    },
  );
}

// ─── Documents ───────────────────────────────────────────────────────────

export function getDocuments(
  scope: AppScope,
  query: {
    folderId?: number;
    status?: DocumentStatus;
    q?: string;
    page?: number;
    pageSize?: number;
  },
): Promise<DocumentPage> {
  const qs = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== "") qs.append(key, String(value));
  });
  const queryString = qs.toString();
  return request<DocumentPage>(
    scope,
    `/documents${queryString ? `?${queryString}` : ""}`,
    { method: "GET" },
  );
}

export function updateDocument(
  scope: AppScope,
  documentId: number,
  input: { name?: string; folderId?: number },
): Promise<KnowledgeDocument> {
  return request<KnowledgeDocument>(scope, `/documents/${documentId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function reindexDocument(
  scope: AppScope,
  documentId: number,
): Promise<{ document: KnowledgeDocument; queued: boolean }> {
  return request(scope, `/documents/${documentId}/reindex`, { method: "POST" });
}

export function deleteDocument(
  scope: AppScope,
  documentId: number,
): Promise<{ success: boolean }> {
  return request(scope, `/documents/${documentId}`, { method: "DELETE" });
}

export function getDocumentDownloadUrl(
  scope: AppScope,
  documentId: number,
): Promise<{ url: string; expiresAt: string }> {
  return request(scope, `/documents/${documentId}/download-url`, {
    method: "GET",
  });
}

export function getKnowledgeUsage(scope: AppScope): Promise<KnowledgeUsage> {
  return request<KnowledgeUsage>(scope, "/usage", { method: "GET" });
}

export async function getDailyUsage(
  scope: AppScope,
  days = 30,
): Promise<DailyUsageItem[]> {
  const result = await request<{ items: DailyUsageItem[] }>(
    scope,
    `/usage/daily?days=${days}`,
    { method: "GET" },
  );
  return result.items;
}

// ─── Widgets ─────────────────────────────────────────────────────────────

export async function listWidgetKeys(scope: AppScope): Promise<WidgetKey[]> {
  const result = await request<{ items: WidgetKey[] }>(scope, "/widget-keys", {
    method: "GET",
  });
  return result.items;
}

export function createWidgetKey(
  scope: AppScope,
  input: WidgetKeyInput,
): Promise<WidgetKey> {
  return request<WidgetKey>(scope, "/widget-keys", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateWidgetKey(
  scope: AppScope,
  id: number,
  input: Partial<WidgetKeyInput>,
): Promise<WidgetKey> {
  return request<WidgetKey>(scope, `/widget-keys/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function rotateWidgetKey(scope: AppScope, id: number): Promise<WidgetKey> {
  return request<WidgetKey>(scope, `/widget-keys/${id}/rotate`, {
    method: "POST",
  });
}

export function deleteWidgetKey(
  scope: AppScope,
  id: number,
): Promise<{ deleted: boolean }> {
  return request(scope, `/widget-keys/${id}`, { method: "DELETE" });
}

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
};

/**
 * Small files go through the service (multipart); larger ones (up to maxDirectUploadBytes) use a presigned PUT
 * straight to the bucket followed by confirm.
 */
export async function uploadDocument(
  scope: AppScope,
  file: File,
  folderId: number,
  limits: Pick<
    KnowledgeUsage["limits"],
    "maxUploadBytes" | "maxDirectUploadBytes"
  >,
): Promise<DocumentUploadResult> {
  if (file.size <= limits.maxUploadBytes) {
    const form = new FormData();
    form.append("file", file);
    form.append("folderId", String(folderId));
    return request<DocumentUploadResult>(scope, "/documents", {
      method: "POST",
      body: form,
    });
  }
  if (file.size > limits.maxDirectUploadBytes) {
    throw new Error(
      `File lebih besar dari ${Math.round(limits.maxDirectUploadBytes / 1048576)} MB`,
    );
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = MIME_BY_EXTENSION[extension];
  if (!mimeType)
    throw new Error("Hanya PDF, DOCX, TXT dan Markdown yang didukung");

  const upload = await request<UploadUrlResult>(
    scope,
    "/documents/upload-url",
    {
      method: "POST",
      body: JSON.stringify({
        folderId,
        name: file.name,
        mimeType,
        sizeBytes: file.size,
      }),
    },
  );
  const put = await fetch(upload.uploadUrl, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  });
  if (!put.ok) throw new Error(`Upload ke storage gagal (${put.status})`);
  return request<DocumentUploadResult>(
    scope,
    `/documents/${upload.document.id}/confirm`,
    { method: "POST" },
  );
}

// ─── Playground ──────────────────────────────────────────────────────────

export type AskStreamHandlers = {
  onSources: (sources: AskSource[]) => void;
  onToken: (token: string) => void;
  onDone: (metrics: AskMetrics) => void;
  onError: (message: string) => void;
  /** Live tool calls: running → ok / error, before the first token. */
  onTool?: (event: { name: string; title: string; status: ToolStatus }) => void;
  onToolSources?: (toolSources: AskToolSource[]) => void;
};

type AskStreamEvent =
  | { type: "sources"; data: AskSource[] }
  | { type: "tool"; name: string; title: string; status: ToolStatus }
  | { type: "tool_sources"; data: AskToolSource[] }
  | { type: "token"; data: string }
  | { type: "done"; metrics: AskMetrics }
  | { type: "error"; message: string };

/** POST …/ask/stream and dispatch SSE events. Errors before the stream starts reject (HTTP status + message). */
export async function askStream(
  scope: AppScope,
  input: AskInput,
  handlers: AskStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const token = requireAccessToken();
  if (!token) throw new Error("User not authenticated");

  const response = await fetch(
    `${knowledgeBase()}${appPath(scope, "/ask/stream")}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${token}`,
        "x-organization-id": scope.orgId,
      },
      body: JSON.stringify(input),
      signal,
    },
  );

  if (!response.ok || !response.body) {
    const error: ApiError = {
      message: response.statusText || "Request failed",
      statusCode: response.status,
    };
    try {
      const body = (await response.json()) as { message?: string | string[] };
      const message = Array.isArray(body.message)
        ? body.message.join("; ")
        : body.message;
      if (message) error.message = message;
    } catch {
      // keep statusText
    }
    if (response.status === 403)
      error.message = describeForbidden(error.message);
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");
    while (boundary >= 0) {
      const raw = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");
      const data = raw
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");
      if (!data) continue;
      const event = JSON.parse(data) as AskStreamEvent;
      if (event.type === "sources") handlers.onSources(event.data);
      else if (event.type === "token") handlers.onToken(event.data);
      else if (event.type === "done") handlers.onDone(event.metrics);
      else if (event.type === "tool") handlers.onTool?.(event);
      else if (event.type === "tool_sources") handlers.onToolSources?.(event.data);
      else if (event.type === "error") handlers.onError(event.message);
      // Unknown event types come from a newer service: ignored, never shown as an error.
    }
  }
}
