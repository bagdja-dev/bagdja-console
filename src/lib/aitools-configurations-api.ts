/**
 * Infrastructure › AI Tools Config — bagdja-aitools-service per kemampuan (plan/aitools-service/overview.md §5,
 * AIT-D17), pola payment gateway credentials:
 * - Model per level (`/v1/console/infra/aitools-models`): satu baris = satu model di satu level (Default / org /
 *   App) dengan koneksinya sendiri. App memakai gabungan model ketiga levelnya; per model baris paling spesifik
 *   yang aktif menang.
 * - Batas per level (`/v1/console/infra/aitools-configurations`), tiap batas diwarisi sendiri-sendiri.
 *
 * Hanya anggota org sistem dengan `console.infra.aitools-config.view` / `.manage`.
 * API key write-only: respons hanya `apiKeySet` + `apiKeyLast4`.
 * Tipe di sini sama persis dengan DTO gateway
 * (gateway/src/capability-config/dto/capability-configuration-*.dto.ts).
 */

import { consoleUserRequest, requireServiceBase } from "./console-user-api";

/** Kemampuan yang sudah punya endpoint: TTS, VC (voice conversion), STT, LLM (chat completion, AIT-D21). */
export type AitoolsCapability = "tts" | "vc" | "stt" | "llm";
export type CredentialScope = "default" | "org" | "app";
export type SpeechFormat = "mp3" | "opus" | "aac" | "flac" | "wav" | "pcm";

export const SPEECH_FORMATS: SpeechFormat[] = [
  "wav",
  "mp3",
  "opus",
  "aac",
  "flac",
  "pcm",
];

/** Prefix model internal yang dijalankan engine aitools (fase A3). */
export const INTERNAL_MODEL_PREFIX = "onnx";

export const CAPABILITY_INFO: Record<
  AitoolsCapability,
  { title: string; unit: string; description: string }
> = {
  tts: {
    title: "Text to Speech",
    unit: "karakter",
    description: "Model yang mengubah teks jadi suara (POST /v1/audio/speech)",
  },
  vc: {
    title: "Voice Conversion",
    unit: "detik",
    description:
      "Model yang mengganti suara rekaman jadi suara target, emosi & timing tetap (POST /v1/audio/voice-conversion)",
  },
  stt: {
    title: "Speech to Text",
    unit: "detik",
    description:
      "Model yang mengubah rekaman suara jadi teks + timestamp (POST /v1/audio/transcriptions)",
  },
  llm: {
    title: "LLM",
    unit: "token",
    description:
      "Model bahasa tanpa keadaan; satu App boleh memakai beberapa model sekaligus (POST /v1/chat/completions)",
  },
};

/**
 * Cara model LLM menerima response_format (sama dengan JSON_MODES gateway): json_schema = dijamin provider,
 * json_object = skema dikirim sebagai instruksi, none = provider tanpa mode JSON.
 */
export type JsonMode = "json_schema" | "json_object" | "none";

export const JSON_MODE_INFO: Record<
  JsonMode,
  { label: string; description: string }
> = {
  json_schema: {
    label: "JSON Schema",
    description: "Provider menegakkan skema (mis. OpenAI gpt-4o)",
  },
  json_object: {
    label: "JSON object",
    description: "Provider menjamin JSON; skema dikirim sebagai instruksi",
  },
  none: {
    label: "Tanpa mode JSON",
    description: "response_format tidak dikirim; JSON hanya lewat instruksi",
  },
};

/** Panjang embedding target VC (OpenVoice V2). */
export const VC_EMBEDDING_SIZE = 256;
/** Target suara per baris model VC. */
export const VC_MAX_TARGETS = 30;
/** Nama target = yang dikirim App sebagai `voice` (sama dengan VC_TARGET_NAME_PATTERN gateway). */
export const VC_TARGET_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,49}$/;
/** Rekaman terpanjang yang diterima engine (detik, ENGINE_MAX_AUDIO_SEC bawaan). */
export const VC_MAX_RECORDING_SEC = 60;

/** Preset untuk mengisi form model; gateway hanya memakai modelId + baseUrl. */
export interface ProviderPreset {
  label: string;
  baseUrl: string;
  description: string;
  models: string[];
  voices: string[];
  /** llm: JSON mode bawaan untuk provider ini. */
  jsonMode?: JsonMode;
}

export type ProviderPresetKey =
  | "groq"
  | "openai"
  | "nvidia"
  | "openrouter"
  | "gemini"
  | "custom"
  | "internal";

