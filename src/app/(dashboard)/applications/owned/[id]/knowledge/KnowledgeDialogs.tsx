"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";

type DialogShellProps = {
  title: string;
  onClose: () => void;
  busy: boolean;
  children: React.ReactNode;
};

function DialogShell({ title, onClose, busy, children }: DialogShellProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="m-3 w-full max-w-md rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded p-1 hover:bg-[var(--bg-hover)]"
          >
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/** One text field (folder name, rename). */
export function TextPromptDialog({
  isOpen,
  title,
  label,
  initialValue,
  confirmLabel,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  title: string;
  label: string;
  initialValue?: string;
  confirmLabel: string;
  onClose: () => void;
  onSubmit: (value: string) => Promise<void>;
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(initialValue ?? "");
      setError(null);
    }
  }, [isOpen, initialValue]);

  if (!isOpen) return null;
  return (
    <DialogShell title={title} onClose={onClose} busy={busy}>
      <form
        className="space-y-4 p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!value.trim()) return;
          setBusy(true);
          setError(null);
          try {
            await onSubmit(value.trim());
            onClose();
          } catch (e) {
            setError(errorText(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Input
          label={label}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy}
          autoFocus
          maxLength={255}
        />
        {error && <p className="text-sm text-red-600 break-words">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={busy}
          >
            Batal
          </Button>
          <Button type="submit" disabled={busy || !value.trim()}>
            {busy ? "Menyimpan…" : confirmLabel}
          </Button>
        </div>
      </form>
    </DialogShell>
  );
}

/** Pick a target folder (move a document or folder). */
export function FolderPickerDialog({
  isOpen,
  title,
  options,
  allowRoot,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  title: string;
  options: FancySelectOption[];
  allowRoot: boolean;
  onClose: () => void;
  onSubmit: (folderId: number | null) => Promise<void>;
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setValue("");
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;
  const choices = allowRoot
    ? [{ value: "root", label: "(Akar — tanpa induk)" }, ...options]
    : options;
  return (
    <DialogShell title={title} onClose={onClose} busy={busy}>
      <div className="space-y-4 p-5">
        <FancySelect
          label="Folder tujuan"
          value={value}
          onChange={setValue}
          options={choices}
          searchable
          disabled={busy}
          placeholder="Pilih folder"
        />
        {error && <p className="text-sm text-red-600 break-words">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={busy}
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={busy || !value}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await onSubmit(value === "root" ? null : Number(value));
                onClose();
              } catch (e) {
                setError(errorText(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Memindahkan…" : "Pindahkan"}
          </Button>
        </div>
      </div>
    </DialogShell>
  );
}
