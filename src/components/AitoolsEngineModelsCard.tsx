"use client";

import { useCallback, useEffect, useState } from "react";
import { Cpu, RefreshCw } from "lucide-react";
import {
  getAitoolsEngineModels,
  type AitoolsEngineCatalog,
} from "@/lib/aitools-configurations-api";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

const STATE_LABEL: Record<string, { text: string; className: string }> = {
  ready: { text: "siap", className: "text-green-600" },
  pending: { text: "mengunduh / memeriksa", className: "text-amber-600" },
  failed: { text: "gagal", className: "text-red-600" },
};

/**
 * Infrastructure › AI Tools Config: model engine ONNX internal yang tersedia (fase A3), supaya admin tahu id `onnx/…`
 * yang bisa dimasukkan ke konfigurasi dan apakah engine sehat.
 */
export default function AitoolsEngineModelsCard() {
  const [catalog, setCatalog] = useState<AitoolsEngineCatalog | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setCatalog(await getAitoolsEngineModels());
    } catch (e) {
      setError(errorText(e));
      setCatalog(null);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const status = !catalog
    ? null
    : !catalog.configured
      ? {
          text: "engine belum diatur di gateway",
          className: "text-[var(--text-secondary)]",
        }
      : catalog.reachable
        ? { text: "engine terhubung", className: "text-green-600" }
        : { text: "engine tidak bisa dihubungi", className: "text-red-600" };

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
            <Cpu className="h-4 w-4" /> Model engine (ONNX lokal)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Model yang dijalankan engine aitools sendiri. Tambahkan sebagai
            baris model (provider Internal) di level yang boleh memakainya.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${busy ? "animate-spin" : ""}`} /> Muat
          ulang
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {status && (
        <p className={`mt-3 text-xs font-medium ${status.className}`}>
          ● {status.text}
          {catalog?.error && (
            <span className="ml-1 font-normal text-[var(--text-secondary)]">
              — {catalog.error}
            </span>
          )}
        </p>
      )}

      {catalog && catalog.reachable && catalog.models.length === 0 && (
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Engine tidak menawarkan model. Model non-komersial hanya muncul bila
          ENGINE_ALLOW_NONCOMMERCIAL=true.
        </p>
      )}

      {catalog && catalog.models.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--border-default)]">
          {catalog.models.map((model) => {
            const state = STATE_LABEL[model.state ?? ""] ?? {
              text: model.available ? "siap" : "belum siap",
              className: model.available
                ? "text-green-600"
                : "text-[var(--text-secondary)]",
            };
            return (
              <li key={model.modelId} className="py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-[var(--text-primary)] break-all">
                    {model.modelId}
                  </span>
                  <span className="text-[10px] uppercase text-[var(--text-secondary)]">
                    {model.capability}
                  </span>
                  <span className={`text-xs ${state.className}`}>
                    {state.text}
                  </span>
                  {model.loaded && (
                    <span className="text-xs text-[var(--text-secondary)]">
                      · di memori
                    </span>
                  )}
                  {!model.commercialUse && (
                    <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                      non-komersial
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)] break-words">
                  {model.capability === "vc"
                    ? "Karakter suara didaftarkan tiap App (Applications › App › AI Tools)"
                    : model.capability === "stt"
                      ? "Rekaman (wav, mp3, m4a, ogg, webm) → teks + timestamp, 99 bahasa"
                      : `Suara: ${model.voices.join(", ")} (default ${model.defaultVoice})`}{" "}
                  ·{" "}
                  {model.capability === "stt"
                    ? "input"
                    : `format ${model.formats.join(", ")}`}{" "}
                  · {(model.sampleRate / 1000).toLocaleString("id-ID")} kHz ·
                  lisensi {model.license}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
