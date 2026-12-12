"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit2,
  Gauge,
  Plus,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import DataGrid, {
  type FilterField,
  type GridAction,
  type GridColumn,
} from "@/components/DataGrid";
import ConfirmModal from "@/components/ConfirmModal";
import AlertModal, { type AlertType } from "@/components/AlertModal";
import KnowledgeLimitModal, {
  LIMIT_FIELDS,
  type KnowledgeLimitSubmit,
  type LimitKey,
} from "@/components/KnowledgeLimitModal";
import { Button } from "@/ui/button";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";
import {
  createLimitConfiguration,
  deleteLimitConfiguration,
  getEffectiveLimits,
  getLimitConfigurations,
  updateLimitConfiguration,
  type EffectiveLimits,
  type LimitConfiguration,
  type LimitSource,
} from "@/lib/knowledge-limits-api";

const filters: FilterField[] = [
  {
    key: "orgId",
    label: "Org ID",
    type: "text",
    placeholder: "slug org atau 'default'",
  },
  {
    key: "appId",
    label: "App ID",
    type: "text",
    placeholder: "slug App atau 'default'",
  },
];

const SCOPE_LABEL: Record<LimitSource["scope"], string> = {
  default: "Default",
  org: "Organisasi",
  app: "App",
  "built-in": "Bawaan service",
};

const MB = 1024 * 1024;

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function formatNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

