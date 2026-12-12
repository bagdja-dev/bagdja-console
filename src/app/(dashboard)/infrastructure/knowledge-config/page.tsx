"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  CheckCircle2,
  Edit2,
  Gauge,
  MessageSquareText,
  Plus,
  ScanSearch,
  Trash2,
  XCircle,
} from "lucide-react";
import DataGrid, {
  type FilterField,
  type GridAction,
  type GridColumn,
} from "@/components/DataGrid";
import KnowledgeModelModal, {
  SECTION_TITLE,
  type KnowledgeModelSection,
  type KnowledgeModelSubmit,
} from "@/components/KnowledgeModelModal";
import ConfirmModal from "@/components/ConfirmModal";
import EffectiveLlmConfigPanel from "@/components/EffectiveLlmConfigPanel";
import KnowledgeLimitsPanel from "@/components/KnowledgeLimitsPanel";
import AlertModal, { type AlertType } from "@/components/AlertModal";
import { useLayout } from "@/context/LayoutContext";
import {
  createLlmConfiguration,
  deleteLlmConfiguration,
  getLlmConfigurations,
  getReindexImpact,
  reindexOutdatedDocuments,
  updateLlmConfiguration,
  type LlmConfiguration,
  type ReindexImpact,
} from "@/lib/llm-configurations-api";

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

const SCOPE_LABEL: Record<LlmConfiguration["scope"], string> = {
  default: "Default",
  org: "Organisasi",
  app: "App",
};

/** Model tabs edit one section of llm_configuration; "limits" edits knowledge_limit_configuration. */
type PageTab = KnowledgeModelSection | "limits";

const LIMITS_TITLE = "Batas Pemakaian";

