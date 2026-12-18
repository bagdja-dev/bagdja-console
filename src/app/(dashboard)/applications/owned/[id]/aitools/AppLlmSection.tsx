"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/Button";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import { JSON_MODE_INFO } from "@/lib/aitools-configurations-api";
import {
  getAppLlmOverview,
  testAppLlm,
  type AppLlmOverview,
  type AppLlmTestResult,
} from "@/lib/aitools-app-api";

const DEFAULT_PROMPT =
  "Tulis satu ide video pendek 30 detik tentang kehidupan kantor, dua kalimat saja.";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function formatNumber(value: number | null): string {
  return value === null ? "tanpa batas" : value.toLocaleString("id-ID");
}

/**
 * Applications › [App] › AI Tools › LLM (AIT-D21): model dan batas diatur platform (read only); pemilik App bisa
 * mencoba prompt ke tiap model. Prompt dan jawaban tidak disimpan aitools.
 */
export default function AppLlmSection({
  scope,
  canManage,
  cardClass,
  labelClass,
}: {
  scope: AppScope;
  canManage: boolean;
  cardClass: string;
  labelClass: string;
}) {
  const [overview, setOverview] = useState<AppLlmOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [model, setModel] = useState("");
  const [system, setSystem] = useState("");
  const [prompt, setPrompt] = useState("");
  const [json, setJson] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [result, setResult] = useState<AppLlmTestResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setOverview(await getAppLlmOverview(scope));
    } catch (error) {
      setLoadError(errorText(error));
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTest = async () => {
    setTestError(null);
    setResult(null);
    setIsTesting(true);
    try {
      setResult(
        await testAppLlm(scope, {
          ...(model ? { model } : {}),
          ...(system.trim() ? { system: system.trim() } : {}),
          prompt: prompt.trim() || DEFAULT_PROMPT,
          json,
        }),
      );
      // Pemakaian hari ini ikut bertambah.
      void getAppLlmOverview(scope).then(setOverview, () => undefined);
    } catch (error) {
      setTestError(errorText(error));
    } finally {
      setIsTesting(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-[var(--text-secondary)]">Memuat LLM…</p>;
  }
  if (loadError || !overview) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">
          {loadError ?? "Data tidak tersedia"}
        </p>
        <Button variant="outline" onClick={() => void load()}>
          Coba lagi
        </Button>
      </div>
    );
  }

  const usage = overview.usage;
  const modelOptions: FancySelectOption[] = [
    { value: "", label: "Model default App" },
    ...overview.models.map((m) => ({
      value: m.id,
      label: m.id,
      description: m.available ? undefined : "belum tersedia",
    })),
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">
        Model dan batas diatur platform Bagdja. Panggil{" "}
        <code className="font-mono text-xs">POST /v1/chat/completions</code>{" "}
        (kompatibel OpenAI, tanpa streaming/tools) dengan token App ini dan
        pilih model lewat <code className="font-mono text-xs">model</code>.
        Prompt dan jawaban tidak disimpan aitools, jadi kirim seluruh percakapan
        tiap kali.
      </p>
      {!overview.configured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          LLM belum dikonfigurasi untuk App ini; panggilan API akan dijawab 503.
          Hubungi tim Bagdja.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className={`${cardClass} lg:col-span-2`}>
          <p className={labelClass}>Model yang bisa dipakai</p>
          {overview.models.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Belum ada model.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--border-default)]">
              {overview.models.map((m) => {
                const mode = m.json_mode ?? "json_schema";
                return (
                  <li key={m.id} className="py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm text-[var(--text-primary)] break-all">
                        {m.id}
                      </span>
                      {m.is_default && (
                        <span className="rounded border border-[var(--action-primary)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--action-primary)]">
                          default
                        </span>
                      )}
                      {m.available ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle2 className="h-3 w-3" /> tersedia
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--text-secondary)]">
                          belum tersedia
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Provider {m.owned_by} · {JSON_MODE_INFO[mode].label}:{" "}
                      {JSON_MODE_INFO[mode].description}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={cardClass}>
          <p className={labelClass}>Pemakaian hari ini</p>
          {usage ? (
            <div className="mt-2 space-y-1 text-sm text-[var(--text-primary)]">
              <p className="text-2xl font-semibold">
                {usage.used.toLocaleString("id-ID")}
                <span className="ml-1 text-sm font-normal text-[var(--text-secondary)]">
                  / {formatNumber(usage.maxPerDay)} token
                </span>
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Token masuk + keluar · maks. {formatNumber(usage.maxPerRequest)}{" "}
                token jawaban per permintaan · hari {usage.day} (WIB)
              </p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--text-secondary)]">—</p>
          )}
        </section>
      </div>

      {overview.configured && (
        <section className={`${cardClass} space-y-4`}>
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <MessageSquareText className="h-4 w-4" /> Uji prompt
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Bandingkan gaya tiap model dengan prompt yang sama (maks. 500
              token jawaban). Ditagih ke App ini sebagai channel console; tidak
              ada yang disimpan.
            </p>
          </div>

          {canManage ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FancySelect
                  label="Model"
                  value={model}
                  onChange={(value) => setModel(value)}
                  disabled={isTesting}
                  options={modelOptions}
                />
                <Input
                  label="System (opsional)"
                  value={system}
                  onChange={(e) => setSystem(e.target.value)}
                  disabled={isTesting}
                  maxLength={2000}
                  placeholder="Kamu penulis naskah komedi kantor."
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="app-llm-prompt"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Prompt
                </label>
                <textarea
                  id="app-llm-prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={isTesting}
                  rows={3}
                  maxLength={4000}
                  placeholder={DEFAULT_PROMPT}
                  className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]"
                />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={json}
                    disabled={isTesting}
                    onChange={(e) => setJson(e.target.checked)}
                    className="h-4 w-4 accent-[var(--action-primary)]"
                  />
                  Minta JSON
                </label>
                <Button
                  type="button"
                  onClick={() => void handleTest()}
                  disabled={isTesting}
                  className="flex w-full items-center justify-center gap-2 sm:w-auto"
                >
                  {isTesting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquareText className="h-4 w-4" />
                  )}
                  {isTesting ? "Menunggu jawaban…" : "Kirim prompt"}
                </Button>
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Perlu izin aitools.settings.manage untuk menguji.
            </p>
          )}

          {testError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600 break-words">
              {testError}
            </p>
          )}

          {result && (
            <div
              className={`rounded-lg border p-3 text-sm ${result.ok ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"}`}
            >
              <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--text-primary)]">
                {result.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600" />
                )}
                {result.ok ? "Berhasil" : "Gagal"} · {result.latencyMs} ms
                {result.ok && (
                  <span className="text-xs font-normal text-[var(--text-secondary)] break-all">
                    {result.model} · {result.inputTokens} token masuk ·{" "}
                    {result.outputTokens} token keluar ·{" "}
                    {result.finishReason ?? "?"}
                  </span>
                )}
              </div>
              {result.error && (
                <p className="mt-1 text-xs text-red-600 break-words">
                  {result.error}
                </p>
              )}
              {result.ok && (
                <pre className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap break-words font-sans text-[var(--text-primary)]">
                  {result.content || "(jawaban kosong)"}
                </pre>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
