"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Eraser, Send, Square, User } from "lucide-react";
import { Button } from "@/ui/button";
import type { AppScope } from "@/lib/console-user-api";
import {
  askStream,
  type AskMetrics,
  type AskSource,
  type AskToolSource,
  type KnowledgeFolderNode,
  type ToolStatus,
  type ToolsSkipped,
} from "@/lib/knowledge-console-api";
import ApiCollectionChecklist from "./ApiCollectionChecklist";
import McpConnectionChecklist from "./McpConnectionChecklist";
import FolderTree from "./FolderTree";

const SKIPPED_TEXT: Record<Exclude<ToolsSkipped, null>, string> = {
  model_without_tools:
    "Koleksi API dilewati: model chat belum ditandai mendukung tools (Infrastructure › Knowledge Config).",
  daily_limit: "Koleksi API dilewati: batas panggilan tool hari ini sudah habis.",
  selection_failed: "Koleksi API dilewati: langkah pemilihan tool gagal, jawaban hanya dari dokumen.",
};

type ChatTurn = {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: AskSource[];
  toolSources?: AskToolSource[];
  /** Live tool calls while the answer is prepared. */
  tools?: Array<{ name: string; title: string; status: ToolStatus }>;
  metrics?: AskMetrics;
  error?: string;
  streaming?: boolean;
};

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

type Props = {
  scope: AppScope;
  folders: KnowledgeFolderNode[];
  /** knowledge.api.view: show the "Koleksi API" group. */
  canUseApi?: boolean;
  /** knowledge.mcp.view: show the "Koneksi MCP" group. */
  canUseMcp?: boolean;
};

