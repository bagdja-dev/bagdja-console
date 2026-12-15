"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FlaskConical, Save, X, XCircle } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";
import {
  LLM_PROVIDER_PRESETS,
  REQUIRED_EMBED_DIMENSIONS,
  testLlmConfiguration,
  type ChatSectionInput,
  type EmbedSectionInput,
  type LlmConfiguration,
  type LlmProvider,
  type LlmTestResult,
} from "@/lib/llm-configurations-api";

/** Which tab of Knowledge Config the modal edits: one section of an llm_configuration row. */
export type KnowledgeModelSection = "chat" | "embed";

export const SECTION_TITLE: Record<KnowledgeModelSection, string> = {
  chat: "LLM Model",
  embed: "Embedding Model",
};

const DEFAULT_OPTION: FancySelectOption = {
  value: "default",
  label: "Default",
  description:
    "Berlaku untuk semua organisasi / App kecuali ada baris yang lebih spesifik",
};

const PROVIDER_OPTIONS: FancySelectOption[] = (
  Object.keys(LLM_PROVIDER_PRESETS) as LlmProvider[]
).map((value) => ({
  value,
  label: LLM_PROVIDER_PRESETS[value].label,
  description: LLM_PROVIDER_PRESETS[value].description,
}));

type ChatForm = {
  provider: LlmProvider;
  baseUrl: string;
  apiKey: string;
  clearApiKey: boolean;
  model: string;
  maxTokens: string;
  extraBody: string;
  supportsTools: boolean;
};

type EmbedForm = {
  provider: LlmProvider;
  baseUrl: string;
  apiKey: string;
  clearApiKey: boolean;
  model: string;
  inputType: boolean;
  batchSize: string;
  truncate: boolean;
};

const EMPTY_CHAT: ChatForm = {
  provider: "nvidia",
  baseUrl: LLM_PROVIDER_PRESETS.nvidia.baseUrl,
  apiKey: "",
  clearApiKey: false,
  model: "",
  maxTokens: "",
  extraBody: "",
  supportsTools: false,
};

const EMPTY_EMBED: EmbedForm = {
  provider: "nvidia",
  baseUrl: LLM_PROVIDER_PRESETS.nvidia.baseUrl,
  apiKey: "",
  clearApiKey: false,
  model: "",
  inputType: true,
  batchSize: "",
  truncate: false,
};

export type KnowledgeModelSubmit = {
  mode: "create" | "edit";
  section: KnowledgeModelSection;
  orgId: string;
  appId: string;
  label: string | null;
  isActive: boolean;
  /** Undefined in edit mode when the section form was not touched (label/status change only). */
  chat?: ChatSectionInput;
  embed?: EmbedSectionInput;
};

