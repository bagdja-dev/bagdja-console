"use client";

import { useEffect, useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import type { AppScope } from "@/lib/console-user-api";
import { getDailyUsage, type DailyUsageItem } from "@/lib/knowledge-console-api";

/** Categorical slots 1–3 of the reference palette (validated all-pairs for CVD); fixed order per channel. */
const SERIES = [
  { key: "widget", label: "Widget", color: "#257de0" },
  { key: "api", label: "API", color: "#f47230" },
  { key: "console", label: "Playground", color: "#00b894" },
] as const;

const DAY_OPTIONS = [7, 30, 90] as const;

function shortDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(day)}/${Number(month)}`;
}

/** Questions per day (Asia/Jakarta) by channel, stacked bars with a hover tooltip and a table view. */
export default function DailyUsageChart({ scope }: { scope: AppScope }) {
  const [days, setDays] = useState<(typeof DAY_OPTIONS)[number]>(30);
  const [items, setItems] = useState<DailyUsageItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDailyUsage(scope, days)
      .then((value) => {
        if (cancelled) return;
        setItems(value);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err && typeof err === "object" && "message" in err ? String(err.message) : "Gagal memuat");
      });
    return () => {
      cancelled = true;
    };
  }, [scope, days]);

  const max = Math.max(1, ...(items ?? []).map((item) => item.total));
  const total = (items ?? []).reduce((sum, item) => sum + item.total, 0);
  const labelEvery = days <= 7 ? 1 : days <= 30 ? 5 : 15;
  const hovered = hover !== null && items ? items[hover] : null;

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border-default)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">Pertanyaan per hari</h4>
          <p className="text-xs text-[var(--text-secondary)]">
            {days} hari terakhir (WIB) · total {total.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="flex rounded-lg border border-[var(--border-default)] p-0.5">
          {DAY_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setDays(option)}
              className={`rounded-md px-2.5 py-1 text-xs ${
                days === option
                  ? "bg-[var(--action-primary)]/10 font-medium text-[var(--action-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              {option} hari
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setView((value) => (value === "chart" ? "table" : "chart"))}
          className="flex items-center gap-1 rounded-lg border border-[var(--border-default)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          {view === "chart" ? <Table2 className="h-3.5 w-3.5" /> : <BarChart3 className="h-3.5 w-3.5" />}
          {view === "chart" ? "Tabel" : "Grafik"}
        </button>
      </div>

      {error ? (
        <p className="text-sm text-red-600">Data harian tidak bisa dimuat: {error}</p>
      ) : !items ? (
        <p className="text-sm text-[var(--text-secondary)]">Memuat…</p>
      ) : view === "table" ? (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[var(--bg-surface)] text-[var(--text-secondary)]">
              <tr>
                <th className="py-1.5 pr-3 font-medium">Tanggal</th>
                {SERIES.map((series) => (
                  <th key={series.key} className="py-1.5 pr-3 text-right font-medium">
                    {series.label}
                  </th>
                ))}
                <th className="py-1.5 pr-3 text-right font-medium">Total</th>
                <th className="py-1.5 text-right font-medium">Token</th>
              </tr>
            </thead>
            <tbody className="text-[var(--text-primary)]">
              {[...items].reverse().map((item) => (
                <tr key={item.date} className="border-t border-[var(--border-default)]">
                  <td className="py-1.5 pr-3">{item.date}</td>
                  {SERIES.map((series) => (
                    <td key={series.key} className="py-1.5 pr-3 text-right tabular-nums">
                      {item[series.key]}
                    </td>
                  ))}
                  <td className="py-1.5 pr-3 text-right font-medium tabular-nums">{item.total}</td>
                  <td className="py-1.5 text-right tabular-nums">{item.tokens.toLocaleString("id-ID")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)]">
            {SERIES.map((series) => (
              <span key={series.key} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: series.color }} aria-hidden />
                {series.label}
              </span>
            ))}
          </div>
          <div className="relative" onMouseLeave={() => setHover(null)}>
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[var(--border-default)]" />
            <span className="pointer-events-none absolute -top-2 right-0 bg-[var(--bg-surface)] pl-1 text-[10px] text-[var(--text-secondary)]">
              {max}
            </span>
            <div
              className="flex h-40 items-end gap-px border-b border-[var(--border-default)]"
              role="img"
              aria-label={`Grafik pertanyaan per hari, ${days} hari terakhir, total ${total}`}
            >
              {items.map((item, index) => (
                <div
                  key={item.date}
                  className="flex h-full min-w-0 flex-1 cursor-default flex-col justify-end"
                  onMouseEnter={() => setHover(index)}
                  onFocus={() => setHover(index)}
                  tabIndex={0}
                  aria-label={`${item.date}: ${item.total} pertanyaan`}
                >
                  <div
                    className={`mx-auto flex w-full max-w-[18px] flex-col-reverse gap-[2px] ${hover === index ? "opacity-100" : hover === null ? "opacity-100" : "opacity-60"}`}
                    style={{ height: `${(item.total / max) * 100}%` }}
                  >
                    {SERIES.map((series) =>
                      item[series.key] > 0 ? (
                        <div
                          key={series.key}
                          className="last:rounded-t-[4px]"
                          style={{ background: series.color, flexGrow: item[series.key], minHeight: 2 }}
                        />
                      ) : null,
                    )}
                  </div>
                </div>
              ))}
            </div>
            {hovered && (
              <div
                className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs shadow-lg"
                style={{ left: `${Math.min(85, Math.max(15, (((hover ?? 0) + 0.5) / items.length) * 100))}%` }}
              >
                <p className="font-medium text-[var(--text-primary)]">{hovered.date}</p>
                {SERIES.map((series) => (
                  <p key={series.key} className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span className="h-2 w-2 rounded-sm" style={{ background: series.color }} aria-hidden />
                    {series.label}: <span className="tabular-nums text-[var(--text-primary)]">{hovered[series.key]}</span>
                  </p>
                ))}
                <p className="mt-1 text-[var(--text-secondary)]">
                  Total <span className="font-medium text-[var(--text-primary)]">{hovered.total}</span> ·{" "}
                  {hovered.tokens.toLocaleString("id-ID")} token
                </p>
              </div>
            )}
            <div className="mt-1 flex gap-px text-[10px] text-[var(--text-secondary)]">
              {items.map((item, index) => (
                <span key={item.date} className="min-w-0 flex-1 text-center">
                  {(items.length - 1 - index) % labelEvery === 0 ? shortDate(item.date) : ""}
                </span>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