const TABS: Array<{
  key: KnowledgeModelSection;
  icon: typeof MessageSquareText;
  description: string;
}> = [
  {
    key: "chat",
    icon: MessageSquareText,
    description: "Model yang menyusun jawaban dari potongan dokumen",
  },
  {
    key: "embed",
    icon: ScanSearch,
    description:
      "Model yang mengubah dokumen & pertanyaan jadi vektor untuk pencarian",
  },
];

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function ScopeCell({ row }: { row: LlmConfiguration }) {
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

function ModelCell({
  model,
  provider,
  apiKeySet,
}: {
  model: string;
  provider: string;
  apiKeySet: boolean;
}) {
  return (
    <div className="flex flex-col max-w-[280px]">
      <span className="font-mono text-xs text-[var(--text-primary)] break-all">
        {model}
      </span>
      <span className="text-[10px] text-[var(--text-secondary)]">
        {provider}
        {apiKeySet ? " · key tersimpan" : " · tanpa key"}
      </span>
    </div>
  );
}

function hasSection(row: LlmConfiguration, section: KnowledgeModelSection) {
  return section === "chat" ? Boolean(row.chat) : Boolean(row.embed);
}

type DeleteTarget = { row: LlmConfiguration; section: KnowledgeModelSection };

export default function KnowledgeConfigPage() {
  const [pageTab, setPageTab] = useState<PageTab>("chat");
  // Model tabs only; while "limits" is open the model grid is not rendered.
  const tab: KnowledgeModelSection = pageTab === "limits" ? "chat" : pageTab;
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [modal, setModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    row: LlmConfiguration | null;
  }>({ open: false, mode: "create", row: null });
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [reindexPrompt, setReindexPrompt] = useState<{
    orgId: string;
    appId: string;
    impact: ReindexImpact;
  } | null>(null);
  const [isReindexing, setIsReindexing] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    type: AlertType;
    title: string;
    message: string;
  }>({ isOpen: false, type: "info", title: "", message: "" });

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
                <BrainCircuit className="h-4 w-4 text-[var(--action-primary)]" />
              </div>
              <div className="flex flex-col">
                <h1 className="text-sm font-bold text-[var(--text-primary)] leading-none">
                  Knowledge Config
                </h1>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Model & batas knowledge-service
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

  const fetchData = useCallback(
    async (params?: { filter?: Record<string, string> }) => {
      const filter = params?.filter ?? {};
      const rows = await getLlmConfigurations({
        orgId: filter.orgId || undefined,
        appId: filter.appId || undefined,
      });
      // One llm_configuration row holds both sections; each tab lists the levels that set its own.
      const data = rows.filter((row) => hasSection(row, tab));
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
    [tab],
  );

  /** After an embedding change: offer to reindex documents that use another model. */
  const checkReindex = async (orgId: string, appId: string) => {
    try {
      const impact = await getReindexImpact(orgId, appId);
      if (impact.totalDocuments > 0) setReindexPrompt({ orgId, appId, impact });
    } catch {
      // Informational only; the table already shows the saved row.
    }
  };

  const handleSubmit = async (submit: KnowledgeModelSubmit) => {
    const { section, orgId, appId } = submit;
    const sectionPayload = submit.chat
      ? { chat: submit.chat }
      : submit.embed
        ? { embed: submit.embed }
        : {};

    if (submit.mode === "create") {
      const existing = (await getLlmConfigurations({ orgId, appId })).find(
        (row) => row.orgId === orgId && row.appId === appId,
      );
      if (existing && hasSection(existing, section)) {
        throw new Error(
          `Level ${orgId} / ${appId} sudah punya ${SECTION_TITLE[section]}. Ubah dari daftar.`,
        );
      }
      if (existing) {
        // The level exists with the other section only: add this one; leave its status alone.
        await updateLlmConfiguration(orgId, appId, {
          ...(submit.label ? { label: submit.label } : {}),
          ...sectionPayload,
        });
      } else {
        await createLlmConfiguration({
          orgId,
          appId,
          ...(submit.label ? { label: submit.label } : {}),
          isActive: submit.isActive,
          ...sectionPayload,
        });
      }
    } else {
      await updateLlmConfiguration(orgId, appId, {
        label: submit.label,
        isActive: submit.isActive,
        ...sectionPayload,
      });
    }

    setRefreshTrigger((n) => n + 1);
    showAlert(
      "success",
      "Tersimpan",
      `${SECTION_TITLE[section]} ${orgId} / ${appId} disimpan.`,
    );
    if (submit.embed) await checkReindex(orgId, appId);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { row, section } = deleteTarget;
    const other: KnowledgeModelSection = section === "chat" ? "embed" : "chat";
    setIsDeleting(true);
    try {
      if (hasSection(row, other)) {
        await updateLlmConfiguration(
          row.orgId,
          row.appId,
          section === "chat" ? { chat: null } : { embed: null },
        );
      } else {
        await deleteLlmConfiguration(row.orgId, row.appId);
      }
      setDeleteTarget(null);
      setRefreshTrigger((n) => n + 1);
      showAlert(
        "success",
        "Dihapus",
        `${SECTION_TITLE[section]} level ini kembali mewarisi level di atasnya.`,
      );
      if (section === "embed") await checkReindex(row.orgId, row.appId);
    } catch (error) {
      showAlert("error", "Gagal menghapus", errorText(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReindex = async () => {
    if (!reindexPrompt) return;
    setIsReindexing(true);
    try {
      const result = await reindexOutdatedDocuments(
        reindexPrompt.orgId,
        reindexPrompt.appId,
      );
      setReindexPrompt(null);
      showAlert(
        "success",
        "Reindex dijadwalkan",
        `${result.queuedJobs} dari ${result.matchedDocuments} dokumen masuk antrean.`,
      );
    } catch (error) {
      showAlert("error", "Gagal reindex", errorText(error));
    } finally {
      setIsReindexing(false);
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

  const sectionColumns: GridColumn[] =
    tab === "chat"
      ? [
          {
            key: "chat",
            label: "Model",
            render: (_, row) => {
              const chat = (row as LlmConfiguration).chat;
              return chat ? (
                <ModelCell
                  model={chat.model}
                  provider={chat.provider}
                  apiKeySet={chat.apiKeySet}
                />
              ) : null;
            },
          },
          {
            key: "chatMaxTokens",
            label: "Max tokens",
            render: (_, row) => (
              <span className="text-xs text-[var(--text-secondary)]">
                {(row as LlmConfiguration).chat?.maxTokens ?? "1024 (bawaan)"}
              </span>
            ),
          },
        ]
      : [
          {
            key: "embed",
            label: "Model",
            render: (_, row) => {
              const embed = (row as LlmConfiguration).embed;
              return embed ? (
                <ModelCell
                  model={embed.model}
                  provider={embed.provider}
                  apiKeySet={embed.apiKeySet}
                />
              ) : null;
            },
          },
          {
            key: "embedVector",
            label: "Vektor",
            render: (_, row) => {
              const embed = (row as LlmConfiguration).embed;
              if (!embed) return null;
              return (
                <span className="text-xs text-[var(--text-secondary)]">
                  {embed.dimensions}d{embed.truncate ? " · potong MRL" : ""}
                  {embed.inputType ? " · input_type" : ""}
                </span>
              );
            },
          },
        ];

  const columns: GridColumn[] = [
    {
      key: "scope",
      label: "Level",
      render: (_, row) => <ScopeCell row={row as LlmConfiguration} />,
    },
    ...sectionColumns,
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
        const config = row as LlmConfiguration;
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
                onClick={() => setDeleteTarget({ row: config, section: tab })}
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

  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0];

  return (
    <div className="flex flex-col min-h-full space-y-6">
      <div ref={headerRef} className="flex-shrink-0">
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Knowledge Config
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          Model dan batas pemakaian knowledge-service. Level Default berlaku
          untuk semua App; override per organisasi atau per App bila perlu. API
          key disimpan terenkripsi dan tidak pernah ditampilkan.
        </p>
      </div>

      <div className="border-b border-[var(--border-default)] overflow-x-auto">
        <nav className="flex gap-6 min-w-max" aria-label="Knowledge Config">
          {[
            ...TABS.map(({ key, icon }) => ({
              key: key as PageTab,
              icon,
              title: SECTION_TITLE[key],
            })),
            { key: "limits" as PageTab, icon: Gauge, title: LIMITS_TITLE },
          ].map(({ key, icon: Icon, title }) => (
            <button
              key={key}
              type="button"
              onClick={() => setPageTab(key)}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                pageTab === key
                  ? "border-[var(--action-primary)] text-[var(--action-primary)]"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {title}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {pageTab === "limits" ? (
        <KnowledgeLimitsPanel />
      ) : (
        <>
          <div className="bg-[var(--bg-surface)] rounded-lg border border-[var(--border-default)] shadow-sm overflow-y-auto p-3 sm:p-5 h-[calc(100vh-180px)]">
            <DataGrid
              key={tab}
              title={SECTION_TITLE[tab]}
              description={`${activeTab.description}. Default → organisasi → App.`}
              columns={columns}
              actions={actions}
              fetchData={fetchData}
              filterFields={filters}
              refreshTrigger={refreshTrigger}
              emptyState={{
                title: `Belum ada ${SECTION_TITLE[tab]}`,
                description:
                  tab === "chat"
                    ? "Isi level Default lebih dulu: tanpa itu tanya-jawab menjawab 503."
                    : "Isi level Default lebih dulu: tanpa itu ingest dokumen dan tanya-jawab menjawab 503.",
                icon: (
                  <BrainCircuit className="w-12 h-12 text-[var(--text-secondary)] opacity-20" />
                ),
              }}
              fullHeight
              isScrollable
            />
          </div>

          <EffectiveLlmConfigPanel />
        </>
      )}

      <KnowledgeModelModal
        isOpen={modal.open}
        section={tab}
        mode={modal.mode}
        configuration={modal.row}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSubmit}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Hapus ${deleteTarget ? SECTION_TITLE[deleteTarget.section] : ""}?`}
        message={
          deleteTarget?.section === "embed"
            ? "Level ini akan mewarisi embedding dari level di atasnya. Bila modelnya jadi berbeda, dokumen App terkait perlu di-reindex."
            : "Level ini akan mewarisi model LLM dari level di atasnya."
        }
        detail={
          deleteTarget
            ? `${deleteTarget.row.orgId} / ${deleteTarget.row.appId}`
            : undefined
        }
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={isDeleting}
      />

      <ConfirmModal
        isOpen={Boolean(reindexPrompt)}
        onClose={() => !isReindexing && setReindexPrompt(null)}
        onConfirm={handleReindex}
        title="Reindex dokumen?"
        message={
          reindexPrompt
            ? `${reindexPrompt.impact.totalDocuments} dokumen di ${reindexPrompt.impact.items.length} App masih memakai model embedding lama dan tidak ikut dicari sampai di-reindex.`
            : ""
        }
        detail={reindexPrompt?.impact.items
          .slice(0, 5)
          .map((item) => `${item.orgId}/${item.appId}: ${item.documentCount}`)
          .join(" · ")}
        confirmLabel="Reindex sekarang"
        cancelLabel="Nanti"
        loading={isReindexing}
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
