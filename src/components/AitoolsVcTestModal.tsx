"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Wand2, X, XCircle } from "lucide-react";
import { Button } from "@/ui/button";
import AudioRecorderInput from "@/components/AudioRecorderInput";
import type { WavRecording } from "@/lib/audio-wav";
import {
  VC_MAX_RECORDING_SEC,
  type SpeechTestResult,
} from "@/lib/aitools-configurations-api";

/** Karakter yang diuji dan cara mengonversinya (endpoint infra atau pemilik App). */
export interface VcTestSubject {
  /** Nama tampilan karakter. */
  title: string;
  /** Baris kecil di bawah judul, mis. level · model · voice. */
  subtitle: string;
  convert: (recording: Blob) => Promise<SpeechTestResult>;
}

interface AitoolsVcTestModalProps {
  /** null = modal tertutup. */
  subject: VcTestSubject | null;
  onClose: () => void;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/** Uji konversi satu karakter: rekam dialog sendiri, dengarkan dengan suara karakter. Tidak menyimpan apa pun. */
export default function AitoolsVcTestModal({
  subject,
  onClose,
}: AitoolsVcTestModalProps) {
  const [source, setSource] = useState<WavRecording | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [result, setResult] = useState<SpeechTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSource(null);
    setResult(null);
    setError(null);
  }, [subject]);

  if (!subject) return null;

  const handleTest = async () => {
    if (!source) return;
    setError(null);
    setResult(null);
    setIsTesting(true);
    try {
      setResult(await subject.convert(source.blob));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] w-full max-w-xl max-h-[92vh] overflow-y-auto m-2 sm:m-4">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)] break-words">
              Uji konversi: {subject.title}
            </h2>
            <p className="font-mono text-xs text-[var(--text-secondary)] break-all">
              {subject.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-[var(--bg-hover)] rounded transition-colors"
            disabled={isTesting}
          >
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Rekam dialog dengan suaramu sendiri dan emosi yang diinginkan (maks.{" "}
            {VC_MAX_RECORDING_SEC} detik). Kata dan emosimu tetap, suaranya jadi
            suara {subject.title}. Pemakaian tercatat sebagai channel console.
          </p>
          <AudioRecorderInput
            label="Rekaman Anda"
            value={source}
            onChange={(recording) => {
              setSource(recording);
              setResult(null);
            }}
            disabled={isTesting}
            maxSec={VC_MAX_RECORDING_SEC}
          />
          <Button
            type="button"
            onClick={handleTest}
            disabled={isTesting || !source}
            className="flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            {isTesting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            {isTesting ? "Mengonversi…" : "Konversi"}
          </Button>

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
              {result.ok && result.audioBase64 && (
                <audio
                  className="mt-2 w-full"
                  controls
                  autoPlay
                  src={`data:${result.contentType ?? "audio/wav"};base64,${result.audioBase64}`}
                />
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

          <div className="pt-4 border-t border-[var(--border-default)] flex justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isTesting}
            >
              Tutup
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
