import {
  consoleUserRequest,
  requireServiceBase,
  type AppScope,
} from "./console-user-api";

export type ChatWidgetIdentityField = "name" | "email" | "phone";
export type ChatWidgetThemeMode = "light" | "dark";
export type ChatWidgetFontSize = "small" | "medium" | "large";
export type ChatWidgetPosition = "bottom-left" | "bottom-right";

export interface ChatWidgetTheme {
  mode: ChatWidgetThemeMode;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  backgroundColor: string;
  borderRadius: number;
  fontSize: ChatWidgetFontSize;
  position: ChatWidgetPosition;
  launcherIconUrl: string | null;
  avatarUrl: string | null;
}

export interface ChatWidget {
  id: string;
  appId: string;
  orgId: string;
  scopeType: string | null;
  scopeId: string | null;
  name: string;
  enabled: boolean;
  allowedOrigins: string[];
  identityFields: ChatWidgetIdentityField[];
  welcomeMessage: string | null;
  suggestions: string[];
  offlineMessage: string | null;
  aiEnabled: boolean;
  handoffPolicy: string | null;
  theme: ChatWidgetTheme;
  publicKey: string | null;
  snippet: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatWidgetInput {
  name: string;
  enabled?: boolean;
  allowedOrigins: string[];
  identityFields: ChatWidgetIdentityField[];
  welcomeMessage?: string | null;
  suggestions?: string[];
  offlineMessage?: string | null;
  aiEnabled?: boolean;
  handoffPolicy?: string | null;
  theme?: ChatWidgetTheme;
}

export const DEFAULT_CHAT_WIDGET_THEME: ChatWidgetTheme = {
  mode: "light",
  primaryColor: "#13B981",
  secondaryColor: "#0D3D2B",
  textColor: "#10251A",
  backgroundColor: "#FFFFFF",
  borderRadius: 18,
  fontSize: "medium",
  position: "bottom-right",
  launcherIconUrl: null,
  avatarUrl: null,
};

function chatBase(): string {
  return requireServiceBase(
    process.env.NEXT_PUBLIC_CHAT_SERVICE_URL,
    "NEXT_PUBLIC_CHAT_SERVICE_URL",
  );
}

function appPath(scope: AppScope, path: string): string {
  return `/console/apps/${encodeURIComponent(scope.appId)}/chat/widgets${path}`;
}

function request<T>(
  scope: AppScope,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return consoleUserRequest<T>(chatBase(), appPath(scope, path), {
    ...options,
    headers: {
      "x-organization-id": scope.orgId,
      ...(options.headers as Record<string, string>),
    },
  });
}

export function listChatWidgets(scope: AppScope): Promise<ChatWidget[]> {
  return request(scope, "");
}

export function getChatWidget(
  scope: AppScope,
  id: string,
): Promise<ChatWidget> {
  return request(scope, `/${encodeURIComponent(id)}`);
}

export function createChatWidget(
  scope: AppScope,
  input: ChatWidgetInput,
): Promise<ChatWidget> {
  return request(scope, "", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateChatWidget(
  scope: AppScope,
  id: string,
  input: Partial<ChatWidgetInput>,
): Promise<ChatWidget> {
  return request(scope, `/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteChatWidget(scope: AppScope, id: string): Promise<void> {
  return request(scope, `/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function rotateChatWidgetKey(
  scope: AppScope,
  id: string,
): Promise<ChatWidget> {
  return request(scope, `/${encodeURIComponent(id)}/rotate-key`, {
    method: "POST",
  });
}

export function revokeChatWidgetKey(
  scope: AppScope,
  id: string,
): Promise<void> {
  return request(scope, `/${encodeURIComponent(id)}/revoke-key`, {
    method: "POST",
  });
}
