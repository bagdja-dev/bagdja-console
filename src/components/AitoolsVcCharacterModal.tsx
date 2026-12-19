"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import AudioRecorderInput from "@/components/AudioRecorderInput";
import type { WavRecording } from "@/lib/audio-wav";
import { VC_TARGET_NAME_PATTERN } from "@/lib/aitools-configurations-api";

/** Contoh suara: cukup 10–30 detik satu orang bicara, tanpa musik (ENGINE_MAX_REFERENCE_SEC). */
const REFERENCE_MAX_SEC = 60;

/** Isi form tambah karakter; contoh suaranya dikirim terpisah sebagai WAV. */
export interface VcCharacterInput {
  modelId: string;
  name: string;
  label: string | null;
  makeDefault: boolean;
}

/** Model VC yang diberikan platform ke App. */
export interface VcModelChoice {
  modelId: string;
  description?: string;
  isDefault?: boolean;
}

/** Karakter yang diedit (mode edit): model tetap, contoh suara opsional. */
export interface VcCharacterEditing {
  name: string;
  label: string | null;
  modelId: string;
  isDefault: boolean;
}

interface AitoolsVcCharacterModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * Membuat sidik suara lalu menyimpan karakter; error dilempar agar tampil di form. Mode edit: reference null =
   * suara tetap (hanya nama/default yang berubah).
   */
  onSubmit: (input: VcCharacterInput, reference: Blob | null) => Promise<void>;
  /** Isi = mode edit karakter ini. */
  editing?: VcCharacterEditing | null;
  /** Model yang boleh dipilih: model VC yang diberikan platform ke App ini. */
  models: VcModelChoice[];
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/** "Bos Galak" → "bos-galak": nama karakter yang dikirim App sebagai voice. */
function slugOf(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/**
 * Pemilik App menambah satu karakter suara (AIT-D19): model, nama, dan contoh suaranya. Yang disimpan hanya sidik
 * suara (embedding); uji konversi ada di tombol tiap baris daftar karakter.
 */
export default function AitoolsVcCharacterModal({
  isOpen,
  onClose,
  onSubmit,
  models,
  editing = null,
}: AitoolsVcCharacterModalProps) {
  const [modelId, setModelId] = useState("");
  const [label, setLabel] = useState("");
  const [name, setName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [reference, setReference] = useState<WavRecording | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLabel(editing?.label ?? "");
    setName(editing?.name ?? "");
    setMakeDefault(editing?.isDefault ?? false);
    setReference(null);
    setError(null);
    if (editing) setModelId(editing.modelId);
  }, [isOpen, editing]);

  // Pilih model default App bila pilihan sekarang tidak ada di daftar (mode tambah saja).
  const fallbackModel =
    !editing && !models.some((m) => m.modelId === modelId)
      ? ((models.find((m) => m.isDefault) ?? models[0])?.modelId ?? "")
      : null;
  useEffect(() => {
    if (isOpen && fallbackModel !== null) setModelId(fallbackModel);
  }, [isOpen, fallbackModel]);

  const modelOptions: FancySelectOption[] = (
    editing && !models.some((m) => m.modelId === editing.modelId)
      ? [
          ...models,
          {
            modelId: editing.modelId,
            description: "tidak lagi diberikan ke App",
          },
        ]
      : models
  ).map((m) => ({
    value: m.modelId,
    label: m.modelId,
    description: m.description,
  }));

  const nameProblem = (() => {
    const value = name.trim();
    if (!value) return "Isi nama karakter";
    if (!VC_TARGET_NAME_PATTERN.test(value))
      return "Nama: huruf, angka, titik, _ atau -, tanpa spasi";
    return null;
  })();

  const renamed = Boolean(editing && name.trim() !== editing.name);
  const changed =
    !editing ||
    renamed ||
    (label.trim() || null) !== editing.label ||
    (makeDefault && !editing.isDefault) ||
    Boolean(reference);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if ((!editing && !reference) || nameProblem || !modelId || !changed) return;
    setError(null);
    setIsSaving(true);
    try {
      await onSubmit(
        {
          modelId,
          name: name.trim(),
          label: label.trim() || null,
          makeDefault,
        },
        reference?.blob ?? null,
      );
      onClose();
    } catch (e) {
      setError(`Karakter gagal disimpan: ${errorText(e)}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const fieldsClass = "grid grid-cols-1 md:grid-cols-2 gap-4";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] w-full max-w-2xl max-h-[92vh] overflow-y-auto m-2 sm:m-4">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
            {editing ? "Edit karakter suara" : "Tambah karakter suara"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-[var(--bg-hover)] rounded transition-colors"
            disabled={isSaving}
          >
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <FancySelect
            label="Model"
            value={modelId}
            onChange={setModelId}
            disabled={isSaving || modelOptions.length === 0 || Boolean(editing)}
            options={modelOptions}
            placeholder={
              models.length === 0 ? "Belum ada model VC" : "Pilih model"
            }
            helpText={
              editing
                ? "Model tidak bisa diganti: sidik suara terikat ke model yang membuatnya. Untuk model lain, tambah karakter baru."
                : "Model VC yang diberikan platform ke App ini. Karakter terikat ke model yang membuatnya."
            }
          />

          <div className={fieldsClass}>
            <Input
              label="Nama tampilan"
              value={label}
              onChange={(e) => {
                const next = e.target.value;
                if (!editing && (!name || name === slugOf(label)))
                  setName(slugOf(next));
                setLabel(next);
              }}
              disabled={isSaving}
              placeholder="mis. Bos galak"
            />
            <Input
              label="Nama (voice)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
              placeholder="bos-galak"
              error={name ? (nameProblem ?? undefined) : undefined}
              helpText="Dikirim App sebagai voice"
            />
          </div>

          {renamed && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700">
              Nama diganti: App yang masih mengirim voice=
              <code className="font-mono">{editing?.name}</code> akan mendapat
              VOICE_NOT_AVAILABLE sampai diperbarui ke nama baru.
            </p>
          )}

          <AudioRecorderInput
            label={
              editing
                ? "Ganti contoh suara (opsional)"
                : "Contoh suara karakter"
            }
            description={`${editing ? "Kosongkan untuk tetap memakai suara sekarang. " : ""}10–30 detik satu orang bicara, isinya bebas, jelas, tanpa musik. Hanya suara orang yang sudah memberi izin, atau suara sintetis yang lisensinya membolehkan (mis. hasil uji tab TTS).`}
            value={reference}
            onChange={setReference}
            disabled={isSaving}
            maxSec={REFERENCE_MAX_SEC}
          />

          <label className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={makeDefault}
              disabled={isSaving || Boolean(editing?.isDefault)}
              onChange={(e) => setMakeDefault(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
            />
            <span>
              Jadikan karakter default App ini
              <span className="block text-xs text-[var(--text-secondary)]">
                Dipakai bila App tidak menyebut voice. Karakter pertama otomatis
                jadi default.
              </span>
            </span>
          </label>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600 break-words">
              {error}
            </p>
          )}

          <div className="pt-4 border-t border-[var(--border-default)] flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                isSaving ||
                (!editing && !reference) ||
                Boolean(nameProblem) ||
                !modelId ||
                !changed
              }
              className="flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isSaving
                ? "Menyimpan…"
                : editing
                  ? "Simpan perubahan"
                  : "Simpan karakter"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
