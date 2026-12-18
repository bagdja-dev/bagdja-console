"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AudioLines,
  CheckCircle2,
  Captions,
  Edit2,
  MessageSquareText,
  Mic,
  Plus,
  Star,
  Trash2,
  Wand2,
  XCircle,
} from "lucide-react";
import DataGrid, {
  type FilterField,
  type GridAction,
  type GridColumn,
} from "@/components/DataGrid";
import AitoolsLimitModal, {
  type AitoolsLimitSubmit,
} from "@/components/AitoolsLimitModal";
import AitoolsModelModal, {
  type AitoolsModelSubmit,
} from "@/components/AitoolsModelModal";
import ConfirmModal from "@/components/ConfirmModal";
import AitoolsEngineModelsCard from "@/components/AitoolsEngineModelsCard";
import EffectiveAitoolsConfigPanel from "@/components/EffectiveAitoolsConfigPanel";
import AlertModal, { type AlertType } from "@/components/AlertModal";
import { useLayout } from "@/context/LayoutContext";
import {
  CAPABILITY_INFO,
  createAitoolsConfiguration,
  createAitoolsModel,
  deleteAitoolsConfiguration,
  deleteAitoolsModel,
  getAitoolsConfigurations,
  getAitoolsModels,
  JSON_MODE_INFO,
  updateAitoolsConfiguration,
  updateAitoolsModel,
  type AitoolsCapability,
  type AitoolsConfiguration,
  type AitoolsModel,
  type CredentialScope,
} from "@/lib/aitools-configurations-api";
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

const SCOPE_LABEL: Record<CredentialScope, string> = {
  default: "Default",
  org: "Organisasi",
  app: "App",
};

/** One tab per capability with an endpoint; OCR, vision and embedding join here later. */
const TABS: Array<{ key: AitoolsCapability; icon: typeof AudioLines }> = [
  { key: "tts", icon: AudioLines },
  { key: "vc", icon: Mic },
  { key: "stt", icon: Captions },
  { key: "llm", icon: MessageSquareText },
];

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function formatNumber(value: number | null): string {
  return value === null ? "warisi" : value.toLocaleString("id-ID");
}

function listResult<T>(data: T[]) {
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
}

function LevelCell({
  row,
}: {
  row: { scope: CredentialScope; orgId: string; appId: string };
}) {
  return (
    <div className="flex flex-col">
      <span className="text-sm font-medium text-[var(--text-primary)]">
        {SCOPE_LABEL[row.scope]}
      </span>
      <span className="font-mono text-xs text-[var(--text-secondary)]">
        {row.orgId} / {row.appId}
      </span>
    </div>
  );
}

function ModelCell({ row }: { row: AitoolsModel }) {
  return (
    <div className="flex flex-col max-w-[320px]">
      <span className="flex items-center gap-1 font-mono text-xs text-[var(--text-primary)] break-all">
        {row.isDefault && (
          <Star
            className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
            aria-label="Model default level ini"
          />
        )}
        {row.modelId}
      </span>
      {row.label && (
        <span className="text-xs text-[var(--text-secondary)]">
          {row.label}
        </span>
      )}
    </div>
  );
}

function ConnectionCell({ row }: { row: AitoolsModel }) {
  if (row.provider === "onnx")
    return (
      <span className="text-xs text-[var(--text-secondary)]">
        engine internal
      </span>
    );
  return (
    <div className="flex flex-col max-w-[260px]">
      <span className="text-xs text-[var(--text-primary)] break-all">
        {row.baseUrl}
      </span>
      <span className="text-[10px] text-[var(--text-secondary)]">
        {row.apiKeySet
          ? `key tersimpan …${row.apiKeyLast4 ?? "••••"}`
          : "tanpa key"}
      </span>
    </div>
  );
}

