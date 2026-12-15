"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import {
  createMcpConnection,
  updateMcpConnection,
  type CreateMcpConnectionInput,
  type McpConnection,
} from "@/lib/knowledge-mcp-connections-api";
import {
  authFormOf,
  authInputOf,
  Field,
  fieldClass,
  IntegrationAuthFieldset,
  type AuthFormState,
} from "./IntegrationAuthFields";

type FormState = AuthFormState & {
  name: string;
  description: string;
  serverUrl: string;
};

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function toInput(
  form: FormState,
  editing: McpConnection | null,
): { input?: CreateMcpConnectionInput; error?: string } {
  const name = form.name.trim();
  if (!name) return { error: "Nama koneksi wajib diisi." };
  const serverUrl = form.serverUrl.trim();
  if (!/^https?:\/\/[^\s/]+/i.test(serverUrl))
    return { error: "URL server harus diawali https://" };
  const auth = authInputOf(form, editing);
  if (!auth.input) return { error: auth.error };
  return {
    input: {
      ...auth.input,
      name,
      serverUrl,
      description: form.description.trim() || null,
    },
  };
}

/**
 * Add / edit an MCP connection: server URL (Streamable HTTP) and auth. Secrets are write-only; on create the parent
 * gets the context secret to show once.
 */
export default function McpConnectionDialog({
  scope,
  connection,
  onClose,
  onSaved,
}: {
  scope: AppScope;
  connection: McpConnection | null;
  onClose: () => void;
  onSaved: (connection: McpConnection, contextSecret: string | null) => void;
}) {
  const [form, setForm] = useState<FormState>(() => ({
    ...authFormOf(connection),
    name: connection?.name ?? "",
    description: connection?.description ?? "",
    serverUrl: connection?.serverUrl ?? "https://",
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stored = Boolean(connection?.credentialSet && connection.authType === form.authType);

  const save = async () => {
    const { input, error: formError } = toInput(form, connection);
    if (!input) {
      setError(formError ?? "Periksa isian.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      if (connection) {
        onSaved(await updateMcpConnection(scope, connection.id, input), null);
      } else {
        const created = await createMcpConnection(scope, input);
        onSaved(created.connection, created.contextSecret);
      }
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
            {connection ? `Atur koneksi: ${connection.name}` : "Koneksi MCP baru"}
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
              label="Nama koneksi"
              value={form.name}
              maxLength={100}
              placeholder="mis. Data toko"
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            />
            <Input
              label="URL server MCP"
              value={form.serverUrl}
              placeholder="https://mcp.contoh.com/mcp"
              helpText="Transport Streamable HTTP."
              onChange={(event) => setForm((current) => ({ ...current, serverUrl: event.target.value }))}
            />
          </div>
          <Field label="Deskripsi (opsional)">
            <textarea
              className={fieldClass}
              rows={2}
              maxLength={1000}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            />
          </Field>

          <IntegrationAuthFieldset
            form={form}
            onChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
            stored={stored}
          />

          {!connection && (
            <p className="text-xs text-[var(--text-secondary)]">
              Setelah dibuat, Anda mendapat <strong>rahasia konteks</strong> (tampil sekali) untuk memverifikasi header{" "}
              <code className="font-mono">X-Bagdja-Context</code> di server MCP.
            </p>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">{error}</div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] px-5 py-3">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Menyimpan…" : connection ? "Simpan" : "Buat koneksi"}
          </Button>
        </div>
      </div>
    </div>
  );
}
