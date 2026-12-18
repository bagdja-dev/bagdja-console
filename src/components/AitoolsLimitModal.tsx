"use client";

import { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";
import {
  CAPABILITY_INFO,
  type AitoolsCapability,
  type AitoolsConfiguration,
} from "@/lib/aitools-configurations-api";

const DEFAULT_OPTION: FancySelectOption = {
  value: "default",
  label: "Default",
  description: "Berlaku untuk semua organisasi / App",
};

export type AitoolsLimitSubmit = {
  mode: "create" | "edit";
  capability: AitoolsCapability;
  orgId: string;
  appId: string;
  label: string | null;
  isActive: boolean;
  maxUnitsPerRequest: number | null;
  maxUnitsPerDay: number | null;
};

interface AitoolsLimitModalProps {
  isOpen: boolean;
  capability: AitoolsCapability;
  mode: "create" | "edit";
  configuration: AitoolsConfiguration | null;
  onClose: () => void;
  onSubmit: (submit: AitoolsLimitSubmit) => Promise<void>;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/** "" = warisi level di atasnya. */
function limitValue(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(
      "Batas harus bilangan bulat ≥ 1, atau kosong untuk mewarisi",
    );
  }
  return parsed;
}

/** Limits of one level; each limit is inherited on its own when empty. */
export default function AitoolsLimitModal({
  isOpen,
  capability,
  mode,
  configuration,
  onClose,
  onSubmit,
}: AitoolsLimitModalProps) {
  const [orgId, setOrgId] = useState("default");
  const [appId, setAppId] = useState("default");
  const [label, setLabel] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [maxPerRequest, setMaxPerRequest] = useState("");
  const [maxPerDay, setMaxPerDay] = useState("");
  const [orgOptions, setOrgOptions] = useState<FancySelectOption[]>([]);
  const [appOptions, setAppOptions] = useState<FancySelectOption[]>([
    DEFAULT_OPTION,
  ]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [appsLoading, setAppsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = mode === "edit";
  const isDefaultLevel = orgId === "default" && appId === "default";
  const info = CAPABILITY_INFO[capability];

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const row = isEdit ? configuration : null;
    setOrgId(row?.orgId ?? "");
    setAppId(row?.appId ?? "default");
    setLabel(row?.label ?? "");
    setIsActive(row?.isActive ?? true);
    setMaxPerRequest(
      row?.maxUnitsPerRequest ? String(row.maxUnitsPerRequest) : "",
    );
    setMaxPerDay(row?.maxUnitsPerDay ? String(row.maxUnitsPerDay) : "");
  }, [isOpen, configuration, isEdit]);

  // The Default level always exists (seeded); new rows are for an org or an App.
  useEffect(() => {
    if (!isOpen || isEdit) return;
    let cancelled = false;
    setOrgsLoading(true);
    getAllOrganizations()
      .then((orgs) => {
        if (!cancelled)
          setOrgOptions(
            orgs.map((o) => ({
              value: o.orgId,
              label: o.name,
              description: o.orgId,
            })),
          );
      })
      .catch(() => !cancelled && setOrgOptions([]))
      .finally(() => !cancelled && setOrgsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit]);

  useEffect(() => {
    if (!isOpen || isEdit || !orgId) return;
    let cancelled = false;
    setAppsLoading(true);
    getAppsByOrgSlug(orgId)
      .then((apps) => {
        if (!cancelled) {
          setAppOptions([
            { ...DEFAULT_OPTION, description: "Semua App di organisasi ini" },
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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (!orgId) throw new Error("Pilih organisasi");
      await onSubmit({
        mode,
        capability,
        orgId,
        appId,
        label: label.trim() || null,
        isActive,
        maxUnitsPerRequest: limitValue(maxPerRequest),
        maxUnitsPerDay: limitValue(maxPerDay),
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
            {isEdit ? "Ubah" : "Tambah"} batas {info.title}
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
              placeholder="Pilih organisasi"
            />
            <FancySelect
              label="App"
              value={appId}
              onChange={setAppId}
              disabled={isSubmitting || isEdit || !orgId || appsLoading}
              loading={appsLoading}
              searchable
              options={isEdit ? [{ value: appId, label: appId }] : appOptions}
            />
            <Input
              label="Label (opsional)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              disabled={isSubmitting}
              placeholder="mis. Kuota paket Pro"
            />
            <FancySelect
              label="Status"
              value={isActive ? "true" : "false"}
              onChange={(value) => setIsActive(value === "true")}
              disabled={isSubmitting || isDefaultLevel}
              options={[
                { value: "true", label: "Aktif" },
                {
                  value: "false",
                  label: "Nonaktif",
                  description: "Semua batas diambil dari level di atas",
                },
              ]}
            />
            <Input
              label={`Maks. ${info.unit} per permintaan`}
              type="number"
              min={1}
              max={4096}
              value={maxPerRequest}
              onChange={(e) => setMaxPerRequest(e.target.value)}
              disabled={isSubmitting}
              placeholder="Kosong = warisi"
            />
            <Input
              label={`Maks. ${info.unit} per hari per App`}
              type="number"
              min={1}
              value={maxPerDay}
              onChange={(e) => setMaxPerDay(e.target.value)}
              disabled={isSubmitting}
              placeholder="Kosong = warisi / tanpa batas"
              helpText="Hari bisnis WIB; lewat batas → 429"
            />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Tiap batas diwarisi sendiri-sendiri: App → organisasi → Default.
          </p>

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