export const TTS_PROVIDER_PRESETS: Partial<
  Record<ProviderPresetKey, ProviderPreset>
> = {
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    description: "OpenAI Audio API",
    models: ["openai/gpt-4o-mini-tts", "openai/tts-1", "openai/tts-1-hd"],
    voices: [
      "alloy",
      "ash",
      "ballad",
      "coral",
      "echo",
      "fable",
      "onyx",
      "nova",
      "sage",
      "shimmer",
      "verse",
      "marin",
      "cedar",
    ],
  },
  custom: {
    label: "Custom",
    baseUrl: "",
    description:
      "Endpoint OpenAI-compatible lain (prefix model = nama provider)",
    models: [],
    voices: [],
  },
  internal: {
    label: "Internal (ONNX)",
    baseUrl: "",
    description: "Model onnx/… yang dijalankan engine aitools",
    models: [],
    voices: [],
  },
};

/**
 * Preset STT. Gateway selalu meminta verbose_json ke provider (durasi untuk tagihan), jadi hanya model yang
 * mendukungnya: Groq Whisper dan OpenAI whisper-1 (gpt-4o-transcribe tidak).
 */
export const STT_PROVIDER_PRESETS: Partial<
  Record<ProviderPresetKey, ProviderPreset>
> = {
  groq: {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    description: "Whisper di Groq: cepat & murah, ada free tier",
    models: ["groq/whisper-large-v3-turbo", "groq/whisper-large-v3"],
    voices: [],
  },
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    description: "OpenAI Audio API (whisper-1)",
    models: ["openai/whisper-1"],
    voices: [],
  },
  custom: {
    label: "Custom",
    baseUrl: "",
    description:
      "Endpoint OpenAI-compatible lain yang mendukung verbose_json (prefix model = nama provider)",
    models: [],
    voices: [],
  },
  internal: {
    label: "Internal (ONNX)",
    baseUrl: "",
    description: "Model onnx/whisper-… yang dijalankan engine aitools",
    models: [],
    voices: [],
  },
};

/**
 * Preset LLM: hanya provider OpenAI-compatible (tanpa model onnx/, AIT-D21). Daftar model = saran; model lain
 * provider itu boleh diketik dengan prefix yang sama.
 */
export const LLM_PROVIDER_PRESETS: Partial<
  Record<ProviderPresetKey, ProviderPreset>
> = {
  nvidia: {
    label: "NVIDIA NIM",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    description: "build.nvidia.com: banyak model open, ada kuota gratis",
    models: [
      // Katalog build.nvidia.com berganti cepat; cek GET https://integrate.api.nvidia.com/v1/models (19 Des 2026).
      "moonshotai/kimi-k3.1-pro",
      "z-ai/glm-5.3-flash",
      "qwen/qwen4-35b-a3b",
      "minimaxai/minimax-m3.1-flash",
      "nvidia/nemotron-3-ultra-550b-a55b",
    ],
    voices: [],
    jsonMode: "json_object",
  },
  groq: {
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    description: "Sangat cepat, ada free tier",
    models: [
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "openai/gpt-oss-120b",
    ],
    voices: [],
    jsonMode: "json_object",
  },
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    description: "OpenAI Chat Completions",
    models: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini"],
    voices: [],
    jsonMode: "json_schema",
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    description: "Satu key untuk banyak vendor (nama model = vendor/model)",
    models: ["anthropic/claude-sonnet-4.5", "google/gemini-2.5-flash"],
    voices: [],
    jsonMode: "json_object",
  },
  gemini: {
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    description: "Endpoint OpenAI-compatible Gemini",
    models: ["gemini-2.5-flash", "gemini-2.5-pro"],
    voices: [],
    jsonMode: "json_object",
  },
  custom: {
    label: "Custom",
    baseUrl: "",
    description:
      "Endpoint OpenAI-compatible lain (prefix model = nama provider)",
    models: [],
    voices: [],
    jsonMode: "json_object",
  },
};

/** Satu target suara VC: embedding dari rekaman referensi (rekamannya tidak disimpan). */
export interface VcTarget {
  name: string;
  label: string | null;
  embedding: number[];
}

/** options baris model: suara/format untuk tts, target suara untuk vc. */
export interface TtsOptionsInput {
  defaultVoice?: string;
  allowedVoices?: string[];
  defaultFormat?: SpeechFormat;
  targets?: Array<{ name: string; label?: string; embedding: number[] }>;
  defaultTarget?: string;
  /** llm saja. */
  jsonMode?: JsonMode;
}

