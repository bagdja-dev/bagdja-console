"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import {
  createApiCollection,
  updateApiCollection,
  type ApiCollection,
  type CreateApiCollectionInput,
} from "@/lib/knowledge-api-integrations-api";
import {
  authFormOf,
  authInputOf,
  Field,
  fieldClass,
  IntegrationAuthFieldset,
  type AuthFormState,
} from "./IntegrationAuthFields";

export { Field, fieldClass };

type FormState = AuthFormState & {
  name: string;
  description: string;
  baseUrl: string;
};

function formOf(collection: ApiCollection | null): FormState {
  return {
    ...authFormOf(collection),
    name: collection?.name ?? "",
    description: collection?.description ?? "",
    baseUrl: collection?.baseUrl ?? "https://",
  };
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function toInput(
  form: FormState,
  editing: ApiCollection | null,
): { input?: CreateApiCollectionInput; error?: string } {
  const name = form.name.trim();
  if (!name) return { error: "Nama koleksi wajib diisi." };
  const baseUrl = form.baseUrl.trim();
  if (!/^https?:\/\/[^\s/]+/i.test(baseUrl))
    return { error: "URL dasar harus diawali https://" };
  const auth = authInputOf(form, editing);
  if (!auth.input) return { error: auth.error };
  return { input: { ...auth.input, name, baseUrl, description: form.description.trim() || null } };
}

/** Create / edit an API collection: base URL and auth for all its endpoints. Secrets are write-only. */
export default function ApiCollectionDialog({
  scope,
  collection,
  onClose,
  onSaved,
}: {
  scope: AppScope;
  collection: ApiCollection | null;
  onClose: () => void;
  onSaved: (collection: ApiCollection) => void;
}) {
  const [form, setForm] = useState<FormState>(() => formOf(collection));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const stored = Boolean(collection?.credentialSet && collection.authType === form.authType);

  const save = async () => {
    const { input, error: formError } = toInput(form, collection);
    if (!input) {
      setError(formError ?? "Periksa isian.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const saved = collection
        ? await updateApiCollection(scope, collection.id, input)
        : await createApiCollection(scope, input);
      onSaved(saved);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-full w-full max-w-2xl flex-col rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {collection ? `Atur koleksi: ${collection.name}` : "Koleksi API baru"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded p-1 hover:bg-[var(--bg-hover)]"
            aria-label="Tutup"
          >
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Nama koleksi"
              value={form.name}
              maxLength={100}
              placeholder="mis. Pelacakan pengiriman"
              onChange={(event) => set("name", event.target.value)}
            />
            <Input
              label="URL dasar"
              value={form.baseUrl}
              placeholder="https://api.contoh.com/v1"
              onChange={(event) => set("baseUrl", event.target.value)}
            />
          </div>
          <Field label="Deskripsi (opsional)">
            <textarea
              className={fieldClass}
              rows={2}
              maxLength={1000}
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
            />
          </Field>

          <IntegrationAuthFieldset
            form={form}
            onChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
            stored={stored}
          />

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">{error}</div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] px-5 py-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Menyimpan…" : collection ? "Simpan" : "Buat koleksi"}
          </Button>
        </div>
      </div>
    </div>
  );
}
