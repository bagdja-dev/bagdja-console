"use client";

import { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";
import type { LimitConfiguration } from "@/lib/knowledge-limits-api";

export type LimitKey =
  | "maxDocuments"
  | "maxFolders"
  | "maxStorageMb"
  | "maxAsksPerDay"
  | "maxApiCollections"
  | "maxMcpConnections"
  | "maxToolCallsPerDay";

export const LIMIT_FIELDS: Array<{
  key: LimitKey;
  label: string;
  unit: string;
  help: string;
  /** Lowest value allowed; 0 switches the feature off. */
  min?: number;
}> = [
  {
    key: "maxDocuments",
    label: "Maks. dokumen",
    unit: "dokumen",
    help: "Jumlah dokumen per App",
  },
  {
    key: "maxFolders",
    label: "Maks. folder",
    unit: "folder",
    help: "Naikkan untuk App multi-tenant (mis. Website Builder: 1 folder root per website)",
  },
  {
    key: "maxStorageMb",
    label: "Maks. storage",
    unit: "MB",
    help: "Total ukuran file per App",
  },
  {
    key: "maxAsksPerDay",
    label: "Maks. pertanyaan / hari",
    unit: "pertanyaan",
    help: "Semua kanal (API, widget, console), dihitung sejak 00:00 WIB",
  },
  {
    key: "maxApiCollections",
    label: "Maks. koleksi API",
    unit: "koleksi",
    help: "Integrasi API per App; 0 = fitur tidak tersedia. App multi-tenant (Website Builder) berbagi angka ini",
    min: 0,
  },
  {
    key: "maxMcpConnections",
    label: "Maks. koneksi MCP",
    unit: "koneksi",
    help: "Koneksi MCP per App; 0 = fitur tidak tersedia",
    min: 0,
  },
  {
    key: "maxToolCallsPerDay",
    label: "Maks. panggilan tool / hari",
    unit: "panggilan",
    help: "Panggilan ke API/MCP saat menjawab, sejak 00:00 WIB. Habis = jawaban hanya dari dokumen",
    min: 0,
  },
];

const DEFAULT_OPTION: FancySelectOption = {
  value: "default",
  label: "Default",
  description:
    "Berlaku untuk semua organisasi / App kecuali ada baris yang lebih spesifik",
};

type LimitForm = Record<LimitKey, { value: string; inherit: boolean }>;

/** Kredit "Didukung Bagdja": warisi level atas, tampilkan, atau sembunyikan. */
export type BrandingChoice = "inherit" | "show" | "hide";

export const BRANDING_OPTIONS: Array<{ value: BrandingChoice; label: string }> = [
  { value: "inherit", label: "Warisi" },
  { value: "show", label: "Tampilkan" },
  { value: "hide", label: "Sembunyikan" },
];

function brandingOf(value: boolean | null | undefined): BrandingChoice {
  if (value === true) return "show";
  if (value === false) return "hide";
  return "inherit";
}

const EMPTY_FORM: LimitForm = {
  maxDocuments: { value: "", inherit: true },
  maxFolders: { value: "", inherit: true },
  maxStorageMb: { value: "", inherit: true },
  maxAsksPerDay: { value: "", inherit: true },
  maxApiCollections: { value: "", inherit: true },
  maxMcpConnections: { value: "", inherit: true },
  maxToolCallsPerDay: { value: "", inherit: true },
};

export type KnowledgeLimitSubmit = {
  mode: "create" | "edit";
  orgId: string;
  appId: string;
  label: string | null;
  isActive: boolean;
  /** null = warisi dari level berikutnya. */
  limits: Record<LimitKey, number | null>;
  /** null = warisi. */
  showBranding: boolean | null;
};

interface KnowledgeLimitModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  configuration: LimitConfiguration | null;
  onClose: () => void;
  onSubmit: (submit: KnowledgeLimitSubmit) => Promise<void>;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function formOf(row: LimitConfiguration | null): LimitForm {
  if (!row) return EMPTY_FORM;
  const field = (value: number | null) => ({
    value: value === null ? "" : String(value),
    inherit: value === null,
  });
  return {
    maxDocuments: field(row.maxDocuments),
    maxFolders: field(row.maxFolders),
    maxStorageMb: field(row.maxStorageMb),
    maxAsksPerDay: field(row.maxAsksPerDay),
    maxApiCollections: field(row.maxApiCollections),
    maxMcpConnections: field(row.maxMcpConnections),
    maxToolCallsPerDay: field(row.maxToolCallsPerDay),
  };
}

/** Bilangan bulat > 0 dari input; error berbahasa manusia bila tidak valid. */
function parseLimit(label: string, raw: string, min = 1): number {
  const text = raw.trim();
  if (!/^\d+$/.test(text) || Number(text) < min) {
    throw new Error(
      min === 0
        ? `${label} harus bilangan bulat 0 atau lebih`
        : `${label} harus bilangan bulat lebih dari 0`,
    );
  }
  return Number(text);
}

export default function KnowledgeLimitModal({
  isOpen,
  mode,
  configuration,
  onClose,
  onSubmit,
}: KnowledgeLimitModalProps) {
  const [orgId, setOrgId] = useState("default");
  const [appId, setAppId] = useState("default");
  const [label, setLabel] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [form, setForm] = useState<LimitForm>(EMPTY_FORM);
  const [branding, setBranding] = useState<BrandingChoice>("inherit");
  const [orgOptions, setOrgOptions] = useState<FancySelectOption[]>([
    DEFAULT_OPTION,
  ]);
  const [appOptions, setAppOptions] = useState<FancySelectOption[]>([
    DEFAULT_OPTION,
  ]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [appsLoading, setAppsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = mode === "edit";
  const isDefaultRow = orgId === "default" && appId === "default";
  const isOrgRow = orgId !== "default" && appId === "default";

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const row = isEdit ? configuration : null;
    setOrgId(row?.orgId ?? "default");
    setAppId(row?.appId ?? "default");
    setLabel(row?.label ?? "");
    setIsActive(row?.isActive ?? true);
    setForm(formOf(row));
    setBranding(brandingOf(row?.showBranding));
  }, [isOpen, configuration, isEdit]);

  useEffect(() => {
    if (!isOpen || isEdit) return;
    let cancelled = false;
    setOrgsLoading(true);
    getAllOrganizations()
      .then((orgs) => {
        if (!cancelled) {
          setOrgOptions([
            DEFAULT_OPTION,
            ...orgs.map((o) => ({
              value: o.orgId,
              label: o.name,
              description: o.orgId,
            })),
          ]);
        }
      })
      .catch(() => !cancelled && setOrgOptions([DEFAULT_OPTION]))
      .finally(() => !cancelled && setOrgsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit]);

  useEffect(() => {
    if (!isOpen || isEdit) return;
    if (orgId === "default") {
      setAppOptions([DEFAULT_OPTION]);
      return;
    }
    let cancelled = false;
    setAppsLoading(true);
    getAppsByOrgSlug(orgId)
      .then((apps) => {
        if (!cancelled) {
          setAppOptions([
            {
              ...DEFAULT_OPTION,
              description: "Setiap App di organisasi ini (dihitung per App)",
            },
            ...apps.map((a) => ({
              value: a.appId,
              label: a.appName,
              description: a.appId,
            })),
          ]);
        }
      })
      .catch(() => !cancelled && setAppOptions([DEFAULT_OPTION]))
      .finally(() => !cancelled && setAppsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit, orgId]);

  const setField = (key: LimitKey, patch: Partial<LimitForm[LimitKey]>) =>
    setForm((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const limits = {} as Record<LimitKey, number | null>;
      for (const { key, label: fieldLabel, min } of LIMIT_FIELDS) {
        const field = form[key];
        // The Default row is the last level: every limit is a number there.
        limits[key] =
          field.inherit && !isDefaultRow
            ? null
            : parseLimit(fieldLabel, field.value, min);
      }
      if (isDefaultRow && branding === "inherit") {
        throw new Error("Level Default wajib memilih Tampilkan atau Sembunyikan kredit.");
      }
      const showBranding = branding === "inherit" ? null : branding === "show";
      if (
        !isDefaultRow &&
        LIMIT_FIELDS.every(({ key }) => limits[key] === null) &&
        showBranding === null
      ) {
        throw new Error(
          "Isi minimal satu nilai. Untuk mewarisi semuanya, hapus level ini.",
        );
      }
      await onSubmit({
        mode,
        orgId,
        appId,
        label: label.trim() || null,
        isActive,
        limits,
        showBranding,
      });
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const fieldsClass = "grid grid-cols-1 md:grid-cols-2 gap-4";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] w-full max-w-2xl max-h-[92vh] overflow-y-auto m-2 sm:m-4">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
            {isEdit ? "Ubah" : "Tambah"} Batas Pemakaian
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-[var(--bg-hover)] rounded transition-colors"
            disabled={isSubmitting}
          >
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <div className={fieldsClass}>
            <FancySelect
              label="Organisasi"
              value={orgId}
              onChange={(value) => {
                setOrgId(value);
                setAppId("default");
              }}
              disabled={isSubmitting || isEdit || orgsLoading}
              loading={orgsLoading}
              searchable
              options={isEdit ? [{ value: orgId, label: orgId }] : orgOptions}
            />
            <FancySelect
              label="App"
              value={appId}
              onChange={setAppId}
              disabled={
                isSubmitting || isEdit || orgId === "default" || appsLoading
              }
              loading={appsLoading}
              searchable
              options={isEdit ? [{ value: appId, label: appId }] : appOptions}
              placeholder={
                orgId === "default" ? "Pilih organisasi dulu" : "Cari App"
              }
            />
            <Input
              label="Label level (opsional)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              disabled={isSubmitting}
              placeholder="mis. Website Builder (semua tenant)"
            />
            <FancySelect
              label="Status level"
              value={isActive ? "true" : "false"}
              onChange={(value) => setIsActive(value === "true")}
              disabled={isSubmitting || isDefaultRow}
              options={[
                {
                  value: "true",
                  label: "Aktif",
                  description: "Batas level ini berlaku",
                },
                {
                  value: "false",
                  label: "Nonaktif",
                  description: "Level dilewati, batas diwarisi dari atas",
                },
              ]}
            />
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            Urutan resolusi per batas:{" "}
            <span className="font-mono">(org, app)</span> →{" "}
            <span className="font-mono">(org, default)</span> →{" "}
            <span className="font-mono">(default, default)</span>.
            {isOrgRow &&
              " Level organisasi berlaku untuk tiap App di organisasi ini secara terpisah, bukan kuota bersama."}
            {isDefaultRow &&
              " Level Default adalah level terakhir: semua batas wajib diisi."}
          </p>

          <section className="rounded-lg border border-[var(--border-default)] divide-y divide-[var(--border-default)]">
            {LIMIT_FIELDS.map(({ key, label: fieldLabel, unit, help, min }) => {
              const field = form[key];
              const inherited = field.inherit && !isDefaultRow;
              return (
                <div
                  key={key}
                  className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
                >
                  <Input
                    label={`${fieldLabel} (${unit})`}
                    type="number"
                    inputMode="numeric"
                    min={min ?? 1}
                    step={1}
                    value={inherited ? "" : field.value}
                    onChange={(e) => setField(key, { value: e.target.value })}
                    disabled={isSubmitting || inherited}
                    placeholder={inherited ? "Diwarisi dari level atas" : ""}
                    helpText={help}
                  />
                  {!isDefaultRow && (
                    <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] sm:pb-7">
                      <input
                        type="checkbox"
                        checked={field.inherit}
                        disabled={isSubmitting}
                        onChange={(e) =>
                          setField(key, { inherit: e.target.checked })
                        }
                      />
                      Warisi
                    </label>
                  )}
                </div>
              );
            })}
          </section>

          <section className="rounded-lg border border-[var(--border-default)] p-4">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Kredit &quot;Didukung Bagdja&quot; di widget
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Hanya bisa diatur di sini (org sistem), bukan oleh pemilik widget.
              Level organisasi berlaku untuk semua App di organisasi itu, kecuali
              App punya level sendiri.
            </p>
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="radiogroup"
              aria-label="Kredit Didukung Bagdja"
            >
              {BRANDING_OPTIONS.filter(
                (option) => !isDefaultRow || option.value !== "inherit",
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={branding === option.value}
                  disabled={isSubmitting}
                  onClick={() => setBranding(option.value)}
                  className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                    branding === option.value
                      ? "border-[var(--action-primary)] bg-[var(--action-primary)] text-white"
                      : "border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          {error && (
            <p className="text-sm text-red-600 break-words" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center gap-2"
            >
              <Save className="h-4 w-4" />
              {isSubmitting ? "Menyimpan…" : isEdit ? "Simpan" : "Tambah"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
