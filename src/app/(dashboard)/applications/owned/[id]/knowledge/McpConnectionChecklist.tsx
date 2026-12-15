"use client";

import { useEffect, useState } from "react";
import type { AppScope } from "@/lib/console-user-api";
import { listMcpConnections, type McpConnection } from "@/lib/knowledge-mcp-connections-api";

/**
 * "Koneksi MCP" checkbox group, next to folders and API connections (D38): which connections the AI may call. Ids
 * that no longer exist stay visible so they can be unticked.
 */
export default function McpConnectionChecklist({
  scope,
  checkedIds,
  onChange,
  hint,
}: {
  scope: AppScope;
  checkedIds: Set<number>;
  onChange: (next: Set<number>) => void;
  hint?: string;
}) {
  const [connections, setCollections] = useState<McpConnection[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listMcpConnections(scope)
      .then((items) => {
        if (!cancelled) setCollections(items);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err && typeof err === "object" && "message" in err ? String(err.message) : "Gagal memuat");
      });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const toggle = (id: number) => {
    const next = new Set(checkedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  };

  if (error) return <p className="text-xs text-red-600">Koneksi MCP tidak bisa dimuat: {error}</p>;
  if (!connections) return <p className="text-xs text-[var(--text-secondary)]">Memuat koneksi MCP…</p>;

  const known = new Set(connections.map((connection) => connection.id));
  const missing = [...checkedIds].filter((id) => !known.has(id));

  return (
    <div className="space-y-1">
      {connections.length === 0 && missing.length === 0 && (
        <p className="text-xs text-[var(--text-secondary)]">Belum ada koneksi. Buat di tab Koneksi MCP.</p>
      )}
      {connections.map((connection) => (
        <label key={connection.id} className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={checkedIds.has(connection.id)}
            onChange={() => toggle(connection.id)}
            className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
          />
          <span className="min-w-0">
            <span className="block truncate">{connection.name}</span>
            <span className="block text-xs text-[var(--text-secondary)]">
              {connection.enabledToolCount} tool aktif
              {connection.status === "disabled" && " · nonaktif (dilewati)"}
              {connection.status === "error" && " · error terakhir"}
            </span>
          </span>
        </label>
      ))}
      {missing.map((id) => (
        <label key={id} className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked
            onChange={() => toggle(id)}
            className="h-4 w-4 accent-[var(--action-primary)]"
          />
          #{id} (dihapus)
        </label>
      ))}
      {hint && <p className="pt-1 text-xs text-[var(--text-secondary)]">{hint}</p>}
    </div>
  );
}
