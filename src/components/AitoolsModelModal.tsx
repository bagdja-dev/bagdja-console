"use client";

import { useEffect, useState } from "react";
import {
  Captions,
  CheckCircle2,
  FlaskConical,
  MessageSquareText,
  Save,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { useAitoolsLevelOptions } from "@/components/useAitoolsLevelOptions";
import AudioRecorderInput from "@/components/AudioRecorderInput";
import type { WavRecording } from "@/lib/audio-wav";
import {
  CAPABILITY_INFO,
  INTERNAL_MODEL_PREFIX,
  JSON_MODE_INFO,
  LLM_PROVIDER_PRESETS,
  SPEECH_FORMATS,
  STT_PROVIDER_PRESETS,
  TTS_PROVIDER_PRESETS,
  type ProviderPreset,
  type ProviderPresetKey,
  getAitoolsEngineModels,
  testAitoolsSpeech,
  testAitoolsChat,
  testAitoolsTranscription,
  type JsonMode,
  type LlmTestResult,
  type SttTestResult,
  type AitoolsCapability,
  type AitoolsEngineModel,
  type AitoolsModel,
  type AitoolsModelKey,
  type AitoolsModelSettingsInput,
  type SpeechFormat,
  type SpeechTestResult,
  type TtsOptionsInput,
} from "@/lib/aitools-configurations-api";

type PresetKey = ProviderPresetKey;
type Presets = Partial<Record<PresetKey, ProviderPreset>>;

const CUSTOM_PRESET: ProviderPreset = {
  label: "Custom",
  baseUrl: "",
  description: "",
  models: [],
  voices: [],
};

/** Provider yang ditawarkan per capability (vc: engine internal saja, pilihan provider disembunyikan). */
function presetsFor(capability: AitoolsCapability): Presets {
  if (capability === "stt") return STT_PROVIDER_PRESETS;
  if (capability === "llm") return LLM_PROVIDER_PRESETS;
  return TTS_PROVIDER_PRESETS;
}

const JSON_MODE_OPTIONS: FancySelectOption[] = (
  Object.keys(JSON_MODE_INFO) as JsonMode[]
).map((value) => ({
  value,
  label: JSON_MODE_INFO[value].label,
  description: JSON_MODE_INFO[value].description,
}));

/** Prompt uji bawaan bila kotak prompt dibiarkan kosong. */
const DEFAULT_TEST_PROMPT =
  "Tulis satu ide video pendek 30 detik tentang kehidupan kantor, dua kalimat saja.";
const DEFAULT_TEST_JSON_PROMPT =
  'Beri satu ide video pendek kantor sebagai JSON {"judul": string, "ringkasan": string}.';

function presetOptions(presets: Presets): FancySelectOption[] {
  return (Object.keys(presets) as PresetKey[]).map((value) => ({
    value,
    label: presets[value]?.label ?? value,
    description: presets[value]?.description,
  }));
}

const FORMAT_OPTIONS: FancySelectOption[] = [
  { value: "", label: "Bawaan (wav)", description: "Durasi audio pasti" },
  ...SPEECH_FORMATS.map((format) => ({ value: format, label: format })),
];

/** Model id: "<provider>/<name>" atau "onnx/<name>" (sama dengan MODEL_ID_PATTERN gateway). */
const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,29}\/\S{1,169}$/;

type Form = {
  preset: PresetKey;
  modelId: string;
  label: string;
  baseUrl: string;
  apiKey: string;
  clearApiKey: boolean;
  defaultVoice: string;
  /** Dipisah koma; kosong = semua suara model. */
  allowedVoices: string;
  defaultFormat: SpeechFormat | "";
  /** llm saja. */
  jsonMode: JsonMode;
  /** llm saja: nama model persis seperti di provider (tanpa prefix aitools). */
  providerModel: string;
  /** llm + preset custom: prefix provider di id aitools. */
  providerPrefix: string;
  isDefault: boolean;
  isActive: boolean;
};

/** VC hanya dijalankan engine internal; karakter suaranya diatur App sendiri (AIT-D19). */
const EMPTY_VC_FORM: Form = {
  preset: "internal",
  modelId: `${INTERNAL_MODEL_PREFIX}/`,
  label: "",
  baseUrl: "",
  apiKey: "",
  clearApiKey: false,
  defaultVoice: "",
  allowedVoices: "",
  defaultFormat: "",
  jsonMode: "json_schema",
  providerModel: "",
  providerPrefix: "",
  isDefault: true,
  isActive: true,
};

