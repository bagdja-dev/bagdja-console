"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Captions,
  CheckCircle2,
  Loader2,
  XCircle,
} from "lucide-react";
import AudioRecorderInput from "@/components/AudioRecorderInput";
import { Button } from "@/components/Button";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { Input } from "@/ui/input";
import type { WavRecording } from "@/lib/audio-wav";
import type { AppScope } from "@/lib/console-user-api";
import {
  getAppSttOverview,
  testAppStt,
  type AppSttOverview,
  type AppSttTestResult,
} from "@/lib/aitools-app-api";

/** Rekaman uji di console: WAV 22,05 kHz mono ≈ 2,6 MB per menit, jauh di bawah batas 25 MB. */
const STT_TEST_MAX_SEC = 300;
const LANGUAGE_PATTERN = /^[a-z]{2,3}$/;

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function formatNumber(value: number | null): string {
  return value === null ? "tanpa batas" : value.toLocaleString("id-ID");
}

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Applications › [App] › AI Tools › Speech to Text (AIT-D20): model dan batas diatur platform (read only); pemilik
 * App bisa menguji transkripsi. Audio dan teks tidak disimpan aitools.
 */
export default function AppSttSection({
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
  const [overview, setOverview] = useState<AppSttOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [recording, setRecording] = useState<WavRecording | null>(null);
  const [model, setModel] = useState("");
  const [language, setLanguage] = useState("id");
  const [isTesting, setIsTesting] = useState(false);
  const [result, setResult] = useState<AppSttTestResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setOverview(await getAppSttOverview(scope));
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
    if (!recording) return;
    const lang = language.trim().toLowerCase();
    if (lang && !LANGUAGE_PATTERN.test(lang)) {
      setTestError('Bahasa = kode ISO 639-1, mis. "id" atau "en"');
      return;
    }
    setTestError(null);
    setResult(null);
    setIsTesting(true);
    try {
      setResult(
        await testAppStt(
          scope,
          { model: model || undefined, language: lang || undefined },
          recording.blob,
        ),
      );
      // Pemakaian hari ini ikut bertambah.
      void getAppSttOverview(scope).then(setOverview, () => undefined);
    } catch (error) {
      setTestError(errorText(error));
    } finally {
      setIsTesting(false);
    }
  };

  if (loading) {
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        Memuat Speech to Text…
      </p>
    );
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
        <code className="font-mono text-xs">POST /v1/audio/transcriptions</code>{" "}
        (multipart, kompatibel OpenAI) dengan token App ini. Audio dan teks
        tidak disimpan aitools.
      </p>
      {!overview.configured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Speech to Text belum dikonfigurasi untuk App ini; panggilan API akan
          dijawab 503. Hubungi tim Bagdja.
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
              {overview.models.map((m) => (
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
                    {m.commercial_use === false && (
                      <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                        non-komersial
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {m.owned_by === "bagdja"
                      ? "Engine internal Bagdja"
                      : `Provider ${m.owned_by}`}{" "}
                    · json, text, srt, vtt, verbose_json
                  </p>
                </li>
              ))}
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
                  / {formatNumber(usage.maxPerDay)} detik
                </span>
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Maks. {formatNumber(usage.maxPerRequest)} detik per permintaan ·
                hari {usage.day} (WIB)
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
              <Captions className="h-4 w-4" /> Uji transkripsi
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Rekam atau unggah audio (maks. {STT_TEST_MAX_SEC / 60} menit di
              sini). Ditagih ke App ini sebagai channel console; tidak ada yang
              disimpan.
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
                  label="Bahasa"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  disabled={isTesting}
                  maxLength={3}
                  placeholder="id"
                  helpText="Kode ISO 639-1 (id, en, jv). Kosong = deteksi otomatis."
                />
              </div>
              <AudioRecorderInput
                label="Audio"
                value={recording}
                onChange={(value) => {
                  setRecording(value);
                  setResult(null);
                }}
                disabled={isTesting}
                maxSec={STT_TEST_MAX_SEC}
              />
              <Button
                type="button"
                onClick={() => void handleTest()}
                disabled={isTesting || !recording}
                className="flex w-full items-center justify-center gap-2 sm:w-auto"
              >
                {isTesting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Captions className="h-4 w-4" />
                )}
                {isTesting ? "Mentranskripsi…" : "Transkripsikan"}
              </Button>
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
                  <span className="text-xs font-normal text-[var(--text-secondary)]">
                    {result.model} · bahasa {result.language ?? "?"} ·{" "}
                    {result.units} detik ditagih
                  </span>
                )}
              </div>
              {result.error && (
                <p className="mt-1 text-xs text-red-600 break-words">
                  {result.error}
                </p>
              )}
              {result.ok && (
                <>
                  <p className="mt-2 whitespace-pre-wrap text-[var(--text-primary)]">
                    {result.text || "(tidak ada ucapan terdeteksi)"}
                  </p>
                  {result.segments.length > 0 && (
                    <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto border-t border-[var(--border-default)] pt-2 text-xs">
                      {result.segments.map((segment, index) => (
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
                </>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
