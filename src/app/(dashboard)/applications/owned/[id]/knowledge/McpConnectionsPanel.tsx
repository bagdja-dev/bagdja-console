"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Copy, Globe, KeyRound, Lock, Pencil, Play, Plus, Power, RefreshCw, Trash2, Wrench } from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { Button } from "@/ui/button";
import type { AppScope } from "@/lib/console-user-api";
import type { IntegrationStatus } from "@/lib/knowledge-api-integrations-api";
import {
  deleteMcpConnection,
  listMcpConnections,
  listMcpTools,
  rotateMcpContextSecret,
  syncMcpTools,
  updateMcpConnection,
  updateMcpTool,
  type McpConnection,
  type McpTool,
} from "@/lib/knowledge-mcp-connections-api";
import McpConnectionDialog from "./McpConnectionDialog";
import McpContextSecretModal from "./McpContextSecretModal";
import McpToolTestDialog from "./McpToolTestDialog";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

const STATUS_STYLE: Record<IntegrationStatus, { label: string; className: string }> = {
  active: { label: "Aktif", className: "bg-green-500/10 text-green-600" },
  disabled: { label: "Nonaktif", className: "bg-[var(--bg-hover)] text-[var(--text-secondary)]" },
  error: { label: "Error", className: "bg-red-500/10 text-red-600" },
};

type Props = {
  scope: AppScope;
  canManage: boolean;
  onError: (title: string, message: string) => void;
  onInfo: (title: string, message: string) => void;
};

/**
 * Knowledge › Koneksi MCP (execution-plan §6.B): MCP servers of the app whose read-only tools the AI may call for live
 * data. Tools come from "Sinkronkan tool" and stay off until enabled here.
 */
