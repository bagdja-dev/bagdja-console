"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import {
  Download,
  FileText,
  FolderInput,
  FolderPlus,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/ui/button";
import ConfirmModal from "@/components/ConfirmModal";
import type { AppScope } from "@/lib/console-user-api";
import {
  KNOWLEDGE_ACCEPT,
  createFolder,
  deleteDocument,
  deleteFolder,
  getDocumentDownloadUrl,
  getDocuments,
  reindexDocument,
  updateDocument,
  updateFolder,
  uploadDocument,
  type DocumentStatus,
  type KnowledgeDocument,
  type KnowledgeFolderNode,
  type KnowledgeUsage,
} from "@/lib/knowledge-console-api";
import FolderTree, { findFolder, flattenFolders } from "./FolderTree";
import { FolderPickerDialog, TextPromptDialog } from "./KnowledgeDialogs";

const STATUS_STYLE: Record<
  DocumentStatus,
  { label: string; className: string }
> = {
  uploading: {
    label: "Mengunggah",
    className: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  },
  pending: {
    label: "Antre",
    className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  },
  processing: {
    label: "Diproses",
    className: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  },
  ready: {
    label: "Siap",
    className: "bg-green-500/10 text-green-600 border-green-500/20",
  },
  failed: {
    label: "Gagal",
    className: "bg-red-500/10 text-red-600 border-red-500/20",
  },
};
const BUSY_STATUSES: DocumentStatus[] = ["uploading", "pending", "processing"];
const POLL_MS = 3000;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

type Props = {
  scope: AppScope;
  folders: KnowledgeFolderNode[];
  usage: KnowledgeUsage | null;
  canManage: boolean;
  onFoldersChanged: () => Promise<void>;
  onUsageChanged: () => void;
  onError: (title: string, message: string) => void;
  onInfo: (title: string, message: string) => void;
};

type FolderDialog =
  | { kind: "create"; parentId: number | null }
  | { kind: "rename"; node: KnowledgeFolderNode }
  | null;

