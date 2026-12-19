/**
 * Applications › Owned › [App] › AI Tools — bagdja-aitools-service
 * (`/v1/console/apps/:appId/aitools`, plan/aitools-service/overview.md §5.4).
 *
 * Dijaga user (bukan token client): header `x-organization-id` = org pemilik App, permission
 * `aitools.settings.view` / `.manage` dibaca dari org itu (owner selalu lolos). Model, provider dan batas diatur
 * platform (Infrastructure › AI Tools Config) dan di sini hanya dibaca; pemilik App mengatur host upload.
 * Tipe sama persis dengan DTO gateway (gateway/src/app-settings/dto/app-aitools-settings.dto.ts,
 * gateway/src/speech/dto/models.dto.ts).
 */

import {
  consoleUserRequest,
  requireServiceBase,
  type AppScope,
} from "./console-user-api";

export interface AitoolsModel {
  id: string;
  object: "model";
  owned_by: string;
  capability: "tts";
  is_default: boolean;
  voices: string[];
  default_voice: string | null;
  supports_instructions: boolean;
  /** false = provider/engine belum siap melayani model ini. */
  available: boolean;
  /** null = model provider eksternal (ikuti syarat provider); false = model internal non-komersial. */
  commercial_use: boolean | null;
}

export interface AitoolsUsageToday {
  capability: "tts";
  unit: string;
  /** Hari bisnis WIB, YYYY-MM-DD. */
  day: string;
  used: number;
  maxPerDay: number | null;
  maxPerRequest: number | null;
}

export interface AppUploadHosts {
  /** Kosong = upload_url mati. */
  hosts: string[];
  updatedAt: string | null;
}

export interface AppAitoolsSettings {
  orgId: string;
  appId: string;
  capability: "tts";
  /** false = belum ada konfigurasi yang menjangkau App ini (API-nya menjawab 503). */
  configured: boolean;
  models: AitoolsModel[];
  usage: AitoolsUsageToday | null;
  uploadHosts: AppUploadHosts;
}

function request<T>(
  scope: AppScope,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const base = requireServiceBase(
    process.env.NEXT_PUBLIC_AITOOLS_SERVICE_URL,
    "NEXT_PUBLIC_AITOOLS_SERVICE_URL",
  );
  return consoleUserRequest<T>(
    base,
    `/v1/console/apps/${encodeURIComponent(scope.appId)}/aitools${path}`,
    {
      ...options,
      headers: {
        "x-organization-id": scope.orgId,
        ...(options.headers as Record<string, string>),
      },
    },
  );
}

export function getAppAitoolsSettings(
  scope: AppScope,
): Promise<AppAitoolsSettings> {
  return request<AppAitoolsSettings>(scope, "", { method: "GET" });
}

/** Ganti seluruh daftar; [] = matikan upload_url. Host privat/internal/milik Bagdja ditolak (UPLOAD_HOST_INVALID). */
export function setAppUploadHosts(
  scope: AppScope,
  hosts: string[],
): Promise<AppUploadHosts> {
  return request<AppUploadHosts>(scope, "/upload-hosts", {
    method: "PUT",
    body: JSON.stringify({ hosts }),
  });
}

// ── Karakter suara (VC, AIT-D19) — gateway/src/voice/dto/voice-library.dto.ts ──

export type VcCharacterSource = "default" | "org" | "app";

export interface AppVcModel {
  modelId: string;
  available: boolean;
  /** Model VC default App ini. */
  isDefault: boolean;
}

export interface AppVcCharacter {
  /** Dikirim App sebagai `voice`. */
  name: string;
  label: string | null;
  modelId: string;
  /** default/org = dari platform (hanya baca); app = milik App ini. */
  source: VcCharacterSource;
  isDefault: boolean;
  editable: boolean;
}

export interface AppVcLibrary {
  orgId: string;
  appId: string;
  /** false = platform belum memberi model VC ke App ini. */
  configured: boolean;
  models: AppVcModel[];
  characters: AppVcCharacter[];
  /** Karakter milik App per model. */
  maxCharacters: number;
}

/** Hasil uji konversi (sama dengan SpeechTestResultDto gateway). */
export interface AppVcTestResult {
  ok: boolean;
  model: string | null;
  voice: string | null;
  latencyMs: number;
  contentType: string | null;
  audioBase64: string | null;
  error: string | null;
}

export function getAppVcLibrary(scope: AppScope): Promise<AppVcLibrary> {
  return request<AppVcLibrary>(scope, "/vc", { method: "GET" });
}

/** Karakter baru dari contoh suara (WAV); ditagih ke App ini (vc_seconds, channel console). */
export function addAppVcCharacter(
  scope: AppScope,
  input: {
    modelId: string;
    name: string;
    label?: string;
    makeDefault: boolean;
  },
  recording: Blob,
): Promise<AppVcLibrary> {
  const body = new FormData();
  body.append("modelId", input.modelId);
  body.append("name", input.name);
  if (input.label) body.append("label", input.label);
  body.append("makeDefault", String(input.makeDefault));
  body.append("file", recording, "reference.wav");
  return request<AppVcLibrary>(scope, "/vc/characters", {
    method: "POST",
    body,
  });
}

function characterPath(name: string, modelId: string, suffix = ""): string {
  return `/vc/characters/${encodeURIComponent(name)}${suffix}?modelId=${encodeURIComponent(modelId)}`;
}