export default function McpConnectionsPanel({ scope, canManage, onError, onInfo }: Props) {
  const [connections, setConnections] = useState<McpConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tools, setTools] = useState<McpTool[]>([]);
  const [dialog, setDialog] = useState<McpConnection | "new" | null>(null);
  const [secret, setSecret] = useState<{ value: string; serverUrl: string } | null>(null);
  const [testing, setTesting] = useState<McpTool | null>(null);
  const [deleting, setDeleting] = useState<McpConnection | null>(null);
  const [rotating, setRotating] = useState<McpConnection | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [busy, setBusy] = useState(false);

  const selected = connections.find((connection) => connection.id === selectedId) ?? null;

  const loadConnections = useCallback(async () => {
    try {
      const items = await listMcpConnections(scope);
      setConnections(items);
      setLoadError(null);
      setSelectedId((current) =>
        current !== null && items.some((item) => item.id === current) ? current : (items[0]?.id ?? null),
      );
    } catch (error) {
      setLoadError(errorText(error));
    } finally {
      setLoading(false);
    }
  }, [scope]);

  const loadTools = useCallback(
    async (connectionId: number) => {
      try {
        setTools(await listMcpTools(scope, connectionId));
      } catch (error) {
        onError("Tool tidak bisa dimuat", errorText(error));
      }
    },
    [scope, onError],
  );

  useEffect(() => {
    void loadConnections();
  }, [loadConnections]);

  useEffect(() => {
    if (selectedId === null) setTools([]);
    else void loadTools(selectedId);
  }, [selectedId, loadTools]);

  const sync = async (connection: McpConnection) => {
    setSyncing(true);
    try {
      const result = await syncMcpTools(scope, connection.id);
      setTools(result.tools);
      await loadConnections();
      const parts = [`${result.added} baru`, `${result.updated} diperbarui`];
      if (result.missing) parts.push(`${result.missing} hilang dari server (dinonaktifkan)`);
      const skipped = result.skipped.map((item) => `${item.remoteName}: ${item.reason}`).join("\n");
      onInfo(
        "Tool tersinkron",
        `${parts.join(", ")}.${result.added ? " Tool baru masih nonaktif: aktifkan yang dipakai." : ""}${skipped ? `\nDilewati:\n${skipped}` : ""}`,
      );
    } catch (error) {
      await loadConnections();
      onError("Sinkron gagal", errorText(error));
    } finally {
      setSyncing(false);
    }
  };

  const toggleConnection = async (connection: McpConnection) => {
    try {
      await updateMcpConnection(scope, connection.id, {
        status: connection.status === "disabled" ? "active" : "disabled",
      });
      await loadConnections();
    } catch (error) {
      onError("Gagal mengubah status", errorText(error));
    }
  };

  const changeTool = async (tool: McpTool, change: { enabled?: boolean; publicSafe?: boolean; readOnly?: boolean }) => {
    try {
      const saved = await updateMcpTool(scope, tool.mcpConnectionId, tool.id, change);
      setTools((current) => current.map((item) => (item.id === saved.id ? saved : item)));
      if (change.enabled !== undefined || change.readOnly !== undefined) void loadConnections();
    } catch (error) {
      onError("Gagal mengubah tool", errorText(error));
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 lg:flex-row">
      <aside className="flex shrink-0 flex-col rounded-lg border border-[var(--border-default)] lg:w-80">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3 py-2">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Koneksi MCP</p>
            <p className="text-xs text-[var(--text-secondary)]">Tool dari server MCP milik App</p>
          </div>
          {canManage && (
            <Button size="sm" onClick={() => setDialog("new")}>
              <Plus className="mr-1 h-4 w-4" /> Koneksi
            </Button>
          )}
        </div>
        <div className="max-h-72 flex-1 space-y-1 overflow-y-auto p-2 lg:max-h-none">
          {loading && <p className="p-2 text-xs text-[var(--text-secondary)]">Memuat…</p>}
          {loadError && <p className="p-2 text-xs text-red-600">{loadError}</p>}
          {!loading && !loadError && connections.length === 0 && (
            <p className="p-2 text-xs text-[var(--text-secondary)]">
              Belum ada koneksi. Hubungkan server MCP milik Anda (Streamable HTTP), lalu sinkronkan tool-nya.
            </p>
          )}
          {connections.map((connection) => {
            const status = STATUS_STYLE[connection.status];
            return (
              <button
                key={connection.id}
                type="button"
                onClick={() => setSelectedId(connection.id)}
                className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                  connection.id === selectedId ? "bg-[var(--action-primary)]/10" : "hover:bg-[var(--bg-hover)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">
                    {connection.name}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.className}`}>
                    {status.label}
                  </span>
                </div>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {connection.enabledToolCount}/{connection.toolCount} tool aktif
                  {connection.externalRef && ` · ${connection.externalRef}`}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="min-w-0 flex-1 rounded-lg border border-[var(--border-default)]">
        {!selected ? (
          <p className="p-6 text-center text-sm text-[var(--text-secondary)]">Pilih atau buat koneksi.</p>
        ) : (
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-[var(--text-primary)]">{selected.name}</p>
                <p className="break-all font-mono text-xs text-[var(--text-secondary)]">{selected.serverUrl}</p>
                <ConnectionIdLine id={selected.id} externalRef={selected.externalRef} />
                {selected.description && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{selected.description}</p>
                )}
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {selected.serverName
                    ? `Server: ${selected.serverName}${selected.serverVersion ? ` ${selected.serverVersion}` : ""}`
                    : "Belum pernah disinkronkan"}
                  {selected.lastSyncedAt && ` · sinkron ${new Date(selected.lastSyncedAt).toLocaleString("id-ID")}`}
                  {selected.authType !== "none" &&
                    (selected.credentialSet ? " · credential tersimpan" : " · credential belum diisi")}
                </p>
              </div>
              {canManage && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => void sync(selected)} disabled={syncing}>
                    <RefreshCw className={`mr-1 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
                    {syncing ? "Menyinkronkan…" : "Sinkronkan tool"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setDialog(selected)}>
                    <Pencil className="mr-1 h-4 w-4" /> Atur
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setRotating(selected)}>
                    <KeyRound className="mr-1 h-4 w-4" /> Ganti rahasia
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void toggleConnection(selected)}>
                    <Power className="mr-1 h-4 w-4" /> {selected.status === "disabled" ? "Aktifkan" : "Nonaktifkan"}
                  </Button>
                  <Button size="sm" variant="outline" className="text-red-600" onClick={() => setDeleting(selected)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Hapus
                  </Button>
                </div>
              )}
            </div>

            {selected.status === "error" && selected.lastError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600">
                Terakhir gagal: {selected.lastError}. Periksa URL dan auth, lalu sinkronkan lagi.
              </div>
            )}

            <div className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-[var(--text-secondary)]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Hanya tool <strong>baca saja</strong> yang bisa diaktifkan. Tanda &quot;baca saja&quot; dari server hanya
                petunjuk: pastikan sendiri tool itu tidak mengubah data. Tandai <strong>Publik</strong> hanya bila semua
                isi hasilnya boleh dilihat pengunjung widget.
              </span>
            </div>

            <p className="text-sm font-semibold text-[var(--text-primary)]">Tool</p>
            {tools.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">
                Belum ada tool. Klik &quot;Sinkronkan tool&quot; untuk membaca daftar tool dari server.
              </p>
            )}
            <div className="space-y-2">
              {tools.map((tool) => (
                <div
                  key={tool.id}
                  className={`flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-3 sm:flex-row sm:items-center ${
                    tool.missingOnServer ? "opacity-60" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Wrench className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span className="text-sm font-medium text-[var(--text-primary)]">{tool.title}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] ${
                          tool.enabled ? "bg-green-500/10 text-green-600" : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {tool.enabled ? "Aktif" : "Nonaktif"}
                      </span>
                      {!tool.readOnly && (
                        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-700">
                          Bisa mengubah data
                        </span>
                      )}
                      {tool.missingOnServer && (
                        <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] text-red-600">
                          Hilang dari server
                        </span>
                      )}
                      <span
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
                          tool.publicSafe ? "bg-blue-500/10 text-blue-600" : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                        }`}
                        title={tool.publicSafe ? "Boleh dipakai widget publik" : "Hanya API & console"}
                      >
                        {tool.publicSafe ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {tool.publicSafe ? "Publik" : "Internal"}
                      </span>
                    </div>
                    {tool.description && (
                      <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">{tool.description}</p>
                    )}
                    <p className="truncate font-mono text-xs text-[var(--text-secondary)]">
                      {tool.remoteName} · {tool.toolName}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1 text-xs text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={tool.readOnly}
                          onChange={() => void changeTool(tool, { readOnly: !tool.readOnly })}
                          className="h-4 w-4 accent-[var(--action-primary)]"
                        />
                        Baca saja
                      </label>
                      <label className="flex items-center gap-1 text-xs text-[var(--text-primary)]">
                        <input
                          type="checkbox"
                          checked={tool.publicSafe}
                          onChange={() => void changeTool(tool, { publicSafe: !tool.publicSafe })}
                          className="h-4 w-4 accent-[var(--action-primary)]"
                        />
                        Publik
                      </label>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!tool.enabled && (!tool.readOnly || tool.missingOnServer)}
                        title={!tool.readOnly ? "Tandai baca saja dulu" : undefined}
                        onClick={() => void changeTool(tool, { enabled: !tool.enabled })}
                      >
                        {tool.enabled ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={tool.missingOnServer}
                        onClick={() => setTesting(tool)}
                      >
                        <Play className="mr-1 h-4 w-4" /> Tes
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {dialog && (
        <McpConnectionDialog
          scope={scope}
          connection={dialog === "new" ? null : dialog}
          onClose={() => setDialog(null)}
          onSaved={(saved, contextSecret) => {
            setDialog(null);
            setSelectedId(saved.id);
            if (contextSecret) setSecret({ value: contextSecret, serverUrl: saved.serverUrl });
            void loadConnections();
          }}
        />
      )}

      {secret && (
        <McpContextSecretModal secret={secret.value} serverUrl={secret.serverUrl} onClose={() => setSecret(null)} />
      )}

      {testing && (
        <McpToolTestDialog
          scope={scope}
          tool={testing}
          defaultExternalRef={selected?.externalRef ?? null}
          onClose={() => setTesting(null)}
        />
      )}

      <ConfirmModal
        isOpen={rotating !== null}
        onClose={() => setRotating(null)}
        title="Ganti rahasia konteks?"
        message={`Rahasia lama koneksi "${rotating?.name ?? ""}" langsung tidak berlaku.`}
        detail="Server MCP menolak panggilan sampai rahasia baru dipasang di sana."
        confirmLabel="Ganti"
        loading={busy}
        onConfirm={async () => {
          if (!rotating) return;
          setBusy(true);
          try {
            const { contextSecret } = await rotateMcpContextSecret(scope, rotating.id);
            setSecret({ value: contextSecret, serverUrl: rotating.serverUrl });
            setRotating(null);
          } catch (error) {
            setRotating(null);
            onError("Rahasia tidak bisa diganti", errorText(error));
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Hapus koneksi MCP?"
        message={`Koneksi "${deleting?.name ?? ""}" beserta daftar tool-nya dihapus, credential ikut terhapus.`}
        detail="Koneksi yang masih dipakai widget tidak bisa dihapus: lepaskan dulu dari widget tersebut."
        confirmLabel="Hapus"
        variant="danger"
        loading={busy}
        onConfirm={async () => {
          if (!deleting) return;
          setBusy(true);
          try {
            await deleteMcpConnection(scope, deleting.id);
            setDeleting(null);
            await loadConnections();
            onInfo("Koneksi dihapus", deleting.name);
          } catch (error) {
            setDeleting(null);
            onError("Koneksi tidak bisa dihapus", errorText(error));
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

/** Id koneksi (dipakai App di `mcpConnectionIds` widget key / env, mis. AI_STORE_MCP_CONNECTION_ID) + tombol salin. */
function ConnectionIdLine({ id, externalRef }: { id: number; externalRef: string | null }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(id));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard ditolak browser: id tetap terlihat dan bisa diseleksi manual.
    }
  };

  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1 text-xs text-[var(--text-secondary)]">
      <span>ID koneksi:</span>
      <span className="font-mono text-[var(--text-primary)] select-all">{id}</span>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Salin ID koneksi"
        title="Salin ID koneksi"
        className="rounded p-0.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
      <span>· external ref: {externalRef ? <span className="font-mono">{externalRef}</span> : "tidak ada (berlaku untuk semua)"}</span>
    </p>
  );
}