function VoiceCell({ row }: { row: AitoolsModel }) {
  if (row.capability === "llm") {
    const mode = row.options.jsonMode ?? "json_schema";
    return (
      <span
        className="text-xs text-[var(--text-primary)]"
        title={JSON_MODE_INFO[mode].description}
      >
        {JSON_MODE_INFO[mode].label}
      </span>
    );
  }
  if (row.capability === "vc") {
    // Karakter milik App (AIT-D19): infra hanya melihat jumlahnya.
    const count = row.options.targets?.length ?? 0;
    return (
      <span className="text-xs text-[var(--text-secondary)]">
        {count > 0 ? `${count} karakter milik App` : "—"}
      </span>
    );
  }
  const allowed = row.options.allowedVoices?.length ?? 0;
  return (
    <div className="flex flex-col">
      <span className="text-xs text-[var(--text-primary)]">
        {row.options.defaultVoice ?? "bawaan model"}
      </span>
      <span className="text-[10px] text-[var(--text-secondary)]">
        {allowed > 0 ? `${allowed} suara diizinkan` : "semua suara"} ·{" "}
        {row.options.defaultFormat ?? "wav"}
      </span>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-500/10 text-green-600 text-[10px] font-bold uppercase rounded-md border border-green-500/20">
      <CheckCircle2 className="w-3 h-3" /> Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-500/10 text-red-600 text-[10px] font-bold uppercase rounded-md border border-red-500/20">
      <XCircle className="w-3 h-3" /> Nonaktif
    </span>
  );
}

function RowActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={onEdit}
        className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-primary/10 hover:text-primary"
        title="Ubah"
      >
        <Edit2 className="h-4 w-4" />
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-500"
          title="Hapus"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

type DeleteTarget =
  | { kind: "model"; row: AitoolsModel }
  | { kind: "limit"; row: AitoolsConfiguration };

