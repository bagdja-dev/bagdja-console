"use client";

import { useState } from "react";
import { AlertTriangle, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import {
  createApiCollection,
  updateApiCollection,
  type ApiAuthLocation,
  type ApiAuthType,
  type ApiCollection,
  type CreateApiCollectionInput,
  type IntegrationCredential,
} from "@/lib/knowledge-api-integrations-api";

const AUTH_OPTIONS: Array<{ value: ApiAuthType; label: string; hint: string }> = [
  { value: "none", label: "Tanpa auth", hint: "API publik." },
  { value: "bearer", label: "Bearer token", hint: "Header Authorization: Bearer <token>." },
  { value: "api_key", label: "API key", hint: "Key di header atau query string." },
  {
    value: "oauth2_client_credentials",
    label: "OAuth2 client credentials",
    hint: "Token diminta otomatis dengan client ID + secret, lalu di-cache.",
  },
  {
    value: "login",
    label: "Login (username & password)",
    hint: "Login otomatis ke endpoint login API, token dari respons di-cache.",
  },
];

const DEFAULT_LOGIN_BODY = '{"username":"{{username}}","password":"{{password}}"}';

type LoginFieldRow = { name: string; value: string };

type FormState = {
  name: string;
  description: string;
  baseUrl: string;
  authType: ApiAuthType;
  authName: string;
  authIn: ApiAuthLocation;
  token: string;
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
  scope: string;
  audience: string;
  loginUrl: string;
  bodyTemplate: string;
  tokenPath: string;
  expiresInPath: string;
  ttlSeconds: string;
  tokenHeader: string;
  tokenPrefix: string;
  loginFields: LoginFieldRow[];
};

function formOf(collection: ApiCollection | null): FormState {
  return {
    name: collection?.name ?? "",
    description: collection?.description ?? "",
    baseUrl: collection?.baseUrl ?? "https://",
    authType: collection?.authType ?? "none",
    authName: collection?.authName ?? "",
    authIn: collection?.authIn ?? "header",
    token: "",
    clientId: "",
    clientSecret: "",
    tokenUrl: collection?.oauth2?.tokenUrl ?? "",
    scope: collection?.oauth2?.scope ?? "",
    audience: collection?.oauth2?.audience ?? "",
    loginUrl: collection?.login?.loginUrl ?? "",
    bodyTemplate: collection?.login?.bodyTemplate ?? DEFAULT_LOGIN_BODY,
    tokenPath: collection?.login?.tokenPath ?? "",
    expiresInPath: collection?.login?.expiresInPath ?? "",
    ttlSeconds: collection?.login?.ttlSeconds ? String(collection.login.ttlSeconds) : "",
    tokenHeader: collection?.login?.tokenHeader ?? "",
    tokenPrefix: collection?.login?.tokenPrefix ?? "",
    loginFields: collection?.credentialFields.length
      ? collection.credentialFields.map((name) => ({ name, value: "" }))
      : [
          { name: "username", value: "" },
          { name: "password", value: "" },
        ],
  };
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/**
 * Builds the request. On edit, secrets left empty keep the stored ones (the service merges); switching the auth
 * type needs new secrets, which the service enforces.
 */
function toInput(
  form: FormState,
  editing: ApiCollection | null,
): { input?: CreateApiCollectionInput; error?: string } {
  const name = form.name.trim();
  if (!name) return { error: "Nama koleksi wajib diisi." };
  const baseUrl = form.baseUrl.trim();
  if (!/^https?:\/\/[^\s/]+/i.test(baseUrl))
    return { error: "URL dasar harus diawali https://" };

  const sameType = editing?.authType === form.authType;
  const credential: IntegrationCredential = {};
  const input: CreateApiCollectionInput = {
    name,
    baseUrl,
    description: form.description.trim() || null,
    authType: form.authType,
  };

  switch (form.authType) {
    case "bearer":
    case "api_key":
      if (form.token.trim()) credential.token = form.token.trim();
      else if (!sameType || !editing?.credentialSet)
        return { error: "Isi token / API key." };
      if (form.authType === "api_key") {
        input.authIn = form.authIn;
        input.authName = form.authName.trim() || null;
      }
      break;
    case "oauth2_client_credentials":
      if (!form.tokenUrl.trim()) return { error: "Isi URL token OAuth2." };
      input.oauth2 = {
        tokenUrl: form.tokenUrl.trim(),
        ...(form.scope.trim() ? { scope: form.scope.trim() } : {}),
        ...(form.audience.trim() ? { audience: form.audience.trim() } : {}),
      };
      if (form.clientId.trim()) credential.clientId = form.clientId.trim();
      if (form.clientSecret.trim()) credential.clientSecret = form.clientSecret.trim();
      if ((!sameType || !editing?.credentialSet) && (!credential.clientId || !credential.clientSecret))
        return { error: "Isi client ID dan client secret." };
      break;
    case "login": {
      if (!form.loginUrl.trim() || !form.tokenPath.trim())
        return { error: "Isi URL login dan lokasi token di respons." };
      try {
        JSON.parse(form.bodyTemplate.replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}/g, "x"));
      } catch {
        return { error: "Body login harus JSON, mis. " + DEFAULT_LOGIN_BODY };
      }
      const ttl = form.ttlSeconds.trim() ? Number(form.ttlSeconds) : undefined;
      if (ttl !== undefined && (!Number.isInteger(ttl) || ttl < 60))
        return { error: "Masa berlaku token minimal 60 detik." };
      input.login = {
        loginUrl: form.loginUrl.trim(),
        bodyTemplate: form.bodyTemplate.trim(),
        tokenPath: form.tokenPath.trim(),
        ...(form.expiresInPath.trim() ? { expiresInPath: form.expiresInPath.trim() } : {}),
        ...(ttl ? { ttlSeconds: ttl } : {}),
        ...(form.tokenHeader.trim() ? { tokenHeader: form.tokenHeader.trim() } : {}),
        ...(form.tokenPrefix ? { tokenPrefix: form.tokenPrefix } : {}),
      };
      const rows = form.loginFields.filter((row) => row.name.trim());
      if (rows.some((row) => !/^[A-Za-z0-9_]{1,50}$/.test(row.name.trim())))
        return { error: "Nama field login hanya huruf, angka, dan _." };
      const filled = rows.filter((row) => row.value !== "");
      // Values are sent as a whole set: all filled, or none (keep the stored ones).
      if (filled.length > 0) {
        if (filled.length !== rows.length)
          return { error: "Isi semua nilai field login, atau kosongkan semuanya untuk memakai yang tersimpan." };
        credential.loginFields = Object.fromEntries(rows.map((row) => [row.name.trim(), row.value]));
      } else if (!sameType || !editing?.credentialSet) {
        return { error: "Isi nilai field login (mis. username dan password akun layanan)." };
      }
      break;
    }
    default:
      break;
  }
  if (Object.keys(credential).length > 0) input.credential = credential;
  return { input };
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
  const secretHint = stored ? "Tersimpan. Kosongkan untuk tetap memakai yang lama." : undefined;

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

          <Field label="Autentikasi" hint={AUTH_OPTIONS.find((option) => option.value === form.authType)?.hint}>
            <select
              className={fieldClass}
              value={form.authType}
              onChange={(event) => set("authType", event.target.value as ApiAuthType)}
            >
              {AUTH_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          {form.authType !== "none" && (
            <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-[var(--text-secondary)]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Pakai <strong>akun layanan khusus dengan hak baca saja</strong>, bukan akun pribadi atau admin.
                Credential disimpan terenkripsi, tidak pernah ditampilkan lagi, dan tidak pernah terlihat oleh AI.
                Login dengan captcha atau OTP tidak didukung.
              </span>
            </div>
          )}

          {(form.authType === "bearer" || form.authType === "api_key") && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {form.authType === "api_key" && (
                <>
                  <Field label="Letak key">
                    <select
                      className={fieldClass}
                      value={form.authIn}
                      onChange={(event) => set("authIn", event.target.value as ApiAuthLocation)}
                    >
                      <option value="header">Header</option>
                      <option value="query">Query string</option>
                    </select>
                  </Field>
                  <Input
                    label="Nama header / parameter"
                    value={form.authName}
                    placeholder={form.authIn === "query" ? "api_key" : "X-API-Key"}
                    onChange={(event) => set("authName", event.target.value)}
                  />
                </>
              )}
              <div className="sm:col-span-2">
                <Input
                  label={form.authType === "bearer" ? "Token" : "API key"}
                  type="password"
                  autoComplete="new-password"
                  value={form.token}
                  placeholder={stored ? "••••••••" : ""}
                  helpText={secretHint}
                  onChange={(event) => set("token", event.target.value)}
                />
              </div>
            </div>
          )}

          {form.authType === "oauth2_client_credentials" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="URL token"
                  value={form.tokenUrl}
                  placeholder="https://auth.contoh.com/oauth/token"
                  onChange={(event) => set("tokenUrl", event.target.value)}
                />
              </div>
              <Input label="Scope (opsional)" value={form.scope} onChange={(event) => set("scope", event.target.value)} />
              <Input
                label="Audience (opsional)"
                value={form.audience}
                onChange={(event) => set("audience", event.target.value)}
              />
              <Input
                label="Client ID"
                autoComplete="off"
                value={form.clientId}
                placeholder={stored ? "••••••••" : ""}
                helpText={secretHint}
                onChange={(event) => set("clientId", event.target.value)}
              />
              <Input
                label="Client secret"
                type="password"
                autoComplete="new-password"
                value={form.clientSecret}
                placeholder={stored ? "••••••••" : ""}
                helpText={secretHint}
                onChange={(event) => set("clientSecret", event.target.value)}
              />
            </div>
          )}

          {form.authType === "login" && (
            <div className="space-y-3">
              <Input
                label="URL login (POST)"
                value={form.loginUrl}
                placeholder="https://api.contoh.com/auth/login"
                onChange={(event) => set("loginUrl", event.target.value)}
              />
              <Field
                label="Body login (JSON)"
                hint="Pakai {{nama_field}} untuk nilai dari field login di bawah. Nilainya di-escape otomatis."
              >
                <textarea
                  className={`${fieldClass} font-mono text-xs`}
                  rows={3}
                  value={form.bodyTemplate}
                  onChange={(event) => set("bodyTemplate", event.target.value)}
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Lokasi token di respons"
                  value={form.tokenPath}
                  placeholder="data.accessToken"
                  onChange={(event) => set("tokenPath", event.target.value)}
                />
                <Input
                  label="Lokasi masa berlaku (opsional)"
                  value={form.expiresInPath}
                  placeholder="data.expiresIn"
                  onChange={(event) => set("expiresInPath", event.target.value)}
                />
                <Input
                  label="Masa berlaku default (detik, opsional)"
                  type="number"
                  min={60}
                  value={form.ttlSeconds}
                  placeholder="900"
                  onChange={(event) => set("ttlSeconds", event.target.value)}
                />
                <Input
                  label="Header token (opsional)"
                  value={form.tokenHeader}
                  placeholder="Authorization"
                  onChange={(event) => set("tokenHeader", event.target.value)}
                />
                <Input
                  label="Awalan token (opsional)"
                  value={form.tokenPrefix}
                  placeholder="Bearer "
                  onChange={(event) => set("tokenPrefix", event.target.value)}
                />
              </div>
              <Field
                label="Field login"
                hint={
                  stored
                    ? "Nilai tersimpan. Isi semua nilai untuk mengganti, atau kosongkan semuanya untuk tetap."
                    : "Nama field sesuai {{…}} di body login."
                }
              >
                <div className="space-y-2">
                  {form.loginFields.map((row, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        className={`${fieldClass} w-1/3 font-mono text-xs`}
                        value={row.name}
                        placeholder="username"
                        onChange={(event) =>
                          set(
                            "loginFields",
                            form.loginFields.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)),
                          )
                        }
                      />
                      <input
                        className={`${fieldClass} min-w-0 flex-1`}
                        type="password"
                        autoComplete="new-password"
                        value={row.value}
                        placeholder={stored ? "••••••••" : "nilai"}
                        onChange={(event) =>
                          set(
                            "loginFields",
                            form.loginFields.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)),
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() => set("loginFields", form.loginFields.filter((_, i) => i !== index))}
                        className="rounded p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                        aria-label="Hapus field"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {form.loginFields.length < 10 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => set("loginFields", [...form.loginFields, { name: "", value: "" }])}
                    >
                      <Plus className="mr-1 h-4 w-4" /> Tambah field
                    </Button>
                  )}
                </div>
              </Field>
            </div>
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
            {saving ? "Menyimpan…" : collection ? "Simpan" : "Buat koleksi"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export const fieldClass =
  "w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-[var(--text-secondary)]">{hint}</p>}
    </div>
  );
}
