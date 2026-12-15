"use client";

import { useEffect, useState } from "react";
import type { AppScope } from "@/lib/console-user-api";
import { listApiCollections, type ApiCollection } from "@/lib/knowledge-api-integrations-api";

/**
 * "Koleksi API" checkbox group, next to the folder tree (D38): which collections the AI may call. Ids that no
 * longer exist stay visible so they can be unticked.
 */
export default function ApiCollectionChecklist({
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
  const [collections, setCollections] = useState<ApiCollection[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listApiCollections(scope)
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

  if (error) return <p className="text-xs text-red-600">Koleksi API tidak bisa dimuat: {error}</p>;
  if (!collections) return <p className="text-xs text-[var(--text-secondary)]">Memuat koleksi API…</p>;

  const known = new Set(collections.map((collection) => collection.id));
  const missing = [...checkedIds].filter((id) => !known.has(id));

  return (
    <div className="space-y-1">
      {collections.length === 0 && missing.length === 0 && (
        <p className="text-xs text-[var(--text-secondary)]">Belum ada koleksi. Buat di tab Integrasi API.</p>
      )}
      {collections.map((collection) => (
        <label key={collection.id} className="flex items-start gap-2 text-sm text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={checkedIds.has(collection.id)}
            onChange={() => toggle(collection.id)}
            className="mt-0.5 h-4 w-4 accent-[var(--action-primary)]"
          />
          <span className="min-w-0">
            <span className="block truncate">{collection.name}</span>
            <span className="block text-xs text-[var(--text-secondary)]">
              {collection.endpointCount} endpoint
              {collection.status === "disabled" && " · nonaktif (dilewati)"}
              {collection.status === "error" && " · error terakhir"}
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
