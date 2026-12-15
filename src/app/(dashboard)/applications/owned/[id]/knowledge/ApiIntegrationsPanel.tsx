"use client";

import { useCallback, useEffect, useState } from "react";
import { Globe, Lock, Pencil, Plus, Power, Trash2, Wrench } from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import { Button } from "@/ui/button";
import type { AppScope } from "@/lib/console-user-api";
import {
  deleteApiCollection,
  deleteApiEndpoint,
  listApiCollections,
  listApiEndpoints,
  updateApiCollection,
  updateApiEndpoint,
  type ApiCollection,
  type ApiEndpoint,
  type IntegrationStatus,
} from "@/lib/knowledge-api-integrations-api";
import ApiCollectionDialog from "./ApiCollectionDialog";
import ApiEndpointEditor from "./ApiEndpointEditor";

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

const AUTH_LABEL: Record<ApiCollection["authType"], string> = {
  none: "Tanpa auth",
  bearer: "Bearer",
  api_key: "API key",
  oauth2_client_credentials: "OAuth2",
  login: "Login",
};

type Props = {
  scope: AppScope;
  canManage: boolean;
  onError: (title: string, message: string) => void;
  onInfo: (title: string, message: string) => void;
};

/**
 * Knowledge › Integrasi API (execution-plan §6.A): REST GET endpoints the AI may call for live data while answering.
 * Not indexed; collections are picked per widget or per Playground question.
 */