export default function AitoolsConfigPage() {
  const [capability, setCapability] = useState<AitoolsCapability>("tts");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [modelModal, setModelModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    row: AitoolsModel | null;
  }>({ open: false, mode: "create", row: null });
  const [limitModal, setLimitModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    row: AitoolsConfiguration | null;
  }>({ open: false, mode: "create", row: null });
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    type: AlertType;
    title: string;
    message: string;
  }>({ isOpen: false, type: "info", title: "", message: "" });

  const info = CAPABILITY_INFO[capability];
  const { setTopbarContent } = useLayout();
  const headerRef = useRef<HTMLDivElement>(null);
  const headerVisibleRef = useRef(true);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting === headerVisibleRef.current) return;
        headerVisibleRef.current = entry.isIntersecting;
        setTopbarContent(
          entry.isIntersecting ? null : (
            <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left-4 duration-300">
              <div className="p-1.5 bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)]">
                <Wand2 className="h-4 w-4 text-[var(--action-primary)]" />
              </div>
              <div className="flex flex-col">
                <h1 className="text-sm font-bold text-[var(--text-primary)] leading-none">
                  AI Tools Config
                </h1>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Model & batas per level aitools-service
                </p>
              </div>
            </div>
          ),
        );
      },
      { threshold: 0, rootMargin: "-64px 0px 0px 0px" },
    );
    if (headerRef.current) observer.observe(headerRef.current);
    return () => {
      observer.disconnect();
      setTopbarContent(null);
    };
  }, [setTopbarContent]);

  const showAlert = (type: AlertType, title: string, message: string) =>
    setAlert({ isOpen: true, type, title, message });

  const fetchModels = useCallback(
    async (params?: { filter?: Record<string, string> }) => {
      const filter = params?.filter ?? {};
      return listResult(
        await getAitoolsModels({
          orgId: filter.orgId || undefined,
          appId: filter.appId || undefined,
          capability,
        }),
      );
    },
    [capability],
  );

  const fetchLimits = useCallback(
    async (params?: { filter?: Record<string, string> }) => {
      const filter = params?.filter ?? {};
      return listResult(
        await getAitoolsConfigurations({
          orgId: filter.orgId || undefined,
          appId: filter.appId || undefined,
          capability,
        }),
      );
    },
    [capability],
  );

  const saved = (what: string) => {
    setRefreshTrigger((n) => n + 1);
    showAlert(
      "success",
      "Tersimpan",
      `${what} disimpan. App memakainya paling lambat 60 detik.`,
    );
  };

  const handleModelSubmit = async ({
    mode,
    key,
    settings,
  }: AitoolsModelSubmit) => {
    if (mode === "create") await createAitoolsModel({ ...key, ...settings });
    else await updateAitoolsModel(key, settings);
    saved(`${key.modelId} di ${key.orgId} / ${key.appId}`);
  };

  const handleLimitSubmit = async (submit: AitoolsLimitSubmit) => {
    const { orgId, appId } = submit;
    const limits = {
      isActive: submit.isActive,
      maxUnitsPerRequest: submit.maxUnitsPerRequest,
      maxUnitsPerDay: submit.maxUnitsPerDay,
    };
    if (submit.mode === "create") {
      await createAitoolsConfiguration({
        orgId,
        appId,
        capability: submit.capability,
        ...(submit.label ? { label: submit.label } : {}),
        ...limits,
      });
    } else {
      await updateAitoolsConfiguration(orgId, appId, submit.capability, {
        label: submit.label,
        ...limits,
      });
    }
    saved(`Batas ${orgId} / ${appId}`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const { row } = deleteTarget;
      if (deleteTarget.kind === "model") {
        await deleteAitoolsModel({
          orgId: row.orgId,
          appId: row.appId,
          capability: row.capability,
          modelId: deleteTarget.row.modelId,
        });
      } else {
        await deleteAitoolsConfiguration(row.orgId, row.appId, row.capability);
      }
      setDeleteTarget(null);
      setRefreshTrigger((n) => n + 1);
      showAlert(
        "success",
        "Dihapus",
        deleteTarget.kind === "model"
          ? "Bila model yang sama ada di level atas, itu yang dipakai lagi."
          : "Level ini kembali mewarisi batas dari level di atasnya.",
      );
    } catch (error) {
      showAlert("error", "Gagal menghapus", errorText(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const modelColumns: GridColumn[] = [
    {
      key: "scope",
      label: "Level",
      render: (_, row) => <LevelCell row={row as AitoolsModel} />,
    },
    {
      key: "modelId",
      label: "Model",
      render: (_, row) => <ModelCell row={row as AitoolsModel} />,
    },
    {
      key: "connection",
      label: "Koneksi",
      render: (_, row) => <ConnectionCell row={row as AitoolsModel} />,
    },
    ...(capability === "stt"
      ? []
      : [
          {
            key: "voice",
            label:
              capability === "vc"
                ? "Karakter"
                : capability === "llm"
                  ? "JSON mode"
                  : "Suara",
            render: (_: unknown, row: unknown) => (
              <VoiceCell row={row as AitoolsModel} />
            ),
          },
        ]),
    {
      key: "isActive",
      label: "Status",
      render: (value) => <StatusBadge active={Boolean(value)} />,
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => {
        const model = row as AitoolsModel;
        return (
          <RowActions
            onEdit={() =>
              setModelModal({ open: true, mode: "edit", row: model })
            }
            onDelete={() => setDeleteTarget({ kind: "model", row: model })}
          />
        );
      },
    },
  ];

  const limitColumns: GridColumn[] = [
    {
      key: "scope",
      label: "Level",
      render: (_, row) => {
        const config = row as AitoolsConfiguration;
        return (
          <div className="flex flex-col">
            <LevelCell row={config} />
            {config.label && (
              <span className="text-xs text-[var(--text-secondary)]">
                {config.label}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "maxUnitsPerRequest",
      label: "Per permintaan",
      render: (value) => (
        <span className="text-xs text-[var(--text-primary)]">
          {formatNumber(value as number | null)} {info.unit}
        </span>
      ),
    },
    {
      key: "maxUnitsPerDay",
      label: "Per hari per App",
      render: (value) => (
        <span className="text-xs text-[var(--text-primary)]">
          {formatNumber(value as number | null)} {info.unit}
        </span>
      ),
    },
    {
      key: "isActive",
      label: "Status",
      render: (value) => <StatusBadge active={Boolean(value)} />,
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => {
        const config = row as AitoolsConfiguration;
        return (
          <RowActions
            onEdit={() =>
              setLimitModal({ open: true, mode: "edit", row: config })
            }
            onDelete={
              config.scope === "default"
                ? undefined
                : () => setDeleteTarget({ kind: "limit", row: config })
            }
          />
        );
      },
    },
  ];

  const addAction = (onClick: () => void): GridAction[] => [
    {
      label: "",
      icon: <Plus className="w-4 h-4" />,
      onClick,
      variant: "secondary",
    },
  ];

  return (
    <div className="flex flex-col min-h-full space-y-6">
      <div ref={headerRef} className="flex-shrink-0">
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          AI Tools Config
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          Model dan batas pemakaian aitools-service per kemampuan (konversi AI:
          teks jadi suara, ganti suara rekaman, nanti transkripsi, OCR, dan
          embedding). Tiap level (Default, organisasi, App) bisa menambah model
          dengan koneksi dan API key sendiri; App memakai gabungan model ketiga
          levelnya. API key disimpan terenkripsi dan tidak pernah ditampilkan.
        </p>
      </div>

      <div className="border-b border-[var(--border-default)] overflow-x-auto">
        <nav className="flex gap-6 min-w-max" aria-label="AI Tools Config">
          {TABS.map(({ key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setCapability(key)}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                capability === key
                  ? "border-[var(--action-primary)] text-[var(--action-primary)]"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {CAPABILITY_INFO[key].title}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] shadow-sm overflow-y-auto p-3 sm:p-5 h-[70vh] min-h-[420px]">
        <DataGrid
          key={`models-${capability}`}
          title={`Model ${info.title}`}
          description={
            capability === "vc"
              ? `${info.description}. Satu baris = model VC yang boleh dipakai di satu level (Default / Org / App). ★ = model default level itu. Karakter suaranya diatur tiap App sendiri.`
              : capability === "stt"
                ? `${info.description}. Satu baris = satu model di satu level, dengan koneksinya sendiri. ★ = model default level itu. Bahasa & format dipilih App per permintaan.`
                : capability === "llm"
                  ? `${info.description}. Satu level boleh punya beberapa model; App memilih lewat model, ★ = model bila App tidak menyebutnya. Batas dalam token.`
                  : `${info.description}. Satu baris = satu model di satu level, dengan koneksinya sendiri. ★ = model default level itu.`
          }
          columns={modelColumns}
          actions={addAction(() =>
            setModelModal({ open: true, mode: "create", row: null }),
          )}
          fetchData={fetchModels}
          filterFields={filters}
          refreshTrigger={refreshTrigger}
          emptyState={{
            title: `Belum ada model ${info.title}`,
            description:
              capability === "vc"
                ? "Klik + lalu pilih model onnx/openvoice-v2-vc di level Default (semua App) atau di org / App tertentu."
                : capability === "stt"
                  ? "Klik + lalu pilih Groq (groq/whisper-large-v3-turbo, perlu API key) atau Internal (onnx/whisper-small) di level Default atau org / App tertentu."
                  : capability === "llm"
                    ? "Klik + lalu pilih provider (NVIDIA NIM, Groq, OpenAI, OpenRouter, Gemini) dengan API key-nya, di level Default atau org / App tertentu."
                    : "Jalankan migration aitools-service: model Default disalin otomatis. Tambah model per level dari tombol +.",
            icon: (
              <Wand2 className="w-12 h-12 text-[var(--text-secondary)] opacity-20" />
            ),
          }}
          fullHeight
          isScrollable
        />
      </div>

      <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] shadow-sm p-3 sm:p-5">
        <DataGrid
          key={`limits-${capability}`}
          title="Batas pemakaian"
          description="Per level; kosong = warisi dari level di atas, tiap batas sendiri-sendiri."
          columns={limitColumns}
          actions={addAction(() =>
            setLimitModal({ open: true, mode: "create", row: null }),
          )}
          fetchData={fetchLimits}
          filterFields={filters}
          refreshTrigger={refreshTrigger}
          emptyState={{
            title: "Belum ada batas",
            description: "Baris Default dibuat oleh migration.",
            icon: (
              <Wand2 className="w-12 h-12 text-[var(--text-secondary)] opacity-20" />
            ),
          }}
        />
      </div>

      {/* LLM tidak pernah dijalankan engine (AIT-D21). */}
      {capability !== "llm" && <AitoolsEngineModelsCard />}

      <EffectiveAitoolsConfigPanel
        capability={capability}
        refreshTrigger={refreshTrigger}
      />

      <AitoolsModelModal
        isOpen={modelModal.open}
        capability={capability}
        mode={modelModal.mode}
        model={modelModal.row}
        onClose={() => setModelModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleModelSubmit}
      />

      <AitoolsLimitModal
        isOpen={limitModal.open}
        capability={capability}
        mode={limitModal.mode}
        configuration={limitModal.row}
        onClose={() => setLimitModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleLimitSubmit}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={
          deleteTarget?.kind === "model"
            ? `Hapus model dari level ini?`
            : `Hapus batas ${info.title}?`
        }
        message={
          deleteTarget?.kind === "model"
            ? `App di level ini kembali memakai model yang sama dari level di atasnya, bila ada.${
                (deleteTarget.row.options.targets?.length ?? 0) > 0
                  ? ` ${deleteTarget.row.options.targets?.length} karakter milik App di baris ini ikut terhapus.`
                  : ""
              }`
            : "Level ini akan mewarisi batas dari level di atasnya."
        }
        detail={
          deleteTarget
            ? `${deleteTarget.row.orgId} / ${deleteTarget.row.appId}${deleteTarget.kind === "model" ? ` · ${deleteTarget.row.modelId}` : ""}`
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
    </div>
  );
}