const EMPTY_FORM: Form = {
  preset: "openai",
  modelId: TTS_PROVIDER_PRESETS.openai?.models[0] ?? "",
  label: "",
  baseUrl: TTS_PROVIDER_PRESETS.openai?.baseUrl ?? "",
  apiKey: "",
  clearApiKey: false,
  defaultVoice: "",
  allowedVoices: "",
  defaultFormat: "",
  jsonMode: "json_schema",
  providerModel: "",
  providerPrefix: "",
  isDefault: false,
  isActive: true,
};

/** STT: Groq Whisper sebagai titik awal (perlu API key Groq). */
const EMPTY_STT_FORM: Form = {
  ...EMPTY_FORM,
  preset: "groq",
  modelId: STT_PROVIDER_PRESETS.groq?.models[0] ?? "",
  baseUrl: STT_PROVIDER_PRESETS.groq?.baseUrl ?? "",
};

/** LLM: NVIDIA NIM sebagai titik awal (kuota gratis, perlu API key). */
const EMPTY_LLM_FORM: Form = {
  ...EMPTY_FORM,
  preset: "nvidia",
  modelId: "",
  providerModel: LLM_PROVIDER_PRESETS.nvidia?.models[0] ?? "",
  baseUrl: LLM_PROVIDER_PRESETS.nvidia?.baseUrl ?? "",
  jsonMode: LLM_PROVIDER_PRESETS.nvidia?.jsonMode ?? "json_object",
};

const KNOWN_PROVIDERS: PresetKey[] = [
  "groq",
  "openai",
  "nvidia",
  "openrouter",
  "gemini",
];

export type AitoolsModelSubmit = {
  mode: "create" | "edit";
  key: AitoolsModelKey;
  settings: AitoolsModelSettingsInput;
};

interface AitoolsModelModalProps {
  isOpen: boolean;
  capability: AitoolsCapability;
  mode: "create" | "edit";
  model: AitoolsModel | null;
  onClose: () => void;
  onSubmit: (submit: AitoolsModelSubmit) => Promise<void>;
}

/** Rekaman uji: WAV 22,05 kHz mono ≈ 2,6 MB per menit, jauh di bawah batas unggah 25 MB. */
const STT_TEST_MAX_SEC = 300;
const STT_LANGUAGE_PATTERN = /^[a-z]{2,3}$/;

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function splitList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function presetOf(modelId: string): PresetKey {
  if (modelId.startsWith(`${INTERNAL_MODEL_PREFIX}/`)) return "internal";
  const prefix = modelId.split("/")[0] as PresetKey;
  return KNOWN_PROVIDERS.includes(prefix) ? prefix : "custom";
}

function formOf(row: AitoolsModel | null): Form {
  if (!row) return EMPTY_FORM;
  return {
    preset: presetOf(row.modelId),
    modelId: row.modelId,
    label: row.label ?? "",
    baseUrl: row.baseUrl ?? "",
    apiKey: "",
    clearApiKey: false,
    defaultVoice: row.options.defaultVoice ?? "",
    allowedVoices: (row.options.allowedVoices ?? []).join(", "),
    defaultFormat: row.options.defaultFormat ?? "",
    jsonMode: row.options.jsonMode ?? "json_schema",
    providerModel: row.modelId.slice(row.modelId.indexOf("/") + 1),
    providerPrefix: row.modelId.split("/")[0] ?? "",
    isDefault: row.isDefault,
    isActive: row.isActive,
  };
}

function optionsOf(form: Form): TtsOptionsInput {
  const allowedVoices = splitList(form.allowedVoices);
  return {
    ...(form.defaultVoice.trim()
      ? { defaultVoice: form.defaultVoice.trim() }
      : {}),
    ...(allowedVoices.length ? { allowedVoices } : {}),
    ...(form.defaultFormat ? { defaultFormat: form.defaultFormat } : {}),
  };
}