/**
 * Ubah karakter milik App (PATCH …/vc/characters/:name): nama, nama tampilan (kosong = hapus), default, dan
 * contoh suara baru (opsional; bila ada, ditagih seperti tambah karakter). Model tidak bisa diganti.
 */
export function updateAppVcCharacter(
  scope: AppScope,
  character: Pick<AppVcCharacter, "name" | "modelId">,
  input: { newName?: string; label?: string; makeDefault?: boolean },
  recording: Blob | null,
): Promise<AppVcLibrary> {
  const body = new FormData();
  if (input.newName && input.newName !== character.name)
    body.append("newName", input.newName);
  if (input.label !== undefined) body.append("label", input.label);
  if (input.makeDefault) body.append("makeDefault", "true");
  if (recording) body.append("file", recording, "reference.wav");
  return request<AppVcLibrary>(
    scope,
    characterPath(character.name, character.modelId),
    { method: "PATCH", body },
  );
}

export function setAppVcDefaultCharacter(
  scope: AppScope,
  character: Pick<AppVcCharacter, "name" | "modelId">,
): Promise<AppVcLibrary> {
  return request<AppVcLibrary>(
    scope,
    characterPath(character.name, character.modelId, "/default"),
    { method: "PUT" },
  );
}

export function removeAppVcCharacter(
  scope: AppScope,
  character: Pick<AppVcCharacter, "name" | "modelId">,
): Promise<AppVcLibrary> {
  return request<AppVcLibrary>(
    scope,
    characterPath(character.name, character.modelId),
    { method: "DELETE" },
  );
}

/** Uji konversi dengan karakter mana pun di pustaka App; tidak menyimpan apa pun. */
export function testAppVcCharacter(
  scope: AppScope,
  character: Pick<AppVcCharacter, "name" | "modelId">,
  recording: Blob,
): Promise<AppVcTestResult> {
  const body = new FormData();
  body.append("voice", character.name);
  body.append("modelId", character.modelId);
  body.append("file", recording, "take.wav");
  return request<AppVcTestResult>(scope, "/vc/test", { method: "POST", body });
}

// ── Speech to Text (gateway/src/transcription/dto/transcription.dto.ts) ────────────────────────────────────────

/** Model STT App (sama dengan GET /v1/models capability stt; tanpa suara). */
export interface AppSttModel extends Omit<AitoolsModel, "capability"> {
  capability: "stt";
}

export interface AppSttUsage extends Omit<AitoolsUsageToday, "capability"> {
  capability: "stt";
}

export interface AppSttOverview {
  /** false = platform belum memberi model STT (API menjawab 503). */
  configured: boolean;
  models: AppSttModel[];
  usage: AppSttUsage | null;
}

export interface TranscriptSegment {
  startMs: number;
  endMs: number;
  text: string;
}

export interface AppSttTestResult {
  ok: boolean;
  model: string | null;
  latencyMs: number;
  language: string | null;
  durationMs: number | null;
  /** Detik yang ditagih (stt_seconds, channel console). */
  units: number | null;
  text: string | null;
  segments: TranscriptSegment[];
  error: string | null;
}

export function getAppSttOverview(scope: AppScope): Promise<AppSttOverview> {
  return request<AppSttOverview>(scope, "/stt");
}

/** Uji transkripsi; tidak menyimpan audio maupun teks. Kosongkan model/language = default model / deteksi bahasa. */
export function testAppStt(
  scope: AppScope,
  input: { model?: string; language?: string },
  recording: Blob,
): Promise<AppSttTestResult> {
  const body = new FormData();
  if (input.model) body.append("model", input.model);
  if (input.language) body.append("language", input.language);
  body.append("file", recording, "take.wav");
  return request<AppSttTestResult>(scope, "/stt/test", {
    method: "POST",
    body,
  });
}

// ── LLM (gateway/src/chat/dto/chat-completion.dto.ts) ────────────────────────────────────────────────────────────

/** Model LLM App (sama dengan GET /v1/models capability llm). */
export interface AppLlmModel extends Omit<AitoolsModel, "capability"> {
  capability: "llm";
  /** Cara model menerima response_format: json_schema dijamin provider; json_object / none = validasi sendiri. */
  json_mode?: "json_schema" | "json_object" | "none";
}

export interface AppLlmUsage extends Omit<AitoolsUsageToday, "capability"> {
  capability: "llm";
}

export interface AppLlmOverview {
  /** false = platform belum memberi model LLM (API menjawab 503). */
  configured: boolean;
  models: AppLlmModel[];
  /** Token input + output hari ini. */
  usage: AppLlmUsage | null;
}

export interface AppLlmTestResult {
  ok: boolean;
  model: string | null;
  latencyMs: number;
  content: string | null;
  finishReason: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  error: string | null;
}

export function getAppLlmOverview(scope: AppScope): Promise<AppLlmOverview> {
  return request<AppLlmOverview>(scope, "/llm");
}

/** Uji prompt; prompt dan jawaban tidak disimpan. Kosongkan model = model default App. */
export function testAppLlm(
  scope: AppScope,
  input: { model?: string; system?: string; prompt: string; json?: boolean },
): Promise<AppLlmTestResult> {
  return request<AppLlmTestResult>(scope, "/llm/test", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
