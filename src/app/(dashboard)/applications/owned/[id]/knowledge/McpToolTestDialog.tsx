"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import { testMcpTool, type McpTool, type McpToolTestResult } from "@/lib/knowledge-mcp-connections-api";
import { Field, fieldClass } from "./IntegrationAuthFields";

/** Example arguments from the input schema: one empty value per property. */
function exampleArguments(schema: Record<string, unknown>): string {
  const properties = (schema.properties ?? {}) as Record<string, { type?: string }>;
  const example: Record<string, unknown> = {};
  for (const [name, property] of Object.entries(properties)) {
    example[name] = property.type === "number" || property.type === "integer" ? 0 : property.type === "boolean" ? false : "";
  }
  return JSON.stringify(example, null, 2);
}

/** "Tes tool": a real tools/call with sample arguments; the owner sees the whole result. */
export default function McpToolTestDialog({
  scope,
  tool,
  defaultExternalRef,
  onClose,
}: {
  scope: AppScope;
  tool: McpTool;
  defaultExternalRef: string | null;
  onClose: () => void;
}) {
  const [args, setArgs] = useState(() => exampleArguments(tool.inputSchema));
  const [externalRef, setExternalRef] = useState(defaultExternalRef ?? "");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<McpToolTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    let parsed: Record<string, unknown>;
    try {
      const value = JSON.parse(args || "{}") as unknown;
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
      parsed = value as Record<string, unknown>;
    } catch {
      setError("Argumen harus objek JSON, mis. {\"query\": \"kopi\"}.");
      return;
    }
    setError(null);
    setRunning(true);
    try {
      setResult(
        await testMcpTool(scope, tool.mcpConnectionId, tool.id, {
          arguments: parsed,
          ...(externalRef.trim() ? { externalRef: externalRef.trim() } : {}),
        }),
      );
    } catch (err) {
      setError(err && typeof err === "object" && "message" in err ? String(err.message) : "Tes gagal");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-full w-full max-w-3xl flex-col rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">Tes tool: {tool.title}</h3>
            <p className="truncate font-mono text-xs text-[var(--text-secondary)]">{tool.remoteName}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-[var(--bg-hover)]" aria-label="Tutup">
            <X className="h-5 w-5 text-[var(--text-secondary)]" />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {tool.description && <p className="text-sm text-[var(--text-secondary)]">{tool.description}</p>}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Field label="Argumen (JSON)" hint="Diisi AI saat menjawab. Di sini Anda isi contoh nilainya.">
              <textarea
                className={`${fieldClass} font-mono text-xs`}
                rows={8}
                value={args}
                onChange={(event) => setArgs(event.target.value)}
              />
            </Field>
            <Field label="Schema input">
              <pre className="max-h-48 overflow-auto rounded-lg bg-[var(--bg-hover)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                {JSON.stringify(tool.inputSchema, null, 2)}
              </pre>
            </Field>
          </div>
          <Input
            label="external_ref di konteks (opsional)"
            value={externalRef}
            placeholder="mis. website-123"
            helpText="Dikirim di header X-Bagdja-Context, bukan sebagai argumen."
            onChange={(event) => setExternalRef(event.target.value)}
          />
          {error && <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">{error}</div>}
          {result && (
            <div className="space-y-2">
              <p className={`text-sm font-medium ${result.ok ? "text-green-600" : "text-red-600"}`}>
                {result.ok ? "Berhasil" : `Gagal: ${result.error ?? ""}`} · {result.durationMs} ms
              </p>
              {result.ok && (
                <Field label="Yang diterima AI">
                  <pre className="max-h-56 overflow-auto rounded-lg bg-[var(--bg-hover)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </Field>
              )}
              {result.response !== null && (
                <details>
                  <summary className="cursor-pointer text-xs text-[var(--text-secondary)]">Hasil lengkap tools/call</summary>
                  <pre className="mt-1 max-h-56 overflow-auto rounded-lg bg-[var(--bg-hover)] p-2 font-mono text-[11px] text-[var(--text-primary)]">
                    {JSON.stringify(result.response, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] px-5 py-3">
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
          <Button onClick={() => void run()} disabled={running}>
            {running ? "Memanggil…" : "Panggil tool"}
          </Button>
        </div>
      </div>
    </div>
  );
}
