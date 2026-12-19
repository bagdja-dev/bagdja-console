"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Mic,
  Pencil,
  Plus,
  Star,
  Trash2,
  Wand2,
} from "lucide-react";
import type { AlertType } from "@/components/AlertModal";
import AitoolsVcCharacterModal, {
  type VcCharacterInput,
  type VcModelChoice,
} from "@/components/AitoolsVcCharacterModal";
import AitoolsVcTestModal, {
  type VcTestSubject,
} from "@/components/AitoolsVcTestModal";
import { Button } from "@/components/Button";
import ConfirmModal from "@/components/ConfirmModal";
import type { AppScope } from "@/lib/console-user-api";
import {
  addAppVcCharacter,
  getAppVcLibrary,
  removeAppVcCharacter,
  setAppVcDefaultCharacter,
  testAppVcCharacter,
  updateAppVcCharacter,
  type AppVcCharacter,
  type AppVcLibrary,
} from "@/lib/aitools-app-api";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

const SOURCE_LABEL: Record<AppVcCharacter["source"], string> = {
  default: "Platform",
  org: "Organisasi",
  app: "App ini",
};

const iconButton =
  "rounded-lg p-2 text-[var(--text-secondary)] transition-colors disabled:opacity-40";

/**
 * Applications › Owned › [App] › AI Tools › Karakter suara (AIT-D19): karakter dari platform (hanya baca) dan milik
 * App ini (tambah, uji, default, hapus). App menarik daftar yang sama lewat GET /v1/audio/voices.
 */