export interface TtsOptions {
  defaultVoice: string | null;
  allowedVoices: string[] | null;
  defaultFormat: SpeechFormat | null;
  /** vc saja. */
  targets: VcTarget[] | null;
  /** vc saja: target bila permintaan tidak menyebut voice. */
  defaultTarget: string | null;
  /** llm saja; null = json_schema. */
  jsonMode: JsonMode | null;
}

// ── Batas per level ─────────────────────────────────────────────────────────

export interface AitoolsConfiguration {
  orgId: string;
  appId: string;
  capability: AitoolsCapability;
  scope: CredentialScope;
  label: string | null;
  /** null = warisi. */
  maxUnitsPerRequest: number | null;
  maxUnitsPerDay: number | null;
  isActive: boolean;
  createdByUserId: string | null;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAitoolsConfigurationInput {
  orgId: string;
  appId: string;
  capability: AitoolsCapability;
  label?: string;
  maxUnitsPerRequest?: number | null;
  maxUnitsPerDay?: number | null;
  isActive?: boolean;
}

export interface UpdateAitoolsConfigurationInput {
  label?: string | null;
  /** null = warisi. */
  maxUnitsPerRequest?: number | null;
  maxUnitsPerDay?: number | null;
  isActive?: boolean;
}

// ── Model per level ─────────────────────────────────────────────────────────

export interface AitoolsModel {
  orgId: string;
  appId: string;
  capability: AitoolsCapability;
  scope: CredentialScope;
  modelId: string;
  /** Prefix model id: provider, atau `onnx` untuk engine internal. */
  provider: string;
  label: string | null;
  /** null untuk onnx/. */
  baseUrl: string | null;
  apiKeySet: boolean;
  apiKeyLast4: string | null;
  options: TtsOptions;
  /** Model default level ini. */
  isDefault: boolean;
  /** Nonaktif = model yang sama di level atas yang dipakai. */
  isActive: boolean;
  createdByUserId: string | null;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AitoolsModelKey {
  orgId: string;
  appId: string;
  capability: AitoolsCapability;
  modelId: string;
}

export interface AitoolsModelSettingsInput {
  label?: string | null;
  /** Wajib untuk model eksternal, dilarang untuk onnx/. */
  baseUrl?: string;
  /** Kosong/tidak dikirim = pertahankan key tersimpan (kecuali host berubah). */
  apiKey?: string;
  clearApiKey?: boolean;
  options?: TtsOptionsInput;
  isDefault?: boolean;
  isActive?: boolean;
}

export type CreateAitoolsModelInput = AitoolsModelKey &
  AitoolsModelSettingsInput;

// ── Efektif & uji ───────────────────────────────────────────────────────────

export interface EffectiveLimit {
  value: number | null;
  scope: CredentialScope | null;
}

export interface EffectiveAitoolsModel extends AitoolsModel {
  /** Model yang dipakai bila permintaan tidak menyebut model. */
  isEffectiveDefault: boolean;
}

export interface EffectiveAitoolsConfiguration {
  orgId: string;
  appId: string;
  capability: AitoolsCapability;
  /** Kosong = App menerima 503. */
  models: EffectiveAitoolsModel[];
  defaultModel: { modelId: string; scope: CredentialScope } | null;
  maxUnitsPerRequest: EffectiveLimit;
  maxUnitsPerDay: EffectiveLimit;
  /** Host upload_url yang diatur pemilik App (tab AI Tools di detail App); kosong = mati. Hanya dibaca di sini. */
  uploadHosts: string[];
}

export interface TestSpeechInput {
  orgId: string;
  appId: string;
  capability: AitoolsCapability;
  /** Baris model yang belum disimpan; tanpa ini yang diuji model hasil resolusi level ini. */
  draft?: {
    modelId: string;
    baseUrl?: string;
    apiKey?: string;
    options?: TtsOptionsInput;
  };
  model?: string;
  voice?: string;
  text?: string;
  instructions?: string;
}

export interface SpeechTestResult {
  ok: boolean;
  model: string | null;
  voice: string | null;
  latencyMs: number;
  contentType: string | null;
  audioBase64: string | null;
  error: string | null;
}

const LIMITS_BASE = "/v1/console/infra/aitools-configurations";
const MODELS_BASE = "/v1/console/infra/aitools-models";

function aitoolsBase(): string {
  return requireServiceBase(
    process.env.NEXT_PUBLIC_AITOOLS_SERVICE_URL,
    "NEXT_PUBLIC_AITOOLS_SERVICE_URL",
  );
}

function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return consoleUserRequest<T>(aitoolsBase(), path, options);
}

function levelPath(
  orgId: string,
  appId: string,
  capability: AitoolsCapability,
): string {
  return `${LIMITS_BASE}/${encodeURIComponent(orgId)}/${encodeURIComponent(appId)}/${capability}`;
}

function query(params: Record<string, string | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) qs.append(key, value);
  }
  const text = qs.toString();
  return text ? `?${text}` : "";
}