interface KnowledgeModelModalProps {
  isOpen: boolean;
  section: KnowledgeModelSection;
  mode: "create" | "edit";
  configuration: LlmConfiguration | null;
  onClose: () => void;
  onSubmit: (submit: KnowledgeModelSubmit) => Promise<void>;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function toChatInput(form: ChatForm): ChatSectionInput {
  const extraBody = form.extraBody.trim()
    ? (JSON.parse(form.extraBody) as Record<string, unknown>)
    : undefined;
  if (
    extraBody !== undefined &&
    (typeof extraBody !== "object" ||
      Array.isArray(extraBody) ||
      extraBody === null)
  ) {
    throw new Error("Extra body harus objek JSON");
  }
  return {
    provider: form.provider,
    baseUrl: form.baseUrl.trim(),
    model: form.model.trim(),
    ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
    ...(form.clearApiKey ? { clearApiKey: true } : {}),
    ...(form.maxTokens.trim() ? { maxTokens: Number(form.maxTokens) } : {}),
    ...(extraBody ? { extraBody } : {}),
    supportsTools: form.supportsTools,
  };
}

function toEmbedInput(form: EmbedForm): EmbedSectionInput {
  return {
    provider: form.provider,
    baseUrl: form.baseUrl.trim(),
    model: form.model.trim(),
    dimensions: REQUIRED_EMBED_DIMENSIONS,
    inputType: form.inputType,
    truncate: form.truncate,
    ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
    ...(form.clearApiKey ? { clearApiKey: true } : {}),
    ...(form.batchSize.trim() ? { batchSize: Number(form.batchSize) } : {}),
  };
}

function chatFormOf(row: LlmConfiguration | null): ChatForm {
  const c = row?.chat;
  if (!c) return EMPTY_CHAT;
  return {
    provider: c.provider,
    baseUrl: c.baseUrl,
    apiKey: "",
    clearApiKey: false,
    model: c.model,
    maxTokens: c.maxTokens ? String(c.maxTokens) : "",
    extraBody: c.extraBody ? JSON.stringify(c.extraBody, null, 2) : "",
    supportsTools: c.supportsTools ?? false,
  };
}

function embedFormOf(row: LlmConfiguration | null): EmbedForm {
  const e = row?.embed;
  if (!e) return EMPTY_EMBED;
  return {
    provider: e.provider,
    baseUrl: e.baseUrl,
    apiKey: "",
    clearApiKey: false,
    model: e.model,
    inputType: e.inputType,
    batchSize: String(e.batchSize),
    truncate: e.truncate,
  };
}

function storedKeyText(
  apiKeySet?: boolean,
  last4?: string | null,
): string | null {
  return apiKeySet ? `tersimpan (…${last4 ?? "••••"})` : null;
}

export default function KnowledgeModelModal({
  isOpen,
  section,
  mode,
  configuration,
  onClose,
  onSubmit,
}: KnowledgeModelModalProps) {
  const [orgId, setOrgId] = useState("default");
  const [appId, setAppId] = useState("default");
  const [label, setLabel] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [chat, setChat] = useState<ChatForm>(EMPTY_CHAT);
  const [embed, setEmbed] = useState<EmbedForm>(EMPTY_EMBED);
  const [initialForm, setInitialForm] = useState("");
  const [orgOptions, setOrgOptions] = useState<FancySelectOption[]>([
    DEFAULT_OPTION,
  ]);
  const [appOptions, setAppOptions] = useState<FancySelectOption[]>([
    DEFAULT_OPTION,
  ]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [appsLoading, setAppsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<LlmTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isDefaultRow = orgId === "default" && appId === "default";
  const isEdit = mode === "edit";

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setTestResult(null);
    const row = isEdit ? configuration : null;
    setOrgId(row?.orgId ?? "default");
    setAppId(row?.appId ?? "default");
    setLabel(row?.label ?? "");
    setIsActive(row?.isActive ?? true);
    const chatForm = chatFormOf(row);
    const embedForm = embedFormOf(row);
    setChat(chatForm);
    setEmbed(embedForm);
    setInitialForm(JSON.stringify(section === "chat" ? chatForm : embedForm));
  }, [isOpen, configuration, isEdit, section]);

  useEffect(() => {
    if (!isOpen || isEdit) return;
    let cancelled = false;
    setOrgsLoading(true);
    getAllOrganizations()
      .then((orgs) => {
        if (!cancelled) {
          setOrgOptions([
            DEFAULT_OPTION,
            ...orgs.map((o) => ({
              value: o.orgId,
              label: o.name,
              description: o.orgId,
            })),
          ]);
        }
      })
      .catch(() => !cancelled && setOrgOptions([DEFAULT_OPTION]))
      .finally(() => !cancelled && setOrgsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit]);

  useEffect(() => {
    if (!isOpen || isEdit) return;
    if (orgId === "default") {
      setAppOptions([DEFAULT_OPTION]);
      return;
    }
    let cancelled = false;
    setAppsLoading(true);
    getAppsByOrgSlug(orgId)
      .then((apps) => {
        if (!cancelled) {
          setAppOptions([
            { ...DEFAULT_OPTION, description: "Semua App di organisasi ini" },
            ...apps.map((a) => ({
              value: a.appId,
              label: a.appName,
              description: a.appId,
            })),
          ]);
        }
      })
      .catch(() => !cancelled && setAppOptions([DEFAULT_OPTION]))
      .finally(() => !cancelled && setAppsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit, orgId]);

  const sectionInput = (): {
    chat?: ChatSectionInput;
    embed?: EmbedSectionInput;
  } =>
    section === "chat"
      ? { chat: toChatInput(chat) }
      : { embed: toEmbedInput(embed) };

  const handleTest = async () => {
    setError(null);
    setTestResult(null);
    setIsTesting(true);
    try {
      setTestResult(
        await testLlmConfiguration({ orgId, appId, ...sectionInput() }),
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
      const changed =
        !isEdit ||
        JSON.stringify(section === "chat" ? chat : embed) !== initialForm;
      await onSubmit({
        mode,
        section,
        orgId,
        appId,
        label: label.trim() || null,
        isActive,
        // An untouched embedding is not sent, so saving a label does not re-run the 768-dimension test.
        ...(changed ? sectionInput() : {}),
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
  const result = testResult?.[section] ?? null;
  const fieldsClass = "grid grid-cols-1 md:grid-cols-2 gap-4";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] w-full max-w-3xl max-h-[92vh] overflow-y-auto m-2 sm:m-4">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
            {isEdit ? "Ubah" : "Tambah"} {SECTION_TITLE[section]}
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
            <Input
              label="Label level (opsional)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              disabled={busy}
              placeholder="mis. NVIDIA Nemotron"
              helpText="Dipakai bersama tab LLM & Embedding"
            />
            <FancySelect
              label="Status level"
              value={isActive ? "true" : "false"}
              onChange={(value) => setIsActive(value === "true")}
              disabled={busy || isDefaultRow}
              options={[
                {
                  value: "true",
                  label: "Aktif",
                  description: "Berlaku untuk LLM & Embedding level ini",
                },
                {
                  value: "false",
                  label: "Nonaktif",
                  description: "Level dilewati saat resolusi (kedua model)",
                },
              ]}
            />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Urutan resolusi: <span className="font-mono">(org, app)</span> →{" "}
            <span className="font-mono">(org, default)</span> →{" "}
            <span className="font-mono">(default, default)</span>. Level tanpa{" "}
            {SECTION_TITLE[section]} mewarisi dari level berikutnya.
          </p>

          {section === "chat" ? (
            <section className="rounded-lg border border-[var(--border-default)] p-4">
              <div className={fieldsClass}>
                <FancySelect
                  label="Provider"
                  value={chat.provider}
                  onChange={(value) => {
                    const provider = value as LlmProvider;
                    setChat((prev) => ({
                      ...prev,
                      provider,
                      baseUrl:
                        LLM_PROVIDER_PRESETS[provider].baseUrl || prev.baseUrl,
                    }));
                  }}
                  disabled={busy}
                  options={PROVIDER_OPTIONS}
                />
                <Input
                  label="Base URL"
                  value={chat.baseUrl}
                  onChange={(e) =>
                    setChat((p) => ({ ...p, baseUrl: e.target.value }))
                  }
                  disabled={busy}
                  required
                />
                <Input
                  label="Model"
                  value={chat.model}
                  onChange={(e) =>
                    setChat((p) => ({ ...p, model: e.target.value }))
                  }
                  disabled={busy}
                  required
                  placeholder="nvidia/nemotron-3.5-lightning-30b-a3b"
                />
                <ApiKeyField
                  value={chat.apiKey}
                  clear={chat.clearApiKey}
                  stored={
                    isEdit
                      ? storedKeyText(
                          configuration?.chat?.apiKeySet,
                          configuration?.chat?.apiKeyLast4,
                        )
                      : null
                  }
                  emptyHint="Kosong untuk Ollama"
                  disabled={busy}
                  onChange={(apiKey, clearApiKey) =>
                    setChat((p) => ({ ...p, apiKey, clearApiKey }))
                  }
                />
                <Input
                  label="Max tokens (opsional)"
                  type="number"
                  min={1}
                  value={chat.maxTokens}
                  onChange={(e) =>
                    setChat((p) => ({ ...p, maxTokens: e.target.value }))
                  }
                  disabled={busy}
                  placeholder="1024"
                />
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">
                    Extra body (JSON, opsional)
                  </label>
                  <textarea
                    value={chat.extraBody}
                    onChange={(e) =>
                      setChat((p) => ({ ...p, extraBody: e.target.value }))
                    }
                    disabled={busy}
                    rows={3}
                    placeholder='{"chat_template_kwargs":{"enable_thinking":false}}'
                    className="w-full px-4 py-2 border rounded-lg font-mono text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-default)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]"
                  />
                </div>
                <label className="md:col-span-2 flex items-start gap-2 text-sm text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={chat.supportsTools}
                    onChange={(e) =>
                      setChat((p) => ({ ...p, supportsTools: e.target.checked }))
                    }
                    disabled={busy}
                    className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
                  />
                  <span>
                    Model mendukung tools (function calling)
                    <span className="block text-xs text-[var(--text-secondary)]">
                      Wajib untuk Integrasi API. Tanpa centang ini, koleksi API
                      yang dipilih diabaikan dan jawaban hanya dari dokumen.
                    </span>
                  </span>
                </label>
              </div>
            </section>
          ) : (
            <section className="rounded-lg border border-[var(--border-default)] p-4 space-y-4">
              <div className={fieldsClass}>
                <FancySelect
                  label="Provider"
                  value={embed.provider}
                  onChange={(value) => {
                    const provider = value as LlmProvider;
                    setEmbed((prev) => ({
                      ...prev,
                      provider,
                      baseUrl:
                        LLM_PROVIDER_PRESETS[provider].baseUrl || prev.baseUrl,
                    }));
                  }}
                  disabled={busy}
                  options={PROVIDER_OPTIONS}
                />
                <Input
                  label="Base URL"
                  value={embed.baseUrl}
                  onChange={(e) =>
                    setEmbed((p) => ({ ...p, baseUrl: e.target.value }))
                  }
                  disabled={busy}
                  required
                />
                <Input
                  label="Model"
                  value={embed.model}
                  onChange={(e) =>
                    setEmbed((p) => ({ ...p, model: e.target.value }))
                  }
                  disabled={busy}
                  required
                  placeholder="nvidia/nemotron-3.5-embed-1b"
                />
                <ApiKeyField
                  value={embed.apiKey}
                  clear={embed.clearApiKey}
                  stored={
                    isEdit
                      ? storedKeyText(
                          configuration?.embed?.apiKeySet,
                          configuration?.embed?.apiKeyLast4,
                        )
                      : null
                  }
                  emptyHint="Kosong = pakai key LLM (host sama)"
                  disabled={busy}
                  onChange={(apiKey, clearApiKey) =>
                    setEmbed((p) => ({ ...p, apiKey, clearApiKey }))
                  }
                />
                <Input
                  label="Dimensi"
                  value={String(REQUIRED_EMBED_DIMENSIONS)}
                  disabled
                  helpText="Tetap 768 (kolom vector(768))"
                />
                <Input
                  label="Batch size (opsional)"
                  type="number"
                  min={1}
                  max={256}
                  value={embed.batchSize}
                  onChange={(e) =>
                    setEmbed((p) => ({ ...p, batchSize: e.target.value }))
                  }
                  disabled={busy}
                  placeholder="32"
                />
                <label className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={embed.inputType}
                    disabled={busy}
                    onChange={(e) =>
                      setEmbed((p) => ({ ...p, inputType: e.target.checked }))
                    }
                  />
                  <span>
                    Kirim <span className="font-mono">input_type</span>{" "}
                    passage/query
                    <span className="block text-xs text-[var(--text-secondary)]">
                      Untuk model asimetris (NVIDIA)
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={embed.truncate}
                    disabled={busy}
                    onChange={(e) =>
                      setEmbed((p) => ({ ...p, truncate: e.target.checked }))
                    }
                  />
                  <span>
                    Potong ke 768 (Matryoshka)
                    <span className="block text-xs text-[var(--text-secondary)]">
                      Untuk model berdimensi lebih besar yang dilatih MRL, mis.
                      Qwen3-Embedding
                    </span>
                  </span>
                </label>
              </div>
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-[var(--text-primary)]">
                Menyimpan menjalankan uji embedding sungguhan dan hanya disimpan
                bila hasilnya 768 dimensi. Mengganti model embedding membuat
                dokumen App terkait perlu di-reindex; sampai selesai, dokumen
                lama tidak ikut dicari.
              </p>
            </section>
          )}

          {result && (
            <div
              className={`rounded-lg border p-3 text-sm ${result.ok ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"}`}
            >
              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                {result.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600" />
                )}
                {result.ok ? "Berhasil" : "Gagal"} · {result.latencyMs} ms
              </div>
              <p className="mt-1 font-mono text-xs text-[var(--text-secondary)] break-all">
                {result.model}
              </p>
              {"dimensions" in result && result.dimensions !== null && (
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Dimensi: {result.dimensions}
                </p>
              )}
              {"sample" in result && result.sample && (
                <p className="mt-1 text-xs text-[var(--text-secondary)] break-words">
                  Balasan: {result.sample}
                </p>
              )}
              {result.error && (
                <p className="mt-1 text-xs text-red-600 break-words">
                  {result.error}
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600 break-words">
              {error}
            </p>
          )}

          <div className="pt-4 border-t border-[var(--border-default)] flex flex-col-reverse sm:flex-row sm:justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleTest}
              disabled={busy}
              className="flex items-center justify-center gap-2"
            >
              <FlaskConical className="h-4 w-4" />
              {isTesting ? "Menguji…" : "Uji koneksi"}
            </Button>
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

function ApiKeyField({
  value,
  clear,
  stored,
  emptyHint,
  disabled,
  onChange,
}: {
  value: string;
  clear: boolean;
  stored: string | null;
  emptyHint: string;
  disabled: boolean;
  onChange: (apiKey: string, clearApiKey: boolean) => void;
}) {
  return (
    <div className="space-y-2">
      <Input
        label="API key"
        type="password"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value, false)}
        disabled={disabled || clear}
        placeholder={stored ? `Kosongkan = ${stored}` : emptyHint}
      />
      {stored && (
        <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={clear}
            disabled={disabled}
            onChange={(e) => onChange("", e.target.checked)}
          />
          Hapus API key tersimpan
        </label>
      )}
    </div>
  );
}