export default function AppVcCharactersSection({
  scope,
  canManage,
  cardClass,
  labelClass,
  notify,
}: {
  scope: AppScope;
  canManage: boolean;
  cardClass: string;
  labelClass: string;
  notify: (type: AlertType, title: string, message: string) => void;
}) {
  const [library, setLibrary] = useState<AppVcLibrary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<AppVcCharacter | null>(null);
  const [testing, setTesting] = useState<AppVcCharacter | null>(null);
  const [removing, setRemoving] = useState<AppVcCharacter | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setLibrary(await getAppVcLibrary(scope));
    } catch (error) {
      setLoadError(errorText(error));
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const modelChoices: VcModelChoice[] = useMemo(
    () =>
      (library?.models ?? []).map((m) => ({
        modelId: m.modelId,
        isDefault: m.isDefault,
        description: [
          m.isDefault ? "default App" : null,
          m.available ? null : "belum siap",
        ]
          .filter(Boolean)
          .join(" · "),
      })),
    [library?.models],
  );

  // Stabil per karakter: modal uji mengosongkan rekaman saat subject berubah.
  const testSubject: VcTestSubject | null = useMemo(
    () =>
      testing
        ? {
            title: testing.label ?? testing.name,
            subtitle: `${SOURCE_LABEL[testing.source]} · ${testing.modelId} · voice: ${testing.name}`,
            convert: (recording: Blob) =>
              testAppVcCharacter(scope, testing, recording),
          }
        : null,
    [testing, scope],
  );

  const handleEdit = async (
    input: VcCharacterInput,
    reference: Blob | null,
  ) => {
    if (!editing) return;
    const next = await updateAppVcCharacter(
      scope,
      editing,
      {
        newName: input.name,
        label: input.label ?? "",
        makeDefault: input.makeDefault && !editing.isDefault,
      },
      reference,
    );
    setLibrary(next);
    notify(
      "success",
      "Karakter diperbarui",
      input.name !== editing.name
        ? `Sekarang dipakai dengan voice=${input.name}; voice=${editing.name} tidak berlaku lagi (paling lambat 60 detik).`
        : `${input.label ?? input.name} tersimpan${reference ? " dengan contoh suara baru" : ""} (paling lambat 60 detik).`,
    );
  };

  const handleAdd = async (input: VcCharacterInput, reference: Blob | null) => {
    if (!reference) return;
    const next = await addAppVcCharacter(
      scope,
      {
        modelId: input.modelId,
        name: input.name,
        label: input.label ?? undefined,
        makeDefault: input.makeDefault,
      },
      reference,
    );
    setLibrary(next);
    notify(
      "success",
      "Karakter tersimpan",
      `${input.label ?? input.name} bisa dipakai App dengan voice=${input.name} (paling lambat 60 detik).`,
    );
  };

  const handleDefault = async (character: AppVcCharacter) => {
    setBusy(true);
    try {
      setLibrary(await setAppVcDefaultCharacter(scope, character));
    } catch (error) {
      notify("error", "Gagal menyimpan", errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      setLibrary(await removeAppVcCharacter(scope, removing));
      setRemoving(null);
    } catch (error) {
      notify("error", "Gagal menghapus", errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const ownCount = library?.characters.filter((c) => c.editable).length ?? 0;

  return (
    <section className={`${cardClass} space-y-3`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
            <Mic className="h-4 w-4" /> Karakter suara (Voice Conversion)
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Karakter suara milik App ini untuk{" "}
            <code className="font-mono">POST /v1/audio/voice-conversion</code>{" "}
            (kirim <code className="font-mono">voice</code> = nama). Model VC
            yang boleh dipakai diatur platform. App mengambil daftarnya lewat{" "}
            <code className="font-mono">GET /v1/audio/voices</code>.
          </p>
        </div>
        {canManage && library?.configured && (
          <Button
            variant="outline"
            onClick={() => setAddOpen(true)}
            disabled={busy}
            className="shrink-0"
          >
            <Plus className="mr-2 h-4 w-4" /> Tambah karakter
          </Button>
        )}
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-red-600">
          {loadError}
          <Button variant="outline" onClick={() => void load()}>
            Coba lagi
          </Button>
        </div>
      )}

      {library && !library.configured && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Voice Conversion belum tersedia untuk App ini. Hubungi tim Bagdja.
        </div>
      )}

      {library?.configured && (
        <>
          <p className={labelClass}>
            {library.characters.length} karakter · {ownCount} milik App ini
          </p>
          {library.characters.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--border-default)] px-3 py-4 text-center text-xs text-[var(--text-secondary)]">
              Belum ada karakter. Tambahkan dari contoh suara.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-default)] rounded-lg border border-[var(--border-default)]">
              {library.characters.map((character) => (
                <li
                  key={`${character.modelId}#${character.name}`}
                  className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                      {character.isDefault && (
                        <Star
                          className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                          aria-label="Karakter default"
                        />
                      )}
                      {character.label ?? character.name}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${character.editable ? "bg-[var(--action-primary)]/10 text-[var(--action-primary)]" : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"}`}
                      >
                        {SOURCE_LABEL[character.source]}
                      </span>
                    </p>
                    <p className="font-mono text-xs text-[var(--text-secondary)] break-all">
                      voice: {character.name}
                      {library.models.length > 1 && ` · ${character.modelId}`}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setTesting(character)}
                        disabled={busy}
                        className={`${iconButton} flex items-center gap-1.5 hover:bg-primary/10 hover:text-primary`}
                        title="Uji konversi"
                      >
                        <Wand2 className="h-4 w-4" />
                        <span className="text-xs font-medium">Uji</span>
                      </button>
                      {character.editable && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditing(character)}
                            disabled={busy}
                            className={`${iconButton} hover:bg-primary/10 hover:text-primary`}
                            title="Edit karakter"
                            aria-label={`Edit karakter ${character.label ?? character.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDefault(character)}
                            disabled={busy || character.isDefault}
                            className={`${iconButton} hover:bg-amber-500/10`}
                            title={
                              character.isDefault
                                ? "Karakter default"
                                : "Jadikan karakter default"
                            }
                          >
                            <Star
                              className={`h-4 w-4 ${character.isDefault ? "fill-amber-400 text-amber-500" : ""}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoving(character)}
                            disabled={busy}
                            className={`${iconButton} hover:bg-red-500/10 hover:text-red-500`}
                            title="Hapus karakter"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!canManage && (
            <p className="text-xs text-[var(--text-secondary)]">
              Perlu izin aitools.settings.manage untuk menambah atau menguji
              karakter.
            </p>
          )}
        </>
      )}

      <AitoolsVcCharacterModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAdd}
        models={modelChoices}
      />

      <AitoolsVcCharacterModal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        onSubmit={handleEdit}
        models={modelChoices}
        editing={editing}
      />

      <AitoolsVcTestModal
        subject={testSubject}
        onClose={() => setTesting(null)}
      />

      <ConfirmModal
        isOpen={Boolean(removing)}
        onClose={() => !busy && setRemoving(null)}
        onConfirm={handleRemove}
        title="Hapus karakter ini?"
        message="App yang mengirim voice ini akan mendapat VOICE_NOT_AVAILABLE. Untuk memakainya lagi, buat ulang dari contoh suara."
        detail={removing ? `voice: ${removing.name}` : undefined}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={busy}
      />
    </section>
  );
}