/** Console playground: ask the app's documents within a chosen folder scope (channel 'console'). */
export default function PlaygroundPanel({ scope, folders, canUseApi = false, canUseMcp = false }: Props) {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [apiCollectionIds, setApiCollectionIds] = useState<Set<number>>(new Set());
  const [mcpConnectionIds, setMcpConnectionIds] = useState<Set<number>>(new Set());
  const [externalRef, setExternalRef] = useState("");
  const [includeSubfolders, setIncludeSubfolders] = useState(true);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  /** The message list scrolls itself; scrollIntoView would also scroll the page and its parents. */
  const listRef = useRef<HTMLDivElement>(null);
  /** Follow new tokens only while the user is at (or near) the bottom of the list. */
  const stickToBottom = useRef(true);
  const nextId = useRef(1);

  // Default scope: every root folder.
  useEffect(() => {
    setChecked((current) =>
      current.size > 0 ? current : new Set(folders.map((folder) => folder.id)),
    );
  }, [folders]);

  useEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [turns]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const toggle = (node: KnowledgeFolderNode) =>
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return next;
    });

  const updateAssistant = (id: number, change: (turn: ChatTurn) => ChatTurn) =>
    setTurns((current) =>
      current.map((turn) => (turn.id === id ? change(turn) : turn)),
    );

  const send = async () => {
    const text = question.trim();
    if (!text || busy || checked.size === 0) return;
    stickToBottom.current = true;
    const history = turns
      .filter((turn) => !turn.error && turn.content)
      .slice(-6)
      .map((turn) => ({ role: turn.role, content: turn.content }));
    const userTurn: ChatTurn = {
      id: nextId.current++,
      role: "user",
      content: text,
    };
    const assistantId = nextId.current++;
    setTurns((current) => [
      ...current,
      userTurn,
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    setQuestion("");
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await askStream(
        scope,
        {
          question: text,
          folderIds: [...checked],
          includeSubfolders,
          history,
          ...(systemPrompt.trim() ? { systemPrompt: systemPrompt.trim() } : {}),
          ...(apiCollectionIds.size > 0 ? { apiCollectionIds: [...apiCollectionIds] } : {}),
          ...(mcpConnectionIds.size > 0 ? { mcpConnectionIds: [...mcpConnectionIds] } : {}),
          ...(apiCollectionIds.size + mcpConnectionIds.size > 0 && externalRef.trim()
            ? { context: { externalRef: externalRef.trim() } }
            : {}),
        },
        {
          onSources: (sources) =>
            updateAssistant(assistantId, (turn) => ({ ...turn, sources })),
          onTool: (event) =>
            updateAssistant(assistantId, (turn) => {
              const tools = (turn.tools ?? []).filter((tool) => tool.name !== event.name);
              return { ...turn, tools: [...tools, event] };
            }),
          onToolSources: (toolSources) =>
            updateAssistant(assistantId, (turn) => ({ ...turn, toolSources })),
          onToken: (token) =>
            updateAssistant(assistantId, (turn) => ({
              ...turn,
              content: turn.content + token,
            })),
          onDone: (metrics) =>
            updateAssistant(assistantId, (turn) => ({
              ...turn,
              metrics,
              streaming: false,
            })),
          onError: (message) =>
            updateAssistant(assistantId, (turn) => ({
              ...turn,
              error: message,
              streaming: false,
            })),
        },
        controller.signal,
      );
    } catch (error) {
      if (!controller.signal.aborted) {
        updateAssistant(assistantId, (turn) => ({
          ...turn,
          error: errorText(error),
          streaming: false,
        }));
      }
    } finally {
      updateAssistant(assistantId, (turn) => ({ ...turn, streaming: false }));
      abortRef.current = null;
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 lg:flex-row">
      <aside className="flex max-h-80 shrink-0 flex-col rounded-lg border border-[var(--border-default)] lg:max-h-none lg:w-72">
        <div className="border-b border-[var(--border-default)] px-3 py-2">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Scope pencarian
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {checked.size} folder dipilih
          </p>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <FolderTree
            nodes={folders}
            checkedIds={checked}
            onToggleCheck={toggle}
          />
        </div>
        <div className="space-y-3 border-t border-[var(--border-default)] p-3">
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={includeSubfolders}
              onChange={(e) => setIncludeSubfolders(e.target.checked)}
              className="accent-[var(--action-primary)]"
            />
            Termasuk subfolder
          </label>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Instruksi tambahan (opsional)
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="mis. Jawab singkat dan ramah sebagai CS toko."
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
          {canUseApi && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Koleksi API (data hidup)
              </p>
              <ApiCollectionChecklist
                scope={scope}
                checkedIds={apiCollectionIds}
                onChange={setApiCollectionIds}
              />
            </div>
          )}
          {canUseMcp && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Koneksi MCP (data hidup)
              </p>
              <McpConnectionChecklist
                scope={scope}
                checkedIds={mcpConnectionIds}
                onChange={setMcpConnectionIds}
              />
            </div>
          )}
          {apiCollectionIds.size + mcpConnectionIds.size > 0 && (
            <input
              value={externalRef}
              onChange={(e) => setExternalRef(e.target.value)}
              maxLength={200}
              placeholder="externalRef tenant (opsional)"
              title="Mengisi parameter Tenant / klaim external_ref MCP dan membatasi ke integrasi tenant ini"
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          )}
        </div>
      </aside>

      <section className="flex min-h-[420px] flex-1 flex-col rounded-lg border border-[var(--border-default)]">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3 py-2">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Playground
          </p>
          <button
            type="button"
            onClick={() => setTurns([])}
            disabled={busy || turns.length === 0}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
          >
            <Eraser className="h-3.5 w-3.5" /> Bersihkan
          </button>
        </div>

        <div
          ref={listRef}
          onScroll={(event) => {
            const list = event.currentTarget;
            stickToBottom.current =
              list.scrollHeight - list.scrollTop - list.clientHeight < 80;
          }}
          className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 sm:p-4"
        >
          {turns.length === 0 && (
            <p className="py-10 text-center text-sm text-[var(--text-secondary)]">
              Tanyakan sesuatu dari dokumen di folder yang dipilih. Jawaban
              hanya berdasarkan dokumen.
            </p>
          )}
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex gap-3 ${turn.role === "user" ? "justify-end" : ""}`}
            >
              {turn.role === "assistant" && (
                <Bot className="mt-1 h-5 w-5 shrink-0 text-[var(--action-primary)]" />
              )}
              <div
                className={`max-w-[85%] space-y-2 ${turn.role === "user" ? "items-end" : ""}`}
              >
                <div
                  className={`whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm ${
                    turn.role === "user"
                      ? "bg-[var(--action-primary)] text-white"
                      : "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                  }`}
                >
                  {!turn.content &&
                    turn.streaming &&
                    turn.tools?.map((tool) => (
                      <span key={tool.name} className="block text-xs text-[var(--text-secondary)]">
                        {tool.status === "running" ? "Memeriksa" : tool.status === "ok" ? "✓" : "✗"}{" "}
                        {tool.title}
                        {tool.status === "running" ? "…" : ""}
                      </span>
                    ))}
                  {turn.content || (turn.streaming ? "…" : "")}
                  {turn.error && (
                    <span className="block text-red-600">{turn.error}</span>
                  )}
                </div>
                {turn.sources && turn.sources.length > 0 && (
                  <details className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-xs">
                    <summary className="cursor-pointer text-[var(--text-secondary)]">
                      {turn.sources.length} sumber
                      {turn.sources.some((source) => source.cited) &&
                        ` · ${turn.sources.filter((source) => source.cited).length} dikutip`}
                    </summary>
                    <ol className="mt-2 space-y-2">
                      {turn.sources.map((source, index) => (
                        <li key={`${source.documentId}-${source.chunkIndex}`}>
                          <p className="font-medium text-[var(--text-primary)]">
                            [{index + 1}] {source.documentName}{" "}
                            <span className="font-normal text-[var(--text-secondary)]">
                              · skor {source.score.toFixed(3)}
                            </span>
                            {source.cited && (
                              <span className="ml-1 rounded bg-[var(--action-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                dikutip
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 line-clamp-3 text-[var(--text-secondary)]">
                            {source.excerpt}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
                {turn.toolSources && turn.toolSources.length > 0 && (
                  <details className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-xs">
                    <summary className="cursor-pointer text-[var(--text-secondary)]">
                      {turn.toolSources.length} data hidup
                      {turn.toolSources.some((source) => source.cited) &&
                        ` · ${turn.toolSources.filter((source) => source.cited).length} dikutip`}
                    </summary>
                    <ol className="mt-2 space-y-2">
                      {turn.toolSources.map((source, index) => (
                        <li key={`${source.toolName}-${index}`}>
                          <p className="font-medium text-[var(--text-primary)]">
                            [{(turn.sources?.length ?? 0) + index + 1}] {source.title}{" "}
                            <span className="font-normal text-[var(--text-secondary)]">
                              · {source.groupName} · {source.durationMs} ms
                            </span>
                            {!source.ok && (
                              <span className="ml-1 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                                gagal
                              </span>
                            )}
                            {source.cited && (
                              <span className="ml-1 rounded bg-[var(--action-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                dikutip
                              </span>
                            )}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                            {source.toolName}
                          </p>
                          <pre className="mt-0.5 whitespace-pre-wrap break-all text-[var(--text-secondary)]">
                            {source.excerpt}
                          </pre>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
                {turn.metrics?.toolsSkipped && (
                  <p className="text-[10px] text-amber-600">
                    {SKIPPED_TEXT[turn.metrics.toolsSkipped]}
                  </p>
                )}
                {turn.metrics && (
                  <p className="text-[10px] text-[var(--text-secondary)]">
                    {turn.metrics.chatModel} · cari {turn.metrics.retrievalMs}{" "}
                    ms · jawab {turn.metrics.generationMs} ms
                    {turn.metrics.inputTokens !== null &&
                      ` · ${turn.metrics.inputTokens}/${turn.metrics.outputTokens ?? 0} token`}
                    {turn.metrics.toolCallCount > 0 &&
                      ` · ${turn.metrics.toolCallCount} panggilan tool (${turn.metrics.toolMs} ms)`}
                  </p>
                )}
              </div>
              {turn.role === "user" && (
                <User className="mt-1 h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
              )}
            </div>
          ))}
        </div>

        <form
          className="flex gap-2 border-t border-[var(--border-default)] p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder={
              checked.size === 0
                ? "Pilih minimal satu folder dulu"
                : "Tulis pertanyaan… (Enter untuk kirim)"
            }
            className="min-w-0 flex-1 resize-none rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
          {busy ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => abortRef.current?.abort()}
              className="flex items-center gap-1 self-end"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={!question.trim() || checked.size === 0}
              className="flex items-center gap-1 self-end"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </form>
      </section>
    </div>
  );
}
