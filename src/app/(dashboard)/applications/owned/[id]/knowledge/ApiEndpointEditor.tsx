"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Play, Plus, Trash2, XCircle } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import {
  createApiEndpoint,
  testApiEndpoint,
  updateApiEndpoint,
  type ApiCollection,
  type ApiEndpoint,
  type ApiEndpointInput,
  type ApiEndpointTestResult,
  type EndpointParameterSource,
  type EndpointParameterType,
} from "@/lib/knowledge-api-integrations-api";
import { Field, fieldClass } from "./ApiCollectionDialog";

type ParamRow = {
  name: string;
  description: string;
  type: EndpointParameterType;
  required: boolean;
  example: string;
  source: EndpointParameterSource;
};

type FormState = {
  name: string;
  title: string;
  description: string;
  pathTemplate: string;
  parameters: ParamRow[];
  responseFields: string[];
  publicSafe: boolean;
  enabled: boolean;
};

const SLUG = /^[a-z0-9_]{1,50}$/;
const PARAM_NAME = /^[A-Za-z0-9_-]{1,64}$/;

function formOf(endpoint: ApiEndpoint | null): FormState {
  return {
    name: endpoint?.name ?? "",
    title: endpoint?.title ?? "",
    description: endpoint?.description ?? "",
    pathTemplate: endpoint?.pathTemplate ?? "/",
    parameters:
      endpoint?.parameters.map((param) => ({
        name: param.name,
        description: param.description,
        type: param.type,
        required: param.required,
        example: param.example ?? "",
        source: param.source,
      })) ?? [],
    responseFields: endpoint?.responseFields ?? [],
    publicSafe: endpoint?.publicSafe ?? false,
    enabled: endpoint?.enabled ?? true,
  };
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/** Client-side checks mirror the service (assertEndpointDefinition); the service stays the authority. */
function toInput(form: FormState): { input?: ApiEndpointInput; error?: string } {
  if (!SLUG.test(form.name)) return { error: "Nama tool: huruf kecil, angka, dan _ (maks 50), mis. cek_status." };
  if (!form.title.trim()) return { error: "Judul wajib diisi." };
  if (form.description.trim().length < 10)
    return { error: "Deskripsi wajib, minimal 10 karakter: AI memakainya untuk memilih endpoint ini." };
  const path = form.pathTemplate.trim();
  if (!path.startsWith("/") || /\s|#/.test(path)) return { error: "Path harus diawali / tanpa spasi." };
  const names = new Set<string>();
  for (const param of form.parameters) {
    if (!PARAM_NAME.test(param.name)) return { error: `Nama parameter "${param.name}" tidak valid.` };
    if (names.has(param.name)) return { error: `Parameter "${param.name}" dobel.` };
    names.add(param.name);
    if (!param.description.trim()) return { error: `Isi deskripsi parameter "${param.name}".` };
  }
  for (const match of path.matchAll(/\{([^}]+)\}/g)) {
    if (!names.has(match[1])) return { error: `Placeholder {${match[1]}} belum ada di daftar parameter.` };
  }
  return {
    input: {
      name: form.name,
      title: form.title.trim(),
      description: form.description.trim(),
      pathTemplate: path,
      parameters: form.parameters.map((param) => ({
        name: param.name,
        description: param.description.trim(),
        type: param.type,
        required: param.source === "context" ? true : param.required,
        ...(param.example.trim() ? { example: param.example.trim() } : {}),
        source: param.source,
        ...(param.source === "context" ? { contextKey: "external_ref" as const } : {}),
      })),
      responseFields: form.responseFields.length ? form.responseFields : null,
      publicSafe: form.publicSafe,
      enabled: form.enabled,
    },
  };
}

/** Value typed in the test form → JSON value of the parameter's type. */
function argumentValue(type: EndpointParameterType, raw: string): unknown {
  if (type === "number") return Number(raw);
  if (type === "boolean") return raw === "true";
  return raw;
}

/**
 * Register / change one GET endpoint as a tool, try it, and pick which response fields the AI may use (D42): no
 * sample response is typed in; the fields come from a real test call and only their paths are stored.
 */
export default function ApiEndpointEditor({
  scope,
  collection,
  endpoint,
  canManage,
  onBack,
  onSaved,
  onError,
}: {
  scope: AppScope;
  collection: ApiCollection;
  endpoint: ApiEndpoint | null;
  canManage: boolean;
  onBack: () => void;
  onSaved: (endpoint: ApiEndpoint) => void;
  onError: (title: string, message: string) => void;
}) {
  const [form, setForm] = useState<FormState>(() => formOf(endpoint));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [testArgs, setTestArgs] = useState<Record<string, string>>(() =>
    Object.fromEntries((endpoint?.parameters ?? []).map((param) => [param.name, param.example ?? ""])),
  );
  const [testRef, setTestRef] = useState(collection.externalRef ?? "");
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<ApiEndpointTestResult | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const setParam = (index: number, change: Partial<ParamRow>) =>
    set(
      "parameters",
      form.parameters.map((param, i) => (i === index ? { ...param, ...change } : param)),
    );

  const savedParams = endpoint?.parameters ?? [];
  const llmParams = savedParams.filter((param) => param.source === "llm");
  const needsContext = savedParams.some((param) => param.source === "context");
  const dirty = useMemo(
    () => JSON.stringify(formOf(endpoint)) !== JSON.stringify(form),
    [endpoint, form],
  );

  const save = async () => {
    const { input, error } = toInput(form);
    if (!input) {
      setFormError(error ?? "Periksa isian.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const saved = endpoint
        ? await updateApiEndpoint(scope, collection.id, endpoint.id, input)
        : await createApiEndpoint(scope, collection.id, input);
      onSaved(saved);
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const runTest = async () => {
    if (!endpoint) return;
    setTesting(true);
    setResult(null);
    try {
      const args: Record<string, unknown> = {};
      for (const param of llmParams) {
        const raw = (testArgs[param.name] ?? "").trim();
        if (raw) args[param.name] = argumentValue(param.type, raw);
      }
      setResult(
        await testApiEndpoint(scope, collection.id, endpoint.id, {
          arguments: args,
          ...(needsContext && testRef.trim() ? { externalRef: testRef.trim() } : {}),
        }),
      );
    } catch (err) {
      onError("Tes panggil gagal", errorText(err));
    } finally {
      setTesting(false);
    }
  };

  const toggleField = (path: string) =>
    set(
      "responseFields",
      form.responseFields.includes(path)
        ? form.responseFields.filter((item) => item !== path)
        : [...form.responseFields, path],
    );

  const sortedPaths = useMemo(() => [...(result?.fieldPaths ?? [])].sort(), [result]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-1 h-4 w-4" /> {collection.name}
        </Button>
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold text-[var(--text-primary)]">
          {endpoint ? endpoint.title : "Endpoint baru"}
          {endpoint && (
            <span className="ml-2 font-mono text-xs font-normal text-[var(--text-secondary)]">{endpoint.toolName}</span>
          )}
        </h3>
        {canManage && (
          <Button size="sm" onClick={save} disabled={saving || (Boolean(endpoint) && !dirty)}>
            {saving ? "Menyimpan…" : endpoint ? "Simpan" : "Buat endpoint"}
          </Button>
        )}
      </div>

      {formError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">{formError}</div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <fieldset disabled={!canManage} className="min-w-0 space-y-4">
          <section className="space-y-3 rounded-lg border border-[var(--border-default)] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Nama tool"
                value={form.name}
                maxLength={50}
                placeholder="cek_status_shipment"
                helpText="Huruf kecil, angka, _"
                onChange={(event) => set("name", event.target.value.toLowerCase())}
              />
              <Input
                label="Judul"
                value={form.title}
                maxLength={150}
                placeholder="Cek status shipment"
                helpText="Tampil di sumber jawaban"
                onChange={(event) => set("title", event.target.value)}
              />
            </div>
            <Field
              label="Deskripsi untuk AI"
              hint="Jelaskan kapan endpoint ini dipakai dan apa yang dikembalikan. AI memilih endpoint dari teks ini."
            >
              <textarea
                className={fieldClass}
                rows={3}
                maxLength={1000}
                value={form.description}
                placeholder="Status terkini satu shipment berdasarkan nomor shipment (mis. SHP-001)."
                onChange={(event) => set("description", event.target.value)}
              />
            </Field>
            <Field
              label="Path (GET)"
              hint={`Ditambahkan ke ${collection.baseUrl}. Pakai {nama} untuk parameter di path; parameter lain dikirim sebagai query.`}
            >
              <input
                className={`${fieldClass} font-mono`}
                value={form.pathTemplate}
                placeholder="/shipments/{shipmentNo}"
                onChange={(event) => set("pathTemplate", event.target.value)}
              />
            </Field>
          </section>

          <section className="space-y-3 rounded-lg border border-[var(--border-default)] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Parameter</p>
              {form.parameters.length < 50 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    set("parameters", [
                      ...form.parameters,
                      { name: "", description: "", type: "string", required: true, example: "", source: "llm" },
                    ])
                  }
                >
                  <Plus className="mr-1 h-4 w-4" /> Parameter
                </Button>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>Diisi AI</strong>: dari pertanyaan pengguna. <strong>Tenant</strong>: diisi server dengan
              externalRef (mis. id website), tidak terlihat dan tidak bisa diubah AI maupun pengunjung.
            </p>
            {form.parameters.length === 0 && (
              <p className="text-xs italic text-[var(--text-secondary)]">Belum ada parameter.</p>
            )}
            {form.parameters.map((param, index) => (
              <div key={index} className="space-y-2 rounded-lg bg-[var(--bg-hover)] p-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    className={`${fieldClass} min-w-0 flex-1 font-mono text-xs`}
                    value={param.name}
                    placeholder="shipmentNo"
                    onChange={(event) => setParam(index, { name: event.target.value })}
                  />
                  <select
                    className={`${fieldClass} w-auto text-xs`}
                    value={param.source}
                    onChange={(event) => setParam(index, { source: event.target.value as EndpointParameterSource })}
                  >
                    <option value="llm">Diisi AI</option>
                    <option value="context">Tenant (externalRef)</option>
                  </select>
                  <select
                    className={`${fieldClass} w-auto text-xs`}
                    value={param.type}
                    onChange={(event) => setParam(index, { type: event.target.value as EndpointParameterType })}
                  >
                    <option value="string">teks</option>
                    <option value="number">angka</option>
                    <option value="boolean">ya/tidak</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => set("parameters", form.parameters.filter((_, i) => i !== index))}
                    className="rounded p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                    aria-label="Hapus parameter"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  className={`${fieldClass} text-xs`}
                  value={param.description}
                  placeholder="Deskripsi, mis. Nomor shipment seperti SHP-001"
                  onChange={(event) => setParam(index, { description: event.target.value })}
                />
                {param.source === "llm" && (
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      className={`${fieldClass} min-w-0 flex-1 text-xs`}
                      value={param.example}
                      placeholder="Contoh nilai (opsional)"
                      onChange={(event) => setParam(index, { example: event.target.value })}
                    />
                    <label className="flex items-center gap-1 text-xs text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={param.required}
                        onChange={(event) => setParam(index, { required: event.target.checked })}
                        className="h-4 w-4 accent-[var(--action-primary)]"
                      />
                      Wajib
                    </label>
                  </div>
                )}
              </div>
            ))}
          </section>

          <section className="space-y-2 rounded-lg border border-[var(--border-default)] p-4">
            <label className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(event) => set("enabled", event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
              />
              Aktif
            </label>
            <label className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={form.publicSafe}
                onChange={(event) => set("publicSafe", event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
              />
              <span>
                Aman untuk publik (widget)
                <span className="block text-xs text-[var(--text-secondary)]">
                  Pengunjung website bisa melihat cuplikan respons. Jangan centang endpoint yang mengembalikan data
                  pelanggan lain (mis. daftar pesanan terakhir).
                </span>
              </span>
            </label>
          </section>
        </fieldset>

        <section className="min-w-0 space-y-3 rounded-lg border border-[var(--border-default)] p-4">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Tes panggil & field respons</p>
          {!endpoint ? (
            <p className="text-xs text-[var(--text-secondary)]">Simpan endpoint dulu untuk mencoba memanggilnya.</p>
          ) : (
            <>
              {dirty && (
                <p className="text-xs text-amber-600">Ada perubahan yang belum disimpan; tes memakai versi tersimpan.</p>
              )}
              {llmParams.map((param) => (
                <Input
                  key={param.name}
                  label={`${param.name}${param.required ? " *" : ""}`}
                  value={testArgs[param.name] ?? ""}
                  placeholder={param.example ?? ""}
                  onChange={(event) => setTestArgs((current) => ({ ...current, [param.name]: event.target.value }))}
                />
              ))}
              {needsContext && (
                <Input
                  label="externalRef tenant (untuk parameter Tenant)"
                  value={testRef}
                  disabled={Boolean(collection.externalRef)}
                  helpText={collection.externalRef ? "Mengikuti externalRef koleksi." : undefined}
                  onChange={(event) => setTestRef(event.target.value)}
                />
              )}
              {canManage && (
                <Button size="sm" onClick={runTest} disabled={testing}>
                  <Play className="mr-1 h-4 w-4" /> {testing ? "Memanggil…" : "Tes panggil"}
                </Button>
              )}

              {result && (
                <div className="space-y-3">
                  <div
                    className={`flex items-start gap-2 rounded-lg p-3 text-xs ${
                      result.ok ? "bg-green-500/10 text-green-700" : "bg-red-500/10 text-red-600"
                    }`}
                  >
                    {result.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium">
                        {result.ok ? "Berhasil" : result.error} · HTTP {result.status ?? "-"} · {result.durationMs} ms
                      </p>
                      <p className="break-all font-mono">{result.url}</p>
                    </div>
                  </div>

                  {sortedPaths.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium text-[var(--text-primary)]">
                        Field yang boleh dipakai AI ({form.responseFields.length || "semua"})
                      </p>
                      <p className="mb-2 text-xs text-[var(--text-secondary)]">
                        Tanpa centang = seluruh respons dipakai. Centang hanya yang perlu, terutama bila respons memuat
                        data internal. Simpan endpoint setelah memilih.
                      </p>
                      <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border-default)] p-2">
                        {sortedPaths.map((path) => {
                          const depth = path.split(".").length - 1;
                          return (
                            <label
                              key={path}
                              className="flex items-center gap-2 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                              style={{ paddingLeft: depth * 14 }}
                            >
                              <input
                                type="checkbox"
                                disabled={!canManage}
                                checked={form.responseFields.includes(path)}
                                onChange={() => toggleField(path)}
                                className="h-3.5 w-3.5 accent-[var(--action-primary)]"
                              />
                              {path.split(".").pop()}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <details className="rounded-lg border border-[var(--border-default)] p-2 text-xs" open={!result.ok}>
                    <summary className="cursor-pointer text-[var(--text-secondary)]">Respons lengkap</summary>
                    <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all text-[var(--text-primary)]">
                      {JSON.stringify(result.response, null, 2)}
                    </pre>
                  </details>
                  {result.ok && endpoint.responseFields && (
                    <details className="rounded-lg border border-[var(--border-default)] p-2 text-xs">
                      <summary className="cursor-pointer text-[var(--text-secondary)]">
                        Yang diterima AI (field tersimpan)
                      </summary>
                      <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-all text-[var(--text-primary)]">
                        {JSON.stringify(result.filtered, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              )}

              {form.responseFields.some((path) => !sortedPaths.includes(path)) && (
                <div className="flex flex-wrap gap-1">
                  {form.responseFields
                    .filter((path) => !sortedPaths.includes(path))
                    .map((path) => (
                      <span
                        key={path}
                        className="flex items-center gap-1 rounded bg-[var(--bg-hover)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]"
                      >
                        {path}
                        {canManage && (
                          <button type="button" onClick={() => toggleField(path)} aria-label={`Hapus ${path}`}>
                            <XCircle className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