/** Model id berisi "/", jadi satu baris model dialamatkan lewat query. */
function modelKeyQuery(key: AitoolsModelKey): string {
  return query({ ...key });
}

export function getAitoolsConfigurations(params?: {
  orgId?: string;
  appId?: string;
  capability?: AitoolsCapability;
}): Promise<AitoolsConfiguration[]> {
  return request<AitoolsConfiguration[]>(
    `${LIMITS_BASE}${query({ ...params })}`,
    {
      method: "GET",
    },
  );
}

export function createAitoolsConfiguration(
  payload: CreateAitoolsConfigurationInput,
): Promise<AitoolsConfiguration> {
  return request<AitoolsConfiguration>(LIMITS_BASE, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAitoolsConfiguration(
  orgId: string,
  appId: string,
  capability: AitoolsCapability,
  payload: UpdateAitoolsConfigurationInput,
): Promise<AitoolsConfiguration> {
  return request<AitoolsConfiguration>(levelPath(orgId, appId, capability), {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAitoolsConfiguration(
  orgId: string,
  appId: string,
  capability: AitoolsCapability,
): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(levelPath(orgId, appId, capability), {
    method: "DELETE",
  });
}

export function getAitoolsModels(params?: {
  orgId?: string;
  appId?: string;
  capability?: AitoolsCapability;
  modelId?: string;
}): Promise<AitoolsModel[]> {
  return request<AitoolsModel[]>(`${MODELS_BASE}${query({ ...params })}`, {
    method: "GET",
  });
}

export function createAitoolsModel(
  payload: CreateAitoolsModelInput,
): Promise<AitoolsModel> {
  return request<AitoolsModel>(MODELS_BASE, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAitoolsModel(
  key: AitoolsModelKey,
  payload: AitoolsModelSettingsInput,
): Promise<AitoolsModel> {
  return request<AitoolsModel>(`${MODELS_BASE}${modelKeyQuery(key)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAitoolsModel(
  key: AitoolsModelKey,
): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`${MODELS_BASE}${modelKeyQuery(key)}`, {
    method: "DELETE",
  });
}

export function getEffectiveAitoolsConfiguration(
  orgId: string,
  appId: string,
  capability: AitoolsCapability,
): Promise<EffectiveAitoolsConfiguration> {
  return request<EffectiveAitoolsConfiguration>(
    `${LIMITS_BASE}/effective${query({ orgId, appId, capability })}`,
    { method: "GET" },
  );
}

export function testAitoolsSpeech(
  payload: TestSpeechInput,
): Promise<SpeechTestResult> {
  return request<SpeechTestResult>(`${LIMITS_BASE}/test`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface VoiceEmbeddingResult {
  modelId: string;
  embedding: number[];
  durationMs: number;
}

/** Target suara dari rekaman referensi (WAV). Tidak dicatat sebagai pemakaian. */
export function embedAitoolsVoice(
  modelId: string,
  recording: Blob,
): Promise<VoiceEmbeddingResult> {
  const body = new FormData();
  body.append("modelId", modelId);
  body.append("file", recording, "reference.wav");
  return request<VoiceEmbeddingResult>(`${LIMITS_BASE}/vc/embed`, {
    method: "POST",
    body,
  });
}

export interface TestVoiceConversionInput {
  orgId: string;
  appId: string;
  modelId?: string;
  /** Target tersimpan model level ini. */
  target?: string;
  /** Target yang belum disimpan (perlu modelId). */
  targetEmbedding?: number[];
}

/** Uji konversi tanpa menyimpan; error engine dikembalikan sebagai ok=false. */
export function testAitoolsVoiceConversion(
  payload: TestVoiceConversionInput,
  recording: Blob,
): Promise<SpeechTestResult> {
  const body = new FormData();
  body.append("orgId", payload.orgId);
  body.append("appId", payload.appId);
  if (payload.modelId) body.append("modelId", payload.modelId);
  if (payload.target) body.append("target", payload.target);
  if (payload.targetEmbedding)
    body.append("targetEmbedding", JSON.stringify(payload.targetEmbedding));
  body.append("file", recording, "take.wav");
  return request<SpeechTestResult>(`${LIMITS_BASE}/vc/test`, {
    method: "POST",
    body,
  });
}

/** Satu model engine ONNX internal (gateway EngineModelDto). */
export interface AitoolsEngineModel {
  /** Id untuk diisikan ke konfigurasi, mis. `onnx/piper-id-news`. */
  modelId: string;
  capability: string;
  voices: string[];
  defaultVoice: string;
  formats: SpeechFormat[];
  sampleRate: number;
  /** SPDX lisensi model. */
  license: string;
  /** false = lisensi non-komersial (dilayani hanya bila ENGINE_ALLOW_NONCOMMERCIAL=true, AIT-D14). */
  commercialUse: boolean;
  /** File ada dan terverifikasi: permintaan bisa memakainya. */
  available: boolean;
  /** pending | ready | failed. */
  state: string | null;
  /** Sedang dimuat di memori. */
  loaded: boolean | null;
}

export interface AitoolsEngineCatalog {
  /** AITOOLS_ENGINE_URL/KEY terisi di gateway. */
  configured: boolean;
  /** Engine menjawab barusan. */
  reachable: boolean;
  error: string | null;
  models: AitoolsEngineModel[];
}

/** Model engine ONNX saat ini (langsung dari engine, tanpa cache). */
export function getAitoolsEngineModels(): Promise<AitoolsEngineCatalog> {
  return request<AitoolsEngineCatalog>(`${LIMITS_BASE}/engine-models`, {
    method: "GET",
  });
}

/** Hasil "Uji transkripsi" (sama dengan SttTestResultDto gateway). */
export interface SttTestResult {
  ok: boolean;
  model: string | null;
  latencyMs: number;
  language: string | null;
  durationMs: number | null;
  /** Detik yang tercatat (stt_seconds, channel console). */
  units: number | null;
  text: string | null;
  segments: Array<{ startMs: number; endMs: number; text: string }>;
  error: string | null;
}

export interface TestTranscriptionInput {
  orgId: string;
  appId: string;
  /** Baris model yang belum disimpan; tanpa ini yang diuji model default hasil resolusi level ini. */
  draft?: { modelId: string; baseUrl?: string; apiKey?: string };
  /** ISO 639-1; kosong = deteksi otomatis. */
  language?: string;
}

/** Transkripsi audio unggahan dengan baris model STT tanpa menyimpan apa pun. */
export function testAitoolsTranscription(
  input: TestTranscriptionInput,
  audio: Blob,
): Promise<SttTestResult> {
  const body = new FormData();
  body.append("orgId", input.orgId);
  body.append("appId", input.appId);
  if (input.draft) {
    body.append("modelId", input.draft.modelId);
    if (input.draft.baseUrl) body.append("baseUrl", input.draft.baseUrl);
    if (input.draft.apiKey) body.append("apiKey", input.draft.apiKey);
  }
  if (input.language) body.append("language", input.language);
  body.append("file", audio, "take.wav");
  return request<SttTestResult>(`${LIMITS_BASE}/test-transcription`, {
    method: "POST",
    body,
  });
}

/** Hasil "Uji prompt" (sama dengan LlmTestResultDto gateway). */
export interface LlmTestResult {
  ok: boolean;
  model: string | null;
  latencyMs: number;
  content: string | null;
  finishReason: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  error: string | null;
}

export interface TestChatInput {
  orgId: string;
  appId: string;
  /** Baris model yang belum disimpan; tanpa ini yang diuji model default hasil resolusi level ini. */
  draft?: {
    modelId: string;
    baseUrl?: string;
    apiKey?: string;
    jsonMode?: JsonMode;
  };
  system?: string;
  prompt: string;
  /** Minta satu objek JSON (response_format json_object, disesuaikan JSON mode baris). */
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
}

/** Kirim prompt ke baris model LLM tanpa menyimpan apa pun (InfraLlmTestDto gateway). */
export function testAitoolsChat(input: TestChatInput): Promise<LlmTestResult> {
  const { draft, ...rest } = input;
  return request<LlmTestResult>(`${LIMITS_BASE}/test-chat`, {
    method: "POST",
    body: JSON.stringify({
      ...rest,
      ...(draft
        ? {
            modelId: draft.modelId,
            ...(draft.baseUrl ? { baseUrl: draft.baseUrl } : {}),
            ...(draft.apiKey ? { apiKey: draft.apiKey } : {}),
            ...(draft.jsonMode ? { jsonMode: draft.jsonMode } : {}),
          }
        : {}),
    }),
  });
}