function formatBytes(bytes: number): string {
  if (bytes < MB) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * MB) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / (1024 * MB)).toFixed(2)} GB`;
}

function formatLimit(key: LimitKey, value: number): string {
  if (key === "maxStorageMb") {
    return value >= 1024
      ? `${(value / 1024).toLocaleString("id-ID", { maximumFractionDigits: 1 })} GB`
      : `${formatNumber(value)} MB`;
  }
  return formatNumber(value);
}

function ScopeCell({ row }: { row: LimitConfiguration }) {
  return (
    <div className="flex flex-col">
      <span className="text-sm font-medium text-[var(--text-primary)]">
        {SCOPE_LABEL[row.scope]}
      </span>
      <span className="font-mono text-xs text-[var(--text-secondary)]">
        {row.orgId} / {row.appId}
      </span>
      {row.label && (
        <span className="text-xs text-[var(--text-secondary)]">
          {row.label}
        </span>
      )}
    </div>
  );
}

function LimitCell({
  field,
  value,
}: {
  field: LimitKey;
  value: number | null;
}) {
  if (value === null) {
    return (
      <span className="text-xs italic text-[var(--text-secondary)]">
        warisi
      </span>
    );
  }
  return (
    <span className="text-sm text-[var(--text-primary)]">
      {formatLimit(field, value)}
    </span>
  );
}

/** Pemakaian vs batas efektif satu App, dengan asal level tiap batas. */
function EffectiveLimitsPanel() {
  const [orgId, setOrgId] = useState("");
  const [appId, setAppId] = useState("");
  const [orgOptions, setOrgOptions] = useState<FancySelectOption[]>([]);
  const [appOptions, setAppOptions] = useState<FancySelectOption[]>([]);
  const [result, setResult] = useState<EffectiveLimits | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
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
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    getAppsByOrgSlug(orgId)
      .then((apps) => {
        if (!cancelled)
          setAppOptions(
            apps.map((a) => ({
              value: a.appId,
              label: a.appName,
              description: a.appId,
            })),
          );
      })
      .catch(() => {
        if (!cancelled) setAppOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  const check = async () => {
    if (!orgId || !appId) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await getEffectiveLimits(orgId, appId));
    } catch (e) {
      setError(errorText(e));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const rows = result
    ? ([
        {
          key: "maxDocuments",
          used: result.usage.documentCount,
          limit: result.maxDocuments,
          usedText: formatNumber(result.usage.documentCount),
        },
        {
          key: "maxFolders",
          used: result.usage.folderCount,
          limit: result.maxFolders,
          usedText: formatNumber(result.usage.folderCount),
        },
        {
          key: "maxStorageMb",
          used: result.usage.storageBytes,
          limit: result.maxStorageMb * MB,
          usedText: formatBytes(result.usage.storageBytes),
        },
        {
          key: "maxAsksPerDay",
          used: result.usage.asksToday,
          limit: result.maxAsksPerDay,
          usedText: formatNumber(result.usage.asksToday),
        },
      ] as const)
    : [];

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">
        Batas efektif
      </h2>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Pilih organisasi dan App untuk melihat batas yang benar-benar berlaku,
        asal levelnya, dan pemakaian saat ini.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <FancySelect
          label="Organisasi"
          value={orgId}
          onChange={(value) => {
            setOrgId(value);
            setAppId("");
            setAppOptions([]);
            setResult(null);
          }}
          options={orgOptions}
          searchable
          placeholder="Pilih organisasi"
        />
        <FancySelect
          label="App"
          value={appId}
          onChange={setAppId}
          options={appOptions}
          searchable
          disabled={!orgId}
          placeholder="Pilih App"
        />
        <Button
          type="button"
          onClick={() => void check()}
          disabled={!orgId || !appId || busy}
          className="flex items-center justify-center gap-2"
        >
          <Search className="h-4 w-4" />
          {busy ? "Memeriksa…" : "Periksa"}
        </Button>
      </div>
      {error && (
        <p className="mt-3 text-sm text-red-600 break-words">{error}</p>
      )}
      {result && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {rows.map(({ key, used, limit, usedText }) => {
            const field = LIMIT_FIELDS.find((f) => f.key === key);
            const source = result.sources[key];
            const percent = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
            const barColor =
              percent >= 90
                ? "bg-red-500"
                : percent >= 70
                  ? "bg-amber-500"
                  : "bg-[var(--action-primary)]";
            return (
              <div
                key={key}
                className="rounded-lg border border-[var(--border-default)] p-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  {field?.label}
                </p>
                <p className="mt-1 text-sm text-[var(--text-primary)]">
                  {usedText}{" "}
                  <span className="text-[var(--text-secondary)]">
                    / {formatLimit(key, result[key])}
                  </span>
                </p>
                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]"
                  role="progressbar"
                  aria-valuenow={Math.round(percent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className={`h-full ${barColor}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Dari level{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {SCOPE_LABEL[source.scope]}
                  </span>{" "}
                  {source.scope !== "built-in" && (
                    <span className="font-mono">
                      ({source.orgId} / {source.appId})
                    </span>
                  )}
                </p>
              </div>
            );
          })}
          <div className="rounded-lg border border-[var(--border-default)] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Kredit &quot;Didukung Bagdja&quot;
            </p>
            <p className="mt-1 text-sm text-[var(--text-primary)]">
              {result.showBranding ? "Tampil" : "Disembunyikan"}
            </p>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Dari level{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {SCOPE_LABEL[result.sources.showBranding.scope]}
              </span>{" "}
              {result.sources.showBranding.scope !== "built-in" && (
                <span className="font-mono">
                  ({result.sources.showBranding.orgId} /{" "}
                  {result.sources.showBranding.appId})
                </span>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Infrastructure › Knowledge Config › Batas Pemakaian (plan/knowledge-service/execution-plan.md Fase 2.5, D22):
 * batas dokumen, storage, dan pertanyaan per hari, bertingkat Default → organisasi → App.
 */
export default function KnowledgeLimitsPanel() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [modal, setModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    row: LimitConfiguration | null;
  }>({ open: false, mode: "create", row: null });
  const [deleteTarget, setDeleteTarget] = useState<LimitConfiguration | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    type: AlertType;
    title: string;
    message: string;
  }>({ isOpen: false, type: "info", title: "", message: "" });

  const showAlert = (type: AlertType, title: string, message: string) =>
    setAlert({ isOpen: true, type, title, message });

  const fetchData = useCallback(
    async (params?: { filter?: Record<string, string> }) => {
      const filter = params?.filter ?? {};
      const data = await getLimitConfigurations({
        orgId: filter.orgId || undefined,
        appId: filter.appId || undefined,
      });
      return {
        data,
        meta: {
          totalItems: data.length,
          itemCount: data.length,
          itemsPerPage: data.length || 1,
          totalPages: 1,
          currentPage: 1,
        },
      };
    },
    [],
  );

  const handleSubmit = async (submit: KnowledgeLimitSubmit) => {
    const { orgId, appId, limits, showBranding } = submit;
    if (submit.mode === "create") {
      await createLimitConfiguration({
        orgId,
        appId,
        label: submit.label,
        isActive: submit.isActive,
        ...limits,
        showBranding,
      });
    } else {
      await updateLimitConfiguration(orgId, appId, {
        label: submit.label,
        isActive: submit.isActive,
        ...limits,
        showBranding,
      });
    }
    setRefreshTrigger((n) => n + 1);
    showAlert(
      "success",
      "Tersimpan",
      `Batas ${orgId} / ${appId} disimpan. Berlaku paling lambat 1 menit.`,
    );
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteLimitConfiguration(deleteTarget.orgId, deleteTarget.appId);
      setDeleteTarget(null);
      setRefreshTrigger((n) => n + 1);
      showAlert(
        "success",
        "Dihapus",
        "Level ini kembali mewarisi semua batas dari level di atasnya.",
      );
    } catch (error) {
      showAlert("error", "Gagal menghapus", errorText(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const actions: GridAction[] = [
    {
      label: "",
      icon: <Plus className="w-4 h-4" />,
      onClick: () => setModal({ open: true, mode: "create", row: null }),
      variant: "secondary",
    },
  ];

  const columns: GridColumn[] = [
    {
      key: "scope",
      label: "Level",
      render: (_, row) => <ScopeCell row={row as LimitConfiguration} />,
    },
    ...LIMIT_FIELDS.map(({ key, label }): GridColumn => ({
      key,
      label,
      render: (_, row) => (
        <LimitCell field={key} value={(row as LimitConfiguration)[key]} />
      ),
    })),
    {
      key: "showBranding",
      label: "Kredit Bagdja",
      render: (value) =>
        value === null || value === undefined ? (
          <span className="text-xs italic text-[var(--text-secondary)]">
            warisi
          </span>
        ) : (
          <span className="text-sm text-[var(--text-primary)]">
            {value ? "Tampil" : "Disembunyikan"}
          </span>
        ),
    },
    {
      key: "updatedAt",
      label: "Diubah",
      render: (value) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {value ? new Date(String(value)).toLocaleString() : "—"}
        </span>
      ),
    },
    {
      key: "isActive",
      label: "Status",
      render: (value) =>
        value ? (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-500/10 text-green-600 text-[10px] font-bold uppercase rounded-md border border-green-500/20">
            <CheckCircle2 className="w-3 h-3" /> Aktif
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-500/10 text-red-600 text-[10px] font-bold uppercase rounded-md border border-red-500/20">
            <XCircle className="w-3 h-3" /> Nonaktif
          </span>
        ),
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => {
        const config = row as LimitConfiguration;
        return (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                setModal({ open: true, mode: "edit", row: config })
              }
              className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-primary/10 hover:text-primary"
              title="Ubah"
            >
              <Edit2 className="h-4 w-4" />
            </button>
            {config.scope !== "default" && (
              <button
                type="button"
                onClick={() => setDeleteTarget(config)}
                className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-500"
                title="Hapus"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] shadow-sm overflow-y-auto p-3 sm:p-5 h-[calc(100vh-180px)]">
        <DataGrid
          title="Batas Pemakaian"
          description="Dokumen, folder, storage, dan pertanyaan per hari per App. Default → organisasi (berlaku untuk tiap App) → App. Kosong = warisi."
          columns={columns}
          actions={actions}
          fetchData={fetchData}
          filterFields={filters}
          refreshTrigger={refreshTrigger}
          emptyState={{
            title: "Belum ada batas",
            description:
              "Baris Default dibuat oleh migration knowledge-service. Jalankan migration bila daftar ini kosong.",
            icon: (
              <Gauge className="w-12 h-12 text-[var(--text-secondary)] opacity-20" />
            ),
          }}
          fullHeight
          isScrollable
        />
      </div>

      <EffectiveLimitsPanel />

      <KnowledgeLimitModal
        isOpen={modal.open}
        mode={modal.mode}
        configuration={modal.row}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSubmit}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus batas level ini?"
        message="Level ini akan mewarisi semua batas dari level di atasnya."
        detail={
          deleteTarget
            ? `${deleteTarget.orgId} / ${deleteTarget.appId}`
            : undefined
        }
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={isDeleting}
      />

      <AlertModal
        isOpen={alert.isOpen}
        onClose={() => setAlert((prev) => ({ ...prev, isOpen: false }))}
        type={alert.type}
        title={alert.title}
        message={alert.message}
      />
    </>
  );
}
