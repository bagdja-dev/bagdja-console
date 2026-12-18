"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, Trash2, Upload } from "lucide-react";
import { Button } from "@/ui/button";
import { toWav, type WavRecording } from "@/lib/audio-wav";

interface AudioRecorderInputProps {
  label: string;
  description?: string;
  value: WavRecording | null;
  onChange: (recording: WavRecording | null) => void;
  disabled?: boolean;
  /** Rekaman berhenti otomatis / file ditolak di atas ini. */
  maxSec: number;
}

function formatSeconds(value: number): string {
  const total = Math.round(value);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Rekam dari mikrofon atau unggah file audio; hasilnya selalu WAV PCM mono (lib/audio-wav). */
export default function AudioRecorderInput({
  label,
  description,
  value,
  onChange,
  disabled = false,
  maxSec,
}: AudioRecorderInputProps) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(value.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const releaseMic = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  // Modal ditutup saat merekam: buang rekaman dan lepaskan mikrofon.
  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state === "recording") recorder.stop();
      }
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  const accept = async (source: Blob) => {
    setProcessing(true);
    try {
      const wav = await toWav(source);
      if (wav.durationSec > maxSec + 0.5) {
        throw new Error(
          `Audio ${formatSeconds(wav.durationSec)}; maksimal ${formatSeconds(maxSec)}`,
        );
      }
      if (wav.durationSec < 0.5) throw new Error("Audio terlalu pendek");
      onChange(wav);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Audio tidak bisa dipakai");
    } finally {
      setProcessing(false);
    }
  };

  const start = async () => {
    setError(null);
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Browser ini tidak bisa merekam; unggah file saja");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        releaseMic();
        setRecording(false);
        void accept(new Blob(chunks, { type: recorder.mimeType }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setElapsed(0);
      const started = Date.now();
      timerRef.current = setInterval(() => {
        const seconds = (Date.now() - started) / 1000;
        setElapsed(seconds);
        if (seconds >= maxSec && recorder.state === "recording")
          recorder.stop();
      }, 200);
    } catch {
      releaseMic();
      setError("Mikrofon tidak bisa dipakai (izin ditolak atau tidak ada)");
    }
  };

  const stop = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  const pickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    void accept(file);
  };

  const busy = disabled || processing;

  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {label}
        </p>
        {description && (
          <p className="text-xs text-[var(--text-secondary)]">{description}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {recording ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={stop}
            className="flex items-center gap-2 border-red-500/40 text-red-600"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Stop · {formatSeconds(elapsed)} / {formatSeconds(maxSec)}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={start}
            disabled={busy}
            className="flex items-center gap-2"
          >
            <Mic className="h-3.5 w-3.5" />
            {value ? "Rekam ulang" : "Rekam"}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={busy || recording}
          className="flex items-center gap-2"
        >
          <Upload className="h-3.5 w-3.5" />
          Unggah file
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={pickFile}
        />
        {processing && (
          <span className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memproses audio…
          </span>
        )}
        {value && !recording && !processing && (
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-500"
            title="Buang audio"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
      {previewUrl && value && !recording && (
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
          <audio className="w-full sm:max-w-sm" controls src={previewUrl} />
          <span className="text-xs text-[var(--text-secondary)]">
            {formatSeconds(value.durationSec)}
          </span>
        </div>
      )}
      {error && <p className="text-xs text-red-600 break-words">{error}</p>}
    </div>
  );
}