export default function DocumentsPanel({
  scope,
  folders,
  usage,
  canManage,
  onFoldersChanged,
  onUsageChanged,
  onError,
  onInfo,
}: Props) {
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [folderDialog, setFolderDialog] = useState<FolderDialog>(null);
  const [moveFolder, setMoveFolder] = useState<KnowledgeFolderNode | null>(
    null,
  );
  const [deleteFolderTarget, setDeleteFolderTarget] =
    useState<KnowledgeFolderNode | null>(null);
  const [renameDocument, setRenameDocument] =
    useState<KnowledgeDocument | null>(null);
  const [moveDocument, setMoveDocument] = useState<KnowledgeDocument | null>(
    null,
  );
  const [deleteDocumentTarget, setDeleteDocumentTarget] =
    useState<KnowledgeDocument | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const dragDepth = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedFolder = findFolder(folders, selectedFolderId);
  const folderOptions = useMemo(
    () =>
      flattenFolders(folders).map((item) => ({
        value: String(item.id),
        label: item.label,
      })),
    [folders],
  );

  // Keep a valid selection when the tree changes (first root by default).
  useEffect(() => {
    if (selectedFolderId === null || !findFolder(folders, selectedFolderId)) {
      setSelectedFolderId(folders[0]?.id ?? null);
    }
  }, [folders, selectedFolderId]);

  const loadDocuments = useCallback(
    async (quiet = false) => {
      if (selectedFolderId === null) {
        setDocuments([]);
        setTotal(0);
        return;
      }
      if (!quiet) setLoading(true);
      try {
        const page = await getDocuments(scope, {
          folderId: selectedFolderId,
          q: search.trim() || undefined,
          pageSize: 200,
        });
        setDocuments(page.items);
        setTotal(page.total);
      } catch (error) {
        if (!quiet) onError("Gagal memuat dokumen", errorText(error));
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [scope, selectedFolderId, search, onError],
  );

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  // Poll while anything is still being indexed.
  const hasBusyDocuments = documents.some((doc) =>
    BUSY_STATUSES.includes(doc.status),
  );
  useEffect(() => {
    if (!hasBusyDocuments) return;
    const timer = setInterval(() => void loadDocuments(true), POLL_MS);
    return () => clearInterval(timer);
  }, [hasBusyDocuments, loadDocuments]);

  const canDrop =
    canManage &&
    selectedFolderId !== null &&
    uploading === null &&
    Boolean(usage);

  const dragHandlers = {
    onDragEnter: (e: DragEvent) => {
      if (!canDrop || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      dragDepth.current += 1;
      setDragActive(true);
    },
    onDragOver: (e: DragEvent) => {
      if (!canDrop || !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: () => {
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragActive(false);
    },
    onDrop: (e: DragEvent) => {
      dragDepth.current = 0;
      setDragActive(false);
      if (!canDrop) return;
      e.preventDefault();
      void handleFiles(e.dataTransfer.files);
    },
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || selectedFolderId === null || !usage)
      return;
    const duplicates: string[] = [];
    try {
      for (const file of Array.from(files)) {
        setUploading(file.name);
        const result = await uploadDocument(
          scope,
          file,
          selectedFolderId,
          usage.limits,
        );
        if (result.duplicate) duplicates.push(file.name);
      }
      if (duplicates.length > 0) {
        onInfo(
          "File sudah ada",
          `${duplicates.join(", ")} sudah ada di folder ini; dokumen lama dipakai.`,
        );
      }
    } catch (error) {
      onError("Upload gagal", errorText(error));
    } finally {
      setUploading(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await Promise.all([loadDocuments(true), onFoldersChanged()]);
      onUsageChanged();
    }
  };

  const runAndRefresh = async (
    action: () => Promise<unknown>,
    title: string,
  ) => {
    try {
      await action();
    } catch (error) {
      onError(title, errorText(error));
    } finally {
      await Promise.all([loadDocuments(true), onFoldersChanged()]);
      onUsageChanged();
    }
  };

  const handleDownload = async (doc: KnowledgeDocument) => {
    try {
      const { url } = await getDocumentDownloadUrl(scope, doc.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      onError("Gagal mengunduh", errorText(error));
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 lg:flex-row">
      {/* Folders */}
      <aside className="flex max-h-72 shrink-0 flex-col rounded-lg border border-[var(--border-default)] lg:max-h-none lg:w-72">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3 py-2">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Folder
          </span>
          {canManage && (
            <button
              type="button"
              onClick={() =>
                setFolderDialog({ kind: "create", parentId: null })
              }
              className="rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              title="Folder akar baru"
            >
              <FolderPlus className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <FolderTree
            nodes={folders}
            selectedId={selectedFolderId}
            onSelect={(node) => setSelectedFolderId(node.id)}
          />
        </div>
        {canManage && selectedFolder && (
          <div className="flex flex-wrap gap-1 border-t border-[var(--border-default)] p-2">
            <button
              type="button"
              onClick={() =>
                setFolderDialog({ kind: "create", parentId: selectedFolder.id })
              }
              className="rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              + Subfolder
            </button>
            <button
              type="button"
              onClick={() =>
                setFolderDialog({ kind: "rename", node: selectedFolder })
              }
              className="rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              Ganti nama
            </button>
            <button
              type="button"
              onClick={() => setMoveFolder(selectedFolder)}
              className="rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              Pindah
            </button>
            <button
              type="button"
              onClick={() => setDeleteFolderTarget(selectedFolder)}
              className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-500/10"
            >
              Hapus
            </button>
          </div>
        )}
      </aside>

      {/* Documents */}
      <section
        {...dragHandlers}
        className={`relative flex min-h-0 flex-1 flex-col rounded-lg border ${
          dragActive
            ? "border-[var(--action-primary)]"
            : "border-[var(--border-default)]"
        }`}
      >
        {dragActive && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[var(--action-primary)] bg-[var(--bg-surface)]/90">
            <Upload className="h-6 w-6 text-[var(--action-primary)]" />
            <p className="px-4 text-center text-sm font-medium text-[var(--text-primary)]">
              Lepaskan untuk upload ke {selectedFolder?.name}
            </p>
          </div>
        )}
        <div className="flex flex-col gap-2 border-b border-[var(--border-default)] p-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {selectedFolder?.name ?? "Pilih folder"}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {total} dokumen
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama…"
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-sm text-[var(--text-primary)] sm:w-48"
            />
          </div>
          {canManage && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept={KNOWLEDGE_ACCEPT}
                multiple
                hidden
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <Button
                type="button"
                size="sm"
                disabled={
                  selectedFolderId === null || uploading !== null || !usage
                }
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2"
              >
                <Upload className="h-4 w-4" />
                {uploading ? `Mengunggah ${uploading}…` : "Upload"}
              </Button>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {folders.length === 0 ? (
            <EmptyState
              text={
                canManage
                  ? "Buat folder dulu, lalu upload dokumen PDF, DOCX, TXT atau Markdown."
                  : "Belum ada folder."
              }
            />
          ) : loading ? (
            <EmptyState text="Memuat…" />
          ) : documents.length === 0 ? (
            <EmptyState
              text={
                canManage
                  ? "Folder ini belum berisi dokumen. Seret file ke sini atau klik Upload."
                  : "Folder ini belum berisi dokumen."
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--border-default)]">
              {documents.map((doc) => {
                const status = STATUS_STYLE[doc.status];
                return (
                  <li
                    key={doc.id}
                    className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-medium text-[var(--text-primary)]"
                          title={doc.name}
                        >
                          {doc.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {formatBytes(doc.sizeBytes)}
                          {doc.status === "ready" &&
                            ` · ${doc.chunkCount} potongan`}
                          {" · "}
                          {new Date(doc.updatedAt).toLocaleString()}
                        </p>
                        {doc.errorMessage && (
                          <p className="mt-1 text-xs text-red-600 break-words">
                            {doc.errorMessage}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 pl-8 sm:pl-0">
                      <span
                        className={`mr-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${status.className}`}
                      >
                        {status.label}
                      </span>
                      {doc.status !== "uploading" && (
                        <IconButton
                          title="Unduh"
                          onClick={() => void handleDownload(doc)}
                        >
                          <Download className="h-4 w-4" />
                        </IconButton>
                      )}
                      {canManage && (
                        <>
                          {doc.status !== "uploading" && (
                            <IconButton
                              title="Reindex"
                              onClick={() =>
                                void runAndRefresh(
                                  () => reindexDocument(scope, doc.id),
                                  "Gagal reindex",
                                )
                              }
                            >
                              <RefreshCw className="h-4 w-4" />
                            </IconButton>
                          )}
                          <IconButton
                            title="Ganti nama"
                            onClick={() => setRenameDocument(doc)}
                          >
                            <Pencil className="h-4 w-4" />
                          </IconButton>
                          <IconButton
                            title="Pindah folder"
                            onClick={() => setMoveDocument(doc)}
                          >
                            <FolderInput className="h-4 w-4" />
                          </IconButton>
                          <IconButton
                            title="Hapus"
                            danger
                            onClick={() => setDeleteDocumentTarget(doc)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <TextPromptDialog
        isOpen={folderDialog !== null}
        title={
          folderDialog?.kind === "rename" ? "Ganti nama folder" : "Folder baru"
        }
        label="Nama folder"
        initialValue={
          folderDialog?.kind === "rename" ? folderDialog.node.name : ""
        }
        confirmLabel={folderDialog?.kind === "rename" ? "Simpan" : "Buat"}
        onClose={() => setFolderDialog(null)}
        onSubmit={async (name) => {
          if (!folderDialog) return;
          if (folderDialog.kind === "create") {
            const created = await createFolder(scope, {
              name,
              parentId: folderDialog.parentId,
            });
            await onFoldersChanged();
            setSelectedFolderId(created.id);
          } else {
            await updateFolder(scope, folderDialog.node.id, { name });
            await onFoldersChanged();
          }
        }}
      />

      <FolderPickerDialog
        isOpen={moveFolder !== null}
        title={`Pindahkan folder "${moveFolder?.name ?? ""}"`}
        allowRoot
        options={folderOptions.filter((option) => {
          // Not into itself or below it.
          const target = findFolder(folders, Number(option.value));
          return moveFolder ? !target?.path.startsWith(moveFolder.path) : true;
        })}
        onClose={() => setMoveFolder(null)}
        onSubmit={async (parentId) => {
          if (!moveFolder) return;
          await updateFolder(scope, moveFolder.id, { parentId });
          await onFoldersChanged();
        }}
      />

      <ConfirmModal
        isOpen={deleteFolderTarget !== null}
        onClose={() => !confirmBusy && setDeleteFolderTarget(null)}
        onConfirm={async () => {
          if (!deleteFolderTarget) return;
          setConfirmBusy(true);
          try {
            const result = await deleteFolder(
              scope,
              deleteFolderTarget.id,
              true,
            );
            onInfo(
              "Folder dihapus",
              `${result.deletedFolders} folder dan ${result.deletedDocuments} dokumen dihapus.`,
            );
            setDeleteFolderTarget(null);
            await onFoldersChanged();
            onUsageChanged();
          } catch (error) {
            onError("Gagal menghapus folder", errorText(error));
          } finally {
            setConfirmBusy(false);
          }
        }}
        title="Hapus folder?"
        message="Folder, semua subfolder, dan semua dokumen di dalamnya (beserta file aslinya) akan dihapus permanen. Widget atau App yang memakai folder ini tidak bisa lagi menjawab dari dokumen tersebut."
        detail={
          deleteFolderTarget
            ? `${deleteFolderTarget.name} · ${deleteFolderTarget.documentCount} dokumen langsung`
            : undefined
        }
        confirmLabel="Hapus semua"
        cancelLabel="Batal"
        variant="danger"
        loading={confirmBusy}
      />

      <TextPromptDialog
        isOpen={renameDocument !== null}
        title="Ganti nama dokumen"
        label="Nama"
        initialValue={renameDocument?.name}
        confirmLabel="Simpan"
        onClose={() => setRenameDocument(null)}
        onSubmit={async (name) => {
          if (!renameDocument) return;
          await updateDocument(scope, renameDocument.id, { name });
          await loadDocuments(true);
        }}
      />

      <FolderPickerDialog
        isOpen={moveDocument !== null}
        title={`Pindahkan "${moveDocument?.name ?? ""}"`}
        allowRoot={false}
        options={folderOptions.filter(
          (option) => Number(option.value) !== moveDocument?.folderId,
        )}
        onClose={() => setMoveDocument(null)}
        onSubmit={async (folderId) => {
          if (!moveDocument || folderId === null) return;
          await updateDocument(scope, moveDocument.id, { folderId });
          await Promise.all([loadDocuments(true), onFoldersChanged()]);
        }}
      />

      <ConfirmModal
        isOpen={deleteDocumentTarget !== null}
        onClose={() => !confirmBusy && setDeleteDocumentTarget(null)}
        onConfirm={async () => {
          if (!deleteDocumentTarget) return;
          setConfirmBusy(true);
          await runAndRefresh(
            () => deleteDocument(scope, deleteDocumentTarget.id),
            "Gagal menghapus dokumen",
          );
          setConfirmBusy(false);
          setDeleteDocumentTarget(null);
        }}
        title="Hapus dokumen?"
        message="Dokumen, potongan teksnya, dan file aslinya dihapus permanen."
        detail={deleteDocumentTarget?.name}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={confirmBusy}
      />
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <p className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]">
      {text}
    </p>
  );
}

function IconButton({
  title,
  danger,
  onClick,
  children,
}: {
  title: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded-lg p-2 text-[var(--text-secondary)] transition-colors ${
        danger
          ? "hover:bg-red-500/10 hover:text-red-500"
          : "hover:bg-[var(--action-primary)]/10 hover:text-[var(--action-primary)]"
      }`}
    >
      {children}
    </button>
  );
}