export default function ApiIntegrationsPanel({ scope, canManage, onError, onInfo }: Props) {
  const [collections, setCollections] = useState<ApiCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>([]);
  const [dialog, setDialog] = useState<ApiCollection | "new" | null>(null);
  const [editing, setEditing] = useState<ApiEndpoint | "new" | null>(null);
  const [deleteCollection, setDeleteCollection] = useState<ApiCollection | null>(null);
  const [deleteEndpoint, setDeleteEndpoint] = useState<ApiEndpoint | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = collections.find((collection) => collection.id === selectedId) ?? null;

  const loadCollections = useCallback(async () => {
    try {
      const items = await listApiCollections(scope);
      setCollections(items);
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

  const loadEndpoints = useCallback(
    async (collectionId: number) => {
      try {
        setEndpoints(await listApiEndpoints(scope, collectionId));
      } catch (error) {
        onError("Endpoint tidak bisa dimuat", errorText(error));
      }
    },
    [scope, onError],
  );

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    setEditing(null);
    if (selectedId === null) setEndpoints([]);
    else void loadEndpoints(selectedId);
  }, [selectedId, loadEndpoints]);

  const toggleCollection = async (collection: ApiCollection) => {
    try {
      await updateApiCollection(scope, collection.id, {
        status: collection.status === "disabled" ? "active" : "disabled",
      });
      await loadCollections();
    } catch (error) {
      onError("Gagal mengubah status", errorText(error));
    }
  };

  const toggleEndpoint = async (endpoint: ApiEndpoint, change: Partial<Pick<ApiEndpoint, "enabled" | "publicSafe">>) => {
    try {
      const saved = await updateApiEndpoint(scope, endpoint.apiCollectionId, endpoint.id, change);
      setEndpoints((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    } catch (error) {
      onError("Gagal mengubah endpoint", errorText(error));
    }
  };

  if (editing && selected) {
    return (
      <ApiEndpointEditor
        scope={scope}
        collection={selected}
        endpoint={editing === "new" ? null : editing}
        canManage={canManage}
        onBack={() => setEditing(null)}
        onSaved={(saved) => {
          setEditing(saved);
          void loadEndpoints(selected.id);
          void loadCollections();
        }}
        onError={onError}
      />
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 lg:flex-row">
      <aside className="flex shrink-0 flex-col rounded-lg border border-[var(--border-default)] lg:w-80">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3 py-2">
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Koleksi API</p>
            <p className="text-xs text-[var(--text-secondary)]">Data hidup untuk jawaban AI</p>
          </div>
          {canManage && (
            <Button size="sm" onClick={() => setDialog("new")}>
              <Plus className="mr-1 h-4 w-4" /> Koleksi
            </Button>
          )}
        </div>
        <div className="max-h-72 flex-1 space-y-1 overflow-y-auto p-2 lg:max-h-none">
          {loading && <p className="p-2 text-xs text-[var(--text-secondary)]">Memuat…</p>}
          {loadError && <p className="p-2 text-xs text-red-600">{loadError}</p>}
          {!loading && !loadError && collections.length === 0 && (
            <p className="p-2 text-xs text-[var(--text-secondary)]">
              Belum ada koleksi. Buat koleksi untuk API milik Anda (mis. status pesanan, stok), lalu daftarkan endpoint
              GET-nya.
            </p>
          )}
          {collections.map((collection) => {
            const status = STATUS_STYLE[collection.status];
            return (
              <button
                key={collection.id}
                type="button"
                onClick={() => setSelectedId(collection.id)}
                className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                  collection.id === selectedId
                    ? "bg-[var(--action-primary)]/10"
                    : "hover:bg-[var(--bg-hover)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">
                    {collection.name}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${status.className}`}>
                    {status.label}
                  </span>
                </div>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {collection.endpointCount} endpoint · {AUTH_LABEL[collection.authType]}
                  {collection.externalRef && ` · ${collection.externalRef}`}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="min-w-0 flex-1 rounded-lg border border-[var(--border-default)]">
        {!selected ? (
          <p className="p-6 text-center text-sm text-[var(--text-secondary)]">Pilih atau buat koleksi.</p>
        ) : (
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-[var(--text-primary)]">{selected.name}</p>
                <p className="break-all font-mono text-xs text-[var(--text-secondary)]">{selected.baseUrl}</p>
                {selected.description && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{selected.description}</p>
                )}
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Auth: {AUTH_LABEL[selected.authType]}
                  {selected.authType !== "none" && (selected.credentialSet ? " · credential tersimpan" : " · credential belum diisi")}
                  {selected.lastCheckedAt && ` · dicek ${new Date(selected.lastCheckedAt).toLocaleString("id-ID")}`}
                </p>
              </div>
              {canManage && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setDialog(selected)}>
                    <Pencil className="mr-1 h-4 w-4" /> Atur
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void toggleCollection(selected)}>
                    <Power className="mr-1 h-4 w-4" /> {selected.status === "disabled" ? "Aktifkan" : "Nonaktifkan"}
                  </Button>
                  <Button size="sm" variant="outline" className="text-red-600" onClick={() => setDeleteCollection(selected)}>
                    <Trash2 className="mr-1 h-4 w-4" /> Hapus
                  </Button>
                </div>
              )}
            </div>

            {selected.status === "error" && selected.lastError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600">
                Panggilan terakhir gagal: {selected.lastError}. Periksa auth lalu coba Tes panggil.
              </div>
            )}

            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Endpoint</p>
              {canManage && (
                <Button size="sm" onClick={() => setEditing("new")}>
                  <Plus className="mr-1 h-4 w-4" /> Endpoint
                </Button>
              )}
            </div>
            {endpoints.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">
                Belum ada endpoint. Tiap endpoint GET menjadi satu tool yang bisa dipilih AI.
              </p>
            )}
            <div className="space-y-2">
              {endpoints.map((endpoint) => (
                <div
                  key={endpoint.id}
                  className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Wrench className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span className="text-sm font-medium text-[var(--text-primary)]">{endpoint.title}</span>
                      {!endpoint.enabled && (
                        <span className="rounded-full bg-[var(--bg-hover)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
                          Nonaktif
                        </span>
                      )}
                      <span
                        className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ${
                          endpoint.publicSafe ? "bg-blue-500/10 text-blue-600" : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                        }`}
                        title={endpoint.publicSafe ? "Boleh dipakai widget publik" : "Hanya API & console"}
                      >
                        {endpoint.publicSafe ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {endpoint.publicSafe ? "Publik" : "Internal"}
                      </span>
                    </div>
                    <p className="truncate font-mono text-xs text-[var(--text-secondary)]">
                      GET {endpoint.pathTemplate} · {endpoint.toolName}
                      {endpoint.responseFields && ` · ${endpoint.responseFields.length} field`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canManage && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void toggleEndpoint(endpoint, { enabled: !endpoint.enabled })}
                        >
                          {endpoint.enabled ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditing(endpoint)}>
                          <Pencil className="mr-1 h-4 w-4" /> Atur & tes
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600"
                          onClick={() => setDeleteEndpoint(endpoint)}
                          aria-label="Hapus endpoint"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    {!canManage && (
                      <Button size="sm" variant="outline" onClick={() => setEditing(endpoint)}>
                        Lihat
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {dialog && (
        <ApiCollectionDialog
          scope={scope}
          collection={dialog === "new" ? null : dialog}
          onClose={() => setDialog(null)}
          onSaved={(saved) => {
            setDialog(null);
            setSelectedId(saved.id);
            void loadCollections();
          }}
        />
      )}

      <ConfirmModal
        isOpen={deleteCollection !== null}
        onClose={() => setDeleteCollection(null)}
        title="Hapus koleksi API?"
        message={`Koleksi "${deleteCollection?.name ?? ""}" beserta semua endpoint-nya dihapus, credential ikut terhapus.`}
        detail="Koleksi yang masih dipakai widget tidak bisa dihapus: lepaskan dulu dari widget tersebut."
        confirmLabel="Hapus"
        variant="danger"
        loading={busy}
        onConfirm={async () => {
          if (!deleteCollection) return;
          setBusy(true);
          try {
            await deleteApiCollection(scope, deleteCollection.id);
            setDeleteCollection(null);
            await loadCollections();
            onInfo("Koleksi dihapus", deleteCollection.name);
          } catch (error) {
            setDeleteCollection(null);
            onError("Koleksi tidak bisa dihapus", errorText(error));
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmModal
        isOpen={deleteEndpoint !== null}
        onClose={() => setDeleteEndpoint(null)}
        title="Hapus endpoint?"
        message={`Endpoint "${deleteEndpoint?.title ?? ""}" tidak lagi bisa dipanggil AI.`}
        confirmLabel="Hapus"
        variant="danger"
        loading={busy}
        onConfirm={async () => {
          if (!deleteEndpoint) return;
          setBusy(true);
          try {
            await deleteApiEndpoint(scope, deleteEndpoint.apiCollectionId, deleteEndpoint.id);
            setDeleteEndpoint(null);
            if (selectedId !== null) await loadEndpoints(selectedId);
            await loadCollections();
          } catch (error) {
            onError("Endpoint tidak bisa dihapus", errorText(error));
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