/** One model at one level, with its own connection (AIT-D17, pola payment gateway credentials). */
export default function AitoolsModelModal({
  isOpen,
  capability,
  mode,
  model,
  onClose,
  onSubmit,
}: AitoolsModelModalProps) {
  const [orgId, setOrgId] = useState("default");
  const [appId, setAppId] = useState("default");
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [testText, setTestText] = useState("");
  const [testVoice, setTestVoice] = useState("");
  const [testInstructions, setTestInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<SpeechTestResult | null>(null);
  const [sttAudio, setSttAudio] = useState<WavRecording | null>(null);
  const [sttLanguage, setSttLanguage] = useState("id");
  const [sttResult, setSttResult] = useState<SttTestResult | null>(null);
  const [llmSystem, setLlmSystem] = useState("");
  const [llmPrompt, setLlmPrompt] = useState("");
  const [llmJson, setLlmJson] = useState(false);
  const [llmResult, setLlmResult] = useState<LlmTestResult | null>(null);
  const [engineModels, setEngineModels] = useState<AitoolsEngineModel[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isDefaultLevel = orgId === "default" && appId === "default";
  const isEdit = mode === "edit";
  const isVc = capability === "vc";
  const isStt = capability === "stt";
  const isLlm = capability === "llm";
  /** Opsi suara + uji suara: hanya tts (vc = karakter milik App, stt & llm = tanpa suara). */
  const hasVoices = !isVc && !isStt && !isLlm;
  const presets = presetsFor(capability);
  const info = CAPABILITY_INFO[capability];

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setTestResult(null);
    setSttAudio(null);
    setSttLanguage("id");
    setSttResult(null);
    setLlmSystem("");
    setLlmPrompt("");
    setLlmJson(false);
    setLlmResult(null);
    const row = isEdit ? model : null;
    setOrgId(row?.orgId ?? "default");
    setAppId(row?.appId ?? "default");
    setForm(
      row
        ? formOf(row)
        : isVc
          ? EMPTY_VC_FORM
          : isStt
            ? EMPTY_STT_FORM
            : isLlm
              ? EMPTY_LLM_FORM
              : EMPTY_FORM,
    );
    setTestText("");
    setTestVoice("");
    setTestInstructions("");
  }, [isOpen, model, isEdit, isVc, isStt, isLlm]);

  // Engine models (onnx/…) to pick from; an unreachable engine just leaves the list empty.
  useEffect(() => {
    // LLM tidak pernah dijalankan engine (AIT-D21).
    if (!isOpen || capability === "llm") return;
    let cancelled = false;
    getAitoolsEngineModels()
      .then((catalog) => {
        if (cancelled) return;
        const models = catalog.models.filter(
          (m) => m.capability === capability,
        );
        setEngineModels(models);
        // VC baru: langsung pilih model engine yang siap.
        const first = models.find((m) => m.available) ?? models[0];
        if (capability === "vc" && !isEdit && first)
          setForm((prev) =>
            prev.modelId === `${INTERNAL_MODEL_PREFIX}/`
              ? { ...prev, modelId: first.modelId }
              : prev,
          );
      })
      .catch(() => !cancelled && setEngineModels([]));
    return () => {
      cancelled = true;
    };
  }, [isOpen, capability, isEdit]);

  const { orgOptions, appOptions, orgsLoading, appsLoading } =
    useAitoolsLevelOptions(isOpen, isEdit, orgId);

  const preset = presets[form.preset] ?? CUSTOM_PRESET;
  const isInternal = form.preset === "internal";
  // LLM: id aitools = "<prefix>/<nama model di provider>"; prefix dibuang gateway sebelum dikirim ke provider,
  // jadi nama model provider yang sudah berisi "/" (mis. NVIDIA "nvidia/llama-…") tetap terkirim utuh.
  const llmPrefix =
    form.preset === "custom"
      ? form.providerPrefix.trim().toLowerCase()
      : form.preset;
  const modelId =
    isLlm && !isEdit
      ? `${llmPrefix}/${form.providerModel.trim()}`
      : form.modelId.trim();
  const engineModel = engineModels.find((m) => m.modelId === modelId);
  const voiceSuggestions = isInternal
    ? (engineModel?.voices ?? [])
    : preset.voices;

  // Provider with a known list (engine catalog, OpenAI): a dropdown. Custom, edit mode, or an unreachable engine:
  // free text.
  // LLM: selalu ketik bebas (katalog provider besar), daftar preset hanya saran lewat datalist.
  const modelOptions: FancySelectOption[] | null =
    isEdit || isLlm
      ? null
      : isInternal
        ? engineModels.length > 0
          ? engineModels.map((m) => ({
              value: m.modelId,
              label: m.modelId,
              description: [
                hasVoices ? `${m.voices.length} suara` : null,
                m.license,
                m.commercialUse ? null : "non-komersial",
                m.available ? null : "belum siap",
              ]
                .filter(Boolean)
                .join(" · "),
            }))
          : null
        : preset.models.length > 0
          ? preset.models.map((m) => ({ value: m, label: m }))
          : null;

  const setField = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const choosePreset = (key: PresetKey) => {
    const next = presets[key] ?? CUSTOM_PRESET;
    // Internal: start from the first engine model that is ready, with its own voice and format.
    const firstEngine =
      key === "internal"
        ? (engineModels.find((m) => m.available) ?? engineModels[0])
        : undefined;
    setForm((prev) => ({
      ...prev,
      preset: key,
      modelId:
        next.models[0] ??
        firstEngine?.modelId ??
        (key === "internal" ? `${INTERNAL_MODEL_PREFIX}/` : ""),
      baseUrl: key === "custom" ? prev.baseUrl : next.baseUrl,
      apiKey: key === "internal" ? "" : prev.apiKey,
      defaultVoice: firstEngine?.defaultVoice ?? "",
      allowedVoices: "",
      defaultFormat: firstEngine ? "wav" : prev.defaultFormat,
      jsonMode: next.jsonMode ?? prev.jsonMode,
      providerModel: next.models[0] ?? "",
    }));
  };

  const pickEngineModel = (picked: AitoolsEngineModel) =>
    setForm((prev) => ({
      ...prev,
      modelId: picked.modelId,
      defaultVoice: picked.defaultVoice,
      allowedVoices: "",
      defaultFormat: "wav",
    }));

  const checkModelId = () => {
    if (!MODEL_ID_PATTERN.test(modelId)) {
      throw new Error(
        `Model harus berbentuk provider/nama atau ${INTERNAL_MODEL_PREFIX}/nama`,
      );
    }
    if (isInternal !== modelId.startsWith(`${INTERNAL_MODEL_PREFIX}/`)) {
      throw new Error(
        isInternal
          ? `Model internal harus diawali ${INTERNAL_MODEL_PREFIX}/`
          : `Prefix ${INTERNAL_MODEL_PREFIX}/ hanya untuk model internal`,
      );
    }
  };

  /** STT: transkripsi audio unggahan/rekaman dengan isian form ini, tanpa menyimpan. */
  const handleSttTest = async () => {
    if (!sttAudio) return;
    setError(null);
    setSttResult(null);
    setIsTesting(true);
    try {
      checkModelId();
      const language = sttLanguage.trim().toLowerCase();
      if (language && !STT_LANGUAGE_PATTERN.test(language)) {
        throw new Error('Bahasa = kode ISO 639-1, mis. "id" atau "en"');
      }
      setSttResult(
        await testAitoolsTranscription(
          {
            orgId,
            appId,
            draft: {
              modelId,
              ...(isInternal ? {} : { baseUrl: form.baseUrl.trim() }),
              ...(!isInternal && form.apiKey.trim()
                ? { apiKey: form.apiKey.trim() }
                : {}),
            },
            ...(language ? { language } : {}),
          },
          sttAudio.blob,
        ),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsTesting(false);
    }
  };

  /** LLM: kirim prompt ke isian form ini, tanpa menyimpan. */
  const handleLlmTest = async () => {
    setError(null);
    setLlmResult(null);
    setIsTesting(true);
    try {
      checkModelId();
      setLlmResult(
        await testAitoolsChat({
          orgId,
          appId,
          draft: {
            modelId,
            baseUrl: form.baseUrl.trim(),
            ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
            jsonMode: form.jsonMode,
          },
          ...(llmSystem.trim() ? { system: llmSystem.trim() } : {}),
          prompt:
            llmPrompt.trim() ||
            (llmJson ? DEFAULT_TEST_JSON_PROMPT : DEFAULT_TEST_PROMPT),
          json: llmJson,
        }),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsTesting(false);
    }
  };

  const handleTest = async () => {
    setError(null);
    setTestResult(null);
    setIsTesting(true);
    try {
      checkModelId();
      setTestResult(
        await testAitoolsSpeech({
          orgId,
          appId,
          capability,
          draft: {
            modelId,
            ...(isInternal ? {} : { baseUrl: form.baseUrl.trim() }),
            ...(!isInternal && form.apiKey.trim()
              ? { apiKey: form.apiKey.trim() }
              : {}),
            options: optionsOf(form),
          },
          ...(testVoice.trim() ? { voice: testVoice.trim() } : {}),
          ...(testText.trim() ? { text: testText.trim() } : {}),
          ...(testInstructions.trim()
            ? { instructions: testInstructions.trim() }
            : {}),
        }),
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsTesting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      checkModelId();
      await onSubmit({
        mode,
        key: { orgId, appId, capability, modelId },
        settings: {
          label: form.label.trim() || null,
          ...(isInternal ? {} : { baseUrl: form.baseUrl.trim() }),
          ...(!isInternal && form.apiKey.trim()
            ? { apiKey: form.apiKey.trim() }
            : {}),
          ...(form.clearApiKey ? { clearApiKey: true } : {}),
          // VC: options berisi karakter milik App; infra tidak pernah menimpanya.
          // stt: tanpa options (bahasa & format dikirim App per permintaan). llm: hanya jsonMode.
          ...(hasVoices ? { options: optionsOf(form) } : {}),
          ...(isLlm ? { options: { jsonMode: form.jsonMode } } : {}),
          isDefault: form.isDefault,
          isActive: form.isActive,
        },
      });
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const busy = isSubmitting || isTesting;
  const fieldsClass = "grid grid-cols-1 md:grid-cols-2 gap-4";
  const storedKey =
    isEdit && model?.apiKeySet
      ? `tersimpan (…${model.apiKeyLast4 ?? "••••"})`
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] w-full max-w-3xl max-h-[92vh] overflow-y-auto m-2 sm:m-4">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
            {isEdit ? "Ubah" : "Tambah"} model {info.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-[var(--bg-hover)] rounded transition-colors"
            disabled={busy}
          >
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          {/* Level */}
          <div className={fieldsClass}>
            <FancySelect
              label="Organisasi"
              value={orgId}
              onChange={(value) => {
                setOrgId(value);
                setAppId("default");
              }}
              disabled={busy || isEdit || orgsLoading}
              loading={orgsLoading}
              searchable
              options={isEdit ? [{ value: orgId, label: orgId }] : orgOptions}
            />
            <FancySelect
              label="App"
              value={appId}
              onChange={setAppId}
              disabled={busy || isEdit || orgId === "default" || appsLoading}
              loading={appsLoading}
              searchable
              options={isEdit ? [{ value: appId, label: appId }] : appOptions}
              placeholder={
                orgId === "default" ? "Pilih organisasi dulu" : "Cari App"
              }
            />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            App memakai semua model dari levelnya sendiri, organisasinya, dan
            Default. Model yang sama di beberapa level: baris paling spesifik
            yang aktif yang dipakai, termasuk API key-nya.
          </p>

          {/* Model & connection */}
          <section className="rounded-lg border border-[var(--border-default)] p-4">
            <div className={fieldsClass}>
              {!isVc && (
                <FancySelect
                  label="Provider"
                  value={form.preset}
                  onChange={(value) => choosePreset(value as PresetKey)}
                  disabled={busy || isEdit}
                  options={presetOptions(presets)}
                />
              )}
              {modelOptions ? (
                <FancySelect
                  label="Model"
                  value={form.modelId}
                  onChange={(value) => {
                    const picked = engineModels.find(
                      (m) => m.modelId === value,
                    );
                    if (picked) pickEngineModel(picked);
                    else setField("modelId", value);
                  }}
                  disabled={busy}
                  searchable={modelOptions.length > 6}
                  options={modelOptions}
                  placeholder="Pilih model"
                  helpText={
                    isVc
                      ? "Dijalankan engine aitools. Karakter suaranya diatur App sendiri (Applications › App › AI Tools › Voice Conversion)."
                      : isStt && isInternal
                        ? "Dijalankan engine aitools di CPU: whisper-small ±1 GB RAM, turbo ±1,6 GB."
                        : isStt
                          ? "Provider OpenAI-compatible yang mendukung verbose_json."
                          : isInternal
                            ? "Dijalankan engine aitools; tanpa base URL / API key"
                            : undefined
                  }
                />
              ) : isLlm && !isEdit ? (
                <>
                  {form.preset === "custom" && (
                    <Input
                      label="Prefix provider"
                      value={form.providerPrefix}
                      onChange={(e) =>
                        setField("providerPrefix", e.target.value.toLowerCase())
                      }
                      disabled={busy}
                      required
                      maxLength={30}
                      placeholder="mis. deepseek"
                      helpText="Huruf kecil, angka, tanda hubung. Hanya label di aitools; tidak dikirim ke provider."
                    />
                  )}
                  <Input
                    label="Nama model di provider"
                    value={form.providerModel}
                    onChange={(e) => setField("providerModel", e.target.value)}
                    disabled={busy}
                    required
                    list="aitools-llm-models"
                    placeholder={preset.models[0] ?? "nama-model"}
                    helpText={`Persis seperti di dokumentasi provider (contoh kode "model=…"). ID di aitools: ${modelId}`}
                  />
                </>
              ) : (
                <Input
                  label="Model"
                  value={form.modelId}
                  onChange={(e) =>
                    // Nama model LLM peka huruf besar (mis. NVIDIA, OpenRouter); hanya prefix provider yang kecil.
                    setField(
                      "modelId",
                      isLlm ? e.target.value : e.target.value.toLowerCase(),
                    )
                  }
                  disabled={busy || isEdit}
                  required
                  list={isLlm ? "aitools-llm-models" : undefined}
                  placeholder={
                    isInternal
                      ? `${INTERNAL_MODEL_PREFIX}/nama-model`
                      : "provider/nama-model"
                  }
                  helpText={
                    isLlm
                      ? `Dikirim ke provider sebagai "${form.providerModel}"`
                      : isInternal
                        ? "Engine tidak terjangkau: ketik id model onnx/… manual"
                        : "Prefix = nama provider, mis. elevenlabs/multilingual-v2"
                  }
                />
              )}
              {isLlm && (
                <datalist id="aitools-llm-models">
                  {preset.models.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              )}
              {!isInternal && (
                <>
                  <Input
                    label="Base URL (OpenAI-compatible)"
                    value={form.baseUrl}
                    onChange={(e) => setField("baseUrl", e.target.value)}
                    disabled={busy}
                    required
                    placeholder="https://api.example.com/v1"
                    helpText={
                      isDefaultLevel
                        ? undefined
                        : "Level org/App wajib https dan alamat publik"
                    }
                  />
                  <div className="space-y-2">
                    <Input
                      label="API key"
                      type="password"
                      autoComplete="off"
                      value={form.apiKey}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          apiKey: e.target.value,
                          clearApiKey: false,
                        }))
                      }
                      disabled={busy || form.clearApiKey}
                      placeholder={
                        storedKey ? `Kosongkan = ${storedKey}` : "sk-…"
                      }
                      helpText="Ganti host = key lama ikut dihapus"
                    />
                    {storedKey && (
                      <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                        <input
                          type="checkbox"
                          checked={form.clearApiKey}
                          disabled={busy}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              apiKey: "",
                              clearApiKey: e.target.checked,
                            }))
                          }
                        />
                        Hapus API key tersimpan
                      </label>
                    )}
                  </div>
                </>
              )}
              {isLlm && (
                <FancySelect
                  label="JSON mode"
                  value={form.jsonMode}
                  onChange={(value) => setField("jsonMode", value as JsonMode)}
                  disabled={busy}
                  options={JSON_MODE_OPTIONS}
                  helpText="Cara model menerima response_format. Ragu? Pilih JSON object lalu Uji prompt dengan centang Minta JSON."
                />
              )}
              <Input
                label="Label (opsional)"
                value={form.label}
                onChange={(e) => setField("label", e.target.value)}
                disabled={busy}
                placeholder="mis. OpenAI milik Acme"
              />
              <FancySelect
                label="Status"
                value={form.isActive ? "true" : "false"}
                onChange={(value) => setField("isActive", value === "true")}
                disabled={busy}
                options={[
                  { value: "true", label: "Aktif" },
                  {
                    value: "false",
                    label: "Nonaktif",
                    description: "Model yang sama di level atas yang dipakai",
                  },
                ]}
              />
              <label className="md:col-span-2 flex items-start gap-2 text-sm text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  disabled={busy}
                  onChange={(e) => setField("isDefault", e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
                />
                <span>
                  Jadikan model default level ini
                  <span className="block text-xs text-[var(--text-secondary)]">
                    Dipakai bila permintaan tidak menyebut model. Model default
                    lain di level ini otomatis dilepas.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* Voice options */}
          {hasVoices && (
            <section className="rounded-lg border border-[var(--border-default)] p-4">
              <div className={fieldsClass}>
                <Input
                  label="Suara default"
                  value={form.defaultVoice}
                  onChange={(e) => setField("defaultVoice", e.target.value)}
                  disabled={busy}
                  placeholder={voiceSuggestions[0] ?? "nama suara"}
                  list="aitools-voices"
                  helpText={
                    voiceSuggestions.length
                      ? `Suara model: ${voiceSuggestions.join(", ")}`
                      : "Kosong = suara default model"
                  }
                />
                <Input
                  label="Suara yang diizinkan (opsional)"
                  value={form.allowedVoices}
                  onChange={(e) => setField("allowedVoices", e.target.value)}
                  disabled={busy}
                  placeholder={
                    voiceSuggestions.slice(0, 3).join(", ") ||
                    "suara-a, suara-b"
                  }
                  helpText="Dipisah koma. Kosong = semua suara model."
                />
                <datalist id="aitools-voices">
                  {voiceSuggestions.map((voice) => (
                    <option key={voice} value={voice} />
                  ))}
                </datalist>
                <FancySelect
                  label="Format default"
                  value={form.defaultFormat}
                  onChange={(value) =>
                    setField("defaultFormat", value as SpeechFormat | "")
                  }
                  disabled={busy}
                  options={FORMAT_OPTIONS}
                />
              </div>
            </section>
          )}

          {/* Voice test */}
          {hasVoices && (
            <section className="rounded-lg border border-[var(--border-default)] p-4 space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Uji suara
              </p>
              <div className={fieldsClass}>
                <Input
                  label="Kalimat (opsional)"
                  value={testText}
                  onChange={(e) => setTestText(e.target.value)}
                  disabled={busy}
                  maxLength={200}
                  placeholder="Halo, ini uji suara dari Bagdja."
                />
                <Input
                  label="Suara (opsional)"
                  value={testVoice}
                  onChange={(e) => setTestVoice(e.target.value)}
                  disabled={busy}
                  placeholder="Kosong = suara default"
                  list="aitools-voices"
                />
                <div className="md:col-span-2">
                  <Input
                    label="Gaya bicara / instructions (opsional)"
                    value={testInstructions}
                    onChange={(e) => setTestInstructions(e.target.value)}
                    disabled={busy}
                    maxLength={500}
                    placeholder="Bicara ramah dan santai."
                    helpText="Hanya dipakai model yang mendukung, mis. gpt-4o-mini-tts"
                  />
                </div>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Menguji isian form ini tanpa menyimpan (API key kosong = key
                tersimpan di baris ini). Pemakaian tercatat sebagai channel
                console.
              </p>
              {testResult && (
                <div
                  className={`rounded-lg border p-3 text-sm ${testResult.ok ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"}`}
                >
                  <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                    {testResult.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    {testResult.ok ? "Berhasil" : "Gagal"} ·{" "}
                    {testResult.latencyMs} ms
                  </div>
                  {testResult.model && (
                    <p className="mt-1 font-mono text-xs text-[var(--text-secondary)] break-all">
                      {testResult.model}
                      {testResult.voice ? ` · ${testResult.voice}` : ""}
                    </p>
                  )}
                  {testResult.ok && testResult.audioBase64 && (
                    <audio
                      className="mt-2 w-full"
                      controls
                      autoPlay
                      src={`data:${testResult.contentType ?? "audio/mpeg"};base64,${testResult.audioBase64}`}
                    />
                  )}
                  {testResult.error && (
                    <p className="mt-1 text-xs text-red-600 break-words">
                      {testResult.error}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Transcription test */}
          {isStt && (
            <section className="rounded-lg border border-[var(--border-default)] p-4 space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Uji transkripsi
              </p>
              <AudioRecorderInput
                label="Audio"
                description={`Rekam atau unggah wav, mp3, m4a, ogg, webm (maks. ${STT_TEST_MAX_SEC / 60} menit di sini).`}
                value={sttAudio}
                onChange={(value) => {
                  setSttAudio(value);
                  setSttResult(null);
                }}
                disabled={busy}
                maxSec={STT_TEST_MAX_SEC}
              />
              <Input
                label="Bahasa"
                value={sttLanguage}
                onChange={(e) => setSttLanguage(e.target.value)}
                disabled={busy}
                maxLength={3}
                placeholder="id"
                helpText="Kode ISO 639-1 (id, en, jv). Kosong = deteksi otomatis."
              />
              <p className="text-xs text-[var(--text-secondary)]">
                Menguji isian form ini tanpa menyimpan (API key kosong = key
                tersimpan di baris ini). Audio dan teks tidak disimpan;
                pemakaian tercatat sebagai channel console.
              </p>
              {sttResult && (
                <div
                  className={`rounded-lg border p-3 text-sm ${sttResult.ok ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"}`}
                >
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--text-primary)]">
                    {sttResult.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    {sttResult.ok ? "Berhasil" : "Gagal"} ·{" "}
                    {sttResult.latencyMs} ms
                  </div>
                  {sttResult.model && (
                    <p className="mt-1 font-mono text-xs text-[var(--text-secondary)] break-all">
                      {sttResult.model}
                      {sttResult.ok &&
                        ` · bahasa ${sttResult.language ?? "?"} · ${sttResult.units} detik`}
                    </p>
                  )}
                  {sttResult.ok && (
                    <p className="mt-2 whitespace-pre-wrap text-[var(--text-primary)]">
                      {sttResult.text || "(tidak ada ucapan terdeteksi)"}
                    </p>
                  )}
                  {sttResult.ok && sttResult.segments.length > 0 && (
                    <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto border-t border-[var(--border-default)] pt-2 text-xs">
                      {sttResult.segments.map((segment, index) => (
                        <li key={index} className="flex gap-3">
                          <span className="shrink-0 font-mono text-[var(--text-secondary)]">
                            {clock(segment.startMs)}–{clock(segment.endMs)}
                          </span>
                          <span className="text-[var(--text-primary)]">
                            {segment.text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {sttResult.error && (
                    <p className="mt-1 text-xs text-red-600 break-words">
                      {sttResult.error}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Prompt test */}
          {isLlm && (
            <section className="rounded-lg border border-[var(--border-default)] p-4 space-y-3">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Uji prompt
              </p>
              <Input
                label="System (opsional)"
                value={llmSystem}
                onChange={(e) => setLlmSystem(e.target.value)}
                disabled={busy}
                maxLength={2000}
                placeholder="Kamu penulis naskah komedi kantor."
              />
              <div className="space-y-1">
                <label
                  htmlFor="aitools-llm-prompt"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Prompt
                </label>
                <textarea
                  id="aitools-llm-prompt"
                  value={llmPrompt}
                  onChange={(e) => setLlmPrompt(e.target.value)}
                  disabled={busy}
                  rows={3}
                  maxLength={4000}
                  placeholder={
                    llmJson ? DEFAULT_TEST_JSON_PROMPT : DEFAULT_TEST_PROMPT
                  }
                  className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={llmJson}
                  disabled={busy}
                  onChange={(e) => setLlmJson(e.target.checked)}
                  className="h-4 w-4 accent-[var(--action-primary)]"
                />
                Minta JSON (response_format json_object, disesuaikan JSON mode)
              </label>
              <p className="text-xs text-[var(--text-secondary)]">
                Menguji isian form ini tanpa menyimpan (API key kosong = key
                tersimpan di baris ini), maks. 500 token jawaban. Prompt dan
                jawaban tidak disimpan; pemakaian tercatat sebagai channel
                console.
              </p>
              {llmResult && (
                <div
                  className={`rounded-lg border p-3 text-sm ${llmResult.ok ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"}`}
                >
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--text-primary)]">
                    {llmResult.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    {llmResult.ok ? "Berhasil" : "Gagal"} ·{" "}
                    {llmResult.latencyMs} ms
                  </div>
                  {llmResult.model && (
                    <p className="mt-1 font-mono text-xs text-[var(--text-secondary)] break-all">
                      {llmResult.model}
                      {llmResult.ok &&
                        ` · ${llmResult.inputTokens} token masuk · ${llmResult.outputTokens} token keluar · ${llmResult.finishReason ?? "?"}`}
                    </p>
                  )}
                  {llmResult.ok && (
                    <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap break-words font-sans text-[var(--text-primary)]">
                      {llmResult.content || "(jawaban kosong)"}
                    </pre>
                  )}
                  {llmResult.error && (
                    <p className="mt-1 text-xs text-red-600 break-words">
                      {llmResult.error}
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600 break-words">
              {error}
            </p>
          )}

          <div
            className={`pt-4 border-t border-[var(--border-default)] flex flex-col-reverse sm:flex-row gap-3 ${hasVoices || isStt || isLlm ? "sm:justify-between" : "sm:justify-end"}`}
          >
            {isStt && (
              <Button
                type="button"
                variant="outline"
                onClick={handleSttTest}
                disabled={busy || !sttAudio}
                className="flex items-center justify-center gap-2"
              >
                {isTesting ? (
                  <FlaskConical className="h-4 w-4" />
                ) : (
                  <Captions className="h-4 w-4" />
                )}
                {isTesting ? "Mentranskripsi…" : "Uji transkripsi"}
              </Button>
            )}
            {isLlm && (
              <Button
                type="button"
                variant="outline"
                onClick={handleLlmTest}
                disabled={busy}
                className="flex items-center justify-center gap-2"
              >
                {isTesting ? (
                  <FlaskConical className="h-4 w-4" />
                ) : (
                  <MessageSquareText className="h-4 w-4" />
                )}
                {isTesting ? "Menunggu jawaban…" : "Uji prompt"}
              </Button>
            )}
            {hasVoices && (
              <Button
                type="button"
                variant="outline"
                onClick={handleTest}
                disabled={busy}
                className="flex items-center justify-center gap-2"
              >
                {isTesting ? (
                  <FlaskConical className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                {isTesting ? "Menguji…" : "Uji suara"}
              </Button>
            )}
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={busy}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={busy}
                className="flex items-center justify-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSubmitting ? "Menyimpan…" : isEdit ? "Simpan" : "Tambah"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
