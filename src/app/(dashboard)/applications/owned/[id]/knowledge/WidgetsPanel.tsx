"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  KeyRound,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AssetSelector } from "@/components/AssetSelector";
import ConfirmModal from "@/components/ConfirmModal";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import {
  createWidgetKey,
  deleteWidgetKey,
  listWidgetKeys,
  rotateWidgetKey,
  updateWidgetKey,
  type KnowledgeFolderNode,
  type WidgetKey,
  type WidgetKeyInput,
  type WidgetLanguage,
  type WidgetMode,
  type WidgetPosition,
} from "@/lib/knowledge-console-api";
import ApiCollectionChecklist from "./ApiCollectionChecklist";
import McpConnectionChecklist from "./McpConnectionChecklist";
import FolderTree, { flattenFolders } from "./FolderTree";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const MAX_SUGGESTIONS = 5;

/** Form state: text areas hold one item per line. */
type FormState = {
  name: string;
  isActive: boolean;
  folderIds: Set<number>;
  includeSubfolders: boolean;
  apiCollectionIds: Set<number>;
  mcpConnectionIds: Set<number>;
  showSources: boolean;
  allowedOrigins: string;
  rateLimitPerMinute: string;
  dailyQuota: string;
  language: WidgetLanguage;
  systemPrompt: string;
  welcomeMessage: string;
  suggestedQuestions: string;
  fallbackMessage: string;
  title: string;
  primaryColor: string;
  position: WidgetPosition;
  mode: WidgetMode;
  avatarUrl: string;
};

function defaultOrigins(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function emptyForm(folders: KnowledgeFolderNode[]): FormState {
  return {
    name: "",
    isActive: true,
    folderIds: new Set(folders.map((folder) => folder.id)),
    includeSubfolders: true,
    apiCollectionIds: new Set(),
    mcpConnectionIds: new Set(),
    showSources: true,
    allowedOrigins: defaultOrigins(),
    rateLimitPerMinute: "20",
    dailyQuota: "500",
    language: "id",
    systemPrompt: "",
    welcomeMessage: "",
    suggestedQuestions: "",
    fallbackMessage: "",
    title: "",
    primaryColor: "",
    position: "bottom-right",
    mode: "auto",
    avatarUrl: "",
  };
}

function formFrom(widget: WidgetKey): FormState {
  return {
    name: widget.name,
    isActive: widget.isActive,
    folderIds: new Set(widget.folderIds),
    includeSubfolders: widget.includeSubfolders,
    apiCollectionIds: new Set(widget.apiCollectionIds ?? []),
    mcpConnectionIds: new Set(widget.mcpConnectionIds ?? []),
    showSources: widget.showSources,
    allowedOrigins: widget.allowedOrigins.join("\n"),
    rateLimitPerMinute: String(widget.rateLimitPerMinute),
    dailyQuota: String(widget.dailyQuota),
    language: widget.language,
    systemPrompt: widget.systemPrompt ?? "",
    welcomeMessage: widget.welcomeMessage ?? "",
    suggestedQuestions: widget.suggestedQuestions.join("\n"),
    fallbackMessage: widget.fallbackMessage ?? "",
    title: widget.theme.title ?? "",
    primaryColor: widget.theme.primaryColor ?? "",
    position: widget.theme.position,
    mode: widget.theme.mode,
    avatarUrl: widget.theme.avatarUrl ?? "",
  };
}

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Client-side checks mirror the service's DTO; the service stays the authority. */
function toInput(
  form: FormState,
  canUseApi: boolean,
  canUseMcp: boolean,
): { input?: WidgetKeyInput; error?: string } {
  const name = form.name.trim();
  if (!name) return { error: "Nama widget wajib diisi." };
  if (form.folderIds.size === 0)
    return { error: "Pilih minimal satu folder sebagai sumber jawaban." };
  const origins = lines(form.allowedOrigins);
  if (origins.length === 0)
    return { error: "Isi minimal satu origin website yang boleh memakai widget." };
  if (origins.length > 20) return { error: "Maksimal 20 origin." };
  const rate = Number(form.rateLimitPerMinute);
  if (!Number.isInteger(rate) || rate < 1 || rate > 600)
    return { error: "Batas per menit harus 1–600." };
  const quota = Number(form.dailyQuota);
  if (!Number.isInteger(quota) || quota < 1 || quota > 100000)
    return { error: "Kuota harian harus 1–100.000." };
  const suggestions = lines(form.suggestedQuestions);
  if (suggestions.length > MAX_SUGGESTIONS)
    return { error: `Maksimal ${MAX_SUGGESTIONS} saran pertanyaan.` };
  if (suggestions.some((question) => question.length > 120))
    return { error: "Saran pertanyaan maksimal 120 karakter." };
  const color = form.primaryColor.trim();
  if (color && !HEX_COLOR.test(color))
    return { error: "Warna utama harus format hex, mis. #2563eb." };
  const avatar = form.avatarUrl.trim();
  if (avatar && !/^https:\/\//i.test(avatar))
    return { error: "URL avatar harus diawali https://." };

  return {
    input: {
      name,
      isActive: form.isActive,
      folderIds: [...form.folderIds],
      includeSubfolders: form.includeSubfolders,
      // Without knowledge.api.view the group is hidden: leave the stored selection untouched.
      ...(canUseApi ? { apiCollectionIds: [...form.apiCollectionIds] } : {}),
      ...(canUseMcp ? { mcpConnectionIds: [...form.mcpConnectionIds] } : {}),
      showSources: form.showSources,
      allowedOrigins: origins,
      rateLimitPerMinute: rate,
      dailyQuota: quota,
      language: form.language,
      systemPrompt: form.systemPrompt.trim() || null,
      welcomeMessage: form.welcomeMessage.trim() || null,
      suggestedQuestions: suggestions.length ? suggestions : null,
      fallbackMessage: form.fallbackMessage.trim() || null,
      theme: {
        ...(form.title.trim() ? { title: form.title.trim() } : {}),
        ...(color ? { primaryColor: color } : {}),
        position: form.position,
        mode: form.mode,
        ...(avatar ? { avatarUrl: avatar } : {}),
      },
    },
  };
}

type Props = {
  scope: AppScope;
  folders: KnowledgeFolderNode[];
  canManage: boolean;
  /** knowledge.api.view: show the "Koleksi API" group in the editor. */
  canUseApi?: boolean;
  /** knowledge.mcp.view: show the "Koneksi MCP" group in the editor. */
  canUseMcp?: boolean;
  onError: (title: string, message: string) => void;
  onInfo: (title: string, message: string) => void;
};

/**
 * Knowledge › Widget: chat widgets that visitors of the app's websites can use. Each widget has its own folder scope,
 * allowed origins, limits and look; the public key in the snippet identifies it, nothing else.
 */
export default function WidgetsPanel({
  scope,
  folders,
  canManage,
  canUseApi = false,
  canUseMcp = false,
  onError,
  onInfo,
}: Props) {
  const [widgets, setWidgets] = useState<WidgetKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** null = list; "new" = create; a widget = edit. */
  const [editing, setEditing] = useState<WidgetKey | "new" | null>(null);
  const [rotateTarget, setRotateTarget] = useState<WidgetKey | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WidgetKey | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setWidgets(await listWidgetKeys(scope));
      setLoadError(null);
    } catch (error) {
      setLoadError(errorText(error));
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const replaceWidget = (widget: WidgetKey) =>
    setWidgets((current) => {
      const exists = current.some((item) => item.id === widget.id);
      return exists
        ? current.map((item) => (item.id === widget.id ? widget : item))
        : [widget, ...current];
    });

  if (!canManage) {
    return (
      <p className="rounded-lg border border-[var(--border-default)] p-4 text-sm text-[var(--text-secondary)]">
        Anda butuh izin <code>knowledge.widgets.manage</code> di organisasi ini
        untuk mengatur widget.
      </p>
    );
  }

  if (editing !== null) {
    return (
      <WidgetEditor
        scope={scope}
        folders={folders}
        canUseApi={canUseApi}
        canUseMcp={canUseMcp}
        widget={editing === "new" ? null : editing}
        onBack={() => setEditing(null)}
        onSaved={(widget, created) => {
          replaceWidget(widget);
          setEditing(widget);
          onInfo(
            created ? "Widget dibuat" : "Widget disimpan",
            created
              ? "Salin snippet dan pasang di website Anda. Preview di sebelah kanan memakai widget yang baru dibuat."
              : "Perubahan berlaku di website dalam ±30 detik.",
          );
        }}
        onError={onError}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Widget chat
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Pasang asisten yang menjawab dari dokumen App ini di website Anda.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setEditing("new")}
          disabled={folders.length === 0}
          title={folders.length === 0 ? "Buat folder & upload dokumen dulu" : undefined}
        >
          <Plus className="mr-1 h-4 w-4" /> Widget baru
        </Button>
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-600">
          Widget tidak bisa dimuat: {loadError}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--text-secondary)]">Memuat widget…</p>
      ) : widgets.length === 0 && !loadError ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-[var(--border-default)] p-8 text-center">
          <MessageCircle className="h-8 w-8 text-[var(--text-secondary)]" />
          <p className="text-sm text-[var(--text-primary)]">Belum ada widget.</p>
          <p className="max-w-md text-xs text-[var(--text-secondary)]">
            {folders.length === 0
              ? "Buat folder dan upload dokumen di sub-tab Dokumen, lalu kembali ke sini."
              : "Buat widget, pilih folder yang boleh dijawab, lalu tempel snippet-nya di website."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {widgets.map((widget) => (
            <WidgetCard
              key={widget.id}
              widget={widget}
              folders={folders}
              onEdit={() => setEditing(widget)}
              onRotate={() => setRotateTarget(widget)}
              onDelete={() => setDeleteTarget(widget)}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={rotateTarget !== null}
        onClose={() => !confirmBusy && setRotateTarget(null)}
        onConfirm={async () => {
          if (!rotateTarget) return;
          setConfirmBusy(true);
          try {
            replaceWidget(await rotateWidgetKey(scope, rotateTarget.id));
            setRotateTarget(null);
            onInfo(
              "Key diganti",
              "Key lama langsung tidak berlaku. Ganti snippet di website dengan yang baru.",
            );
          } catch (error) {
            onError("Gagal mengganti key", errorText(error));
          } finally {
            setConfirmBusy(false);
          }
        }}
        title="Ganti public key?"
        message="Widget di website yang masih memakai key lama akan berhenti tampil sampai snippet diganti dengan yang baru."
        detail={rotateTarget?.name}
        confirmLabel="Ganti key"
        cancelLabel="Batal"
        variant="warning"
        loading={confirmBusy}
      />

      <ConfirmModal
        isOpen={deleteTarget !== null}
        onClose={() => !confirmBusy && setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setConfirmBusy(true);
          try {
            await deleteWidgetKey(scope, deleteTarget.id);
            setWidgets((current) =>
              current.filter((item) => item.id !== deleteTarget.id),
            );
            setDeleteTarget(null);
          } catch (error) {
            onError("Gagal menghapus widget", errorText(error));
          } finally {
            setConfirmBusy(false);
          }
        }}
        title="Hapus widget?"
        message="Widget berhenti tampil di semua website yang memasangnya. Riwayat pemakaian tetap tercatat."
        detail={deleteTarget?.name}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={confirmBusy}
      />
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard blocked: the text is visible to copy by hand
        }
      }}
    >
      {copied ? <Check className="mr-1 h-4 w-4" /> : <Copy className="mr-1 h-4 w-4" />}
      {copied ? "Tersalin" : label}
    </Button>
  );
}

function WidgetCard({
  widget,
  folders,
  onEdit,
  onRotate,
  onDelete,
}: {
  widget: WidgetKey;
  folders: KnowledgeFolderNode[];
  onEdit: () => void;
  onRotate: () => void;
  onDelete: () => void;
}) {
  const folderNames = useMemo(() => {
    const byId = new Map(flattenFolders(folders).map((item) => [item.id, item.label]));
    return widget.folderIds.map((id) => byId.get(id) ?? `#${id} (dihapus)`);
  }, [folders, widget.folderIds]);
  const percent = Math.min(100, Math.round((widget.asksToday / widget.dailyQuota) * 100));

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-default)] p-4">
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 h-8 w-8 shrink-0 rounded-full"
          style={{ background: widget.theme.primaryColor ?? "#2563eb" }}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-medium text-[var(--text-primary)]">{widget.name}</p>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                widget.isActive
                  ? "bg-green-500/10 text-green-600"
                  : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
              }`}
            >
              {widget.isActive ? "Aktif" : "Nonaktif"}
            </span>
          </div>
          <p className="truncate text-xs text-[var(--text-secondary)]" title={folderNames.join(", ")}>
            Folder: {folderNames.join(", ")}
          </p>
          {(widget.apiCollectionIds?.length ?? 0) > 0 && (
            <p className="truncate text-xs text-[var(--text-secondary)]">
              Koleksi API: {widget.apiCollectionIds.length}
            </p>
          )}
          {(widget.mcpConnectionIds?.length ?? 0) > 0 && (
            <p className="truncate text-xs text-[var(--text-secondary)]">
              Koneksi MCP: {widget.mcpConnectionIds.length}
            </p>
          )}
          <p className="truncate text-xs text-[var(--text-secondary)]" title={widget.allowedOrigins.join(", ")}>
            Origin: {widget.allowedOrigins.join(", ")}
          </p>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-[var(--text-secondary)]">
          <span>Pertanyaan hari ini</span>
          <span>
            {widget.asksToday} / {widget.dailyQuota}
          </span>
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-[var(--bg-hover)]">
          <div
            className={`h-1.5 rounded-full ${percent >= 90 ? "bg-red-500" : "bg-[var(--action-primary)]"}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <code className="block overflow-x-auto whitespace-nowrap rounded bg-[var(--bg-hover)] px-2 py-1.5 text-[11px] text-[var(--text-primary)]">
        {widget.snippet}
      </code>

      <div className="flex flex-wrap gap-2">
        <CopyButton text={widget.snippet} label="Salin snippet" />
        <Button size="sm" variant="outline" onClick={onEdit}>
          <Pencil className="mr-1 h-4 w-4" /> Atur & preview
        </Button>
        <Button size="sm" variant="outline" onClick={onRotate}>
          <KeyRound className="mr-1 h-4 w-4" /> Ganti key
        </Button>
        <Button size="sm" variant="outline" onClick={onDelete} className="text-red-600">
          <Trash2 className="mr-1 h-4 w-4" /> Hapus
        </Button>
      </div>
    </div>
  );
}

const fieldClass =
  "w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]";

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-[var(--border-default)] p-4">
      <div>
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h4>
        {hint && <p className="text-xs text-[var(--text-secondary)]">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-sm font-medium text-[var(--text-primary)]">{label}</span>
      {children}
      {hint && <span className="block text-xs text-[var(--text-secondary)]">{hint}</span>}
    </label>
  );
}

function WidgetEditor({
  scope,
  folders,
  canUseApi,
  canUseMcp,
  widget,
  onBack,
  onSaved,
  onError,
}: {
  scope: AppScope;
  folders: KnowledgeFolderNode[];
  canUseApi: boolean;
  canUseMcp: boolean;
  widget: WidgetKey | null;
  onBack: () => void;
  onSaved: (widget: WidgetKey, created: boolean) => void;
  onError: (title: string, message: string) => void;
}) {
  const [form, setForm] = useState<FormState>(() => (widget ? formFrom(widget) : emptyForm(folders)));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  /** Bumped after every save so the preview iframe reloads with the new settings. */
  const [previewVersion, setPreviewVersion] = useState(0);

  useEffect(() => {
    if (widget) setForm(formFrom(widget));
  }, [widget]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const toggleFolder = (node: KnowledgeFolderNode) =>
    setForm((current) => {
      const next = new Set(current.folderIds);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return { ...current, folderIds: next };
    });

  const save = async () => {
    const { input, error } = toInput(form, canUseApi, canUseMcp);
    if (!input) {
      setFormError(error ?? "Periksa isian.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const saved = widget
        ? await updateWidgetKey(scope, widget.id, input)
        : await createWidgetKey(scope, input);
      setPreviewVersion((value) => value + 1);
      onSaved(saved, !widget);
    } catch (err) {
      onError("Gagal menyimpan widget", errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const previewSrc = widget
    ? `/widget-preview?key=${encodeURIComponent(widget.publicKey)}&v=${previewVersion}-${widget.updatedAt}`
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-1 h-4 w-4" /> Daftar widget
        </Button>
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold text-[var(--text-primary)]">
          {widget ? widget.name : "Widget baru"}
        </h3>
        <Button size="sm" onClick={save} disabled={saving}>
          {saving ? "Menyimpan…" : widget ? "Simpan" : "Buat widget"}
        </Button>
      </div>

      {formError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">{formError}</div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Section title="Umum">
            <Input
              label="Nama widget"
              value={form.name}
              maxLength={100}
              placeholder="mis. Bantuan Console"
              onChange={(event) => set("name", event.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => set("isActive", event.target.checked)}
                className="h-4 w-4 accent-[var(--action-primary)]"
              />
              Aktif (nonaktifkan untuk menyembunyikan widget tanpa mencabut snippet)
            </label>
          </Section>

          <Section
            title="Sumber jawaban"
            hint="Widget hanya menjawab dari folder ini. Pengunjung tidak bisa mengubahnya."
          >
            <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border-default)] p-2">
              <FolderTree nodes={folders} checkedIds={form.folderIds} onToggleCheck={toggleFolder} />
            </div>
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={form.includeSubfolders}
                onChange={(event) => set("includeSubfolders", event.target.checked)}
                className="h-4 w-4 accent-[var(--action-primary)]"
              />
              Sertakan subfolder
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={form.showSources}
                onChange={(event) => set("showSources", event.target.checked)}
                className="h-4 w-4 accent-[var(--action-primary)]"
              />
              Tampilkan sumber di bawah jawaban (hanya yang benar-benar dikutip, termasuk cuplikan data hidup)
            </label>
          </Section>

          {canUseApi && (
            <Section
              title="Koleksi API (data hidup)"
              hint="AI boleh memanggil endpoint dari koleksi ini saat menjawab. Widget hanya memakai endpoint yang aktif dan ditandai Aman untuk publik."
            >
              <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border-default)] p-2">
                <ApiCollectionChecklist
                  scope={scope}
                  checkedIds={form.apiCollectionIds}
                  onChange={(next) => set("apiCollectionIds", next)}
                />
              </div>
            </Section>
          )}

          {canUseMcp && (
            <Section
              title="Koneksi MCP (data hidup)"
              hint="AI boleh memanggil tool dari koneksi ini saat menjawab. Widget hanya memakai tool yang aktif, baca saja, dan ditandai Publik."
            >
              <div className="max-h-64 overflow-y-auto rounded-lg border border-[var(--border-default)] p-2">
                <McpConnectionChecklist
                  scope={scope}
                  checkedIds={form.mcpConnectionIds}
                  onChange={(next) => set("mcpConnectionIds", next)}
                />
              </div>
            </Section>
          )}

          <Section title="Keamanan & batas" hint="Origin console selalu diizinkan untuk preview.">
            <Field
              label="Website yang boleh memakai widget"
              hint="Satu origin per baris, mis. https://contoh.com. Pakai https://*.contoh.com untuk semua subdomain."
            >
              <textarea
                className={`${fieldClass} font-mono`}
                rows={3}
                value={form.allowedOrigins}
                onChange={(event) => set("allowedOrigins", event.target.value)}
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Pertanyaan per menit (semua pengunjung)"
                type="number"
                min={1}
                max={600}
                value={form.rateLimitPerMinute}
                onChange={(event) => set("rateLimitPerMinute", event.target.value)}
              />
              <Input
                label="Kuota pertanyaan per hari"
                type="number"
                min={1}
                max={100000}
                value={form.dailyQuota}
                onChange={(event) => set("dailyQuota", event.target.value)}
              />
            </div>
          </Section>

          <Section
            title="Perilaku AI"
            hint="Aturan platform (hanya menjawab dari dokumen) selalu berlaku; instruksi di sini menambah, tidak menggantikan."
          >
            <Field label="Bahasa">
              <select
                className={fieldClass}
                value={form.language}
                onChange={(event) => set("language", event.target.value as WidgetLanguage)}
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
            </Field>
            <Field label="Persona / instruksi tambahan" hint="Maks. 2000 karakter.">
              <textarea
                className={fieldClass}
                rows={3}
                maxLength={2000}
                placeholder="Kamu asisten console Bagdja. Jawab singkat dan arahkan ke menu yang tepat."
                value={form.systemPrompt}
                onChange={(event) => set("systemPrompt", event.target.value)}
              />
            </Field>
            <Field label="Pesan sambutan">
              <textarea
                className={fieldClass}
                rows={2}
                maxLength={500}
                placeholder="Halo! Ada yang bisa dibantu?"
                value={form.welcomeMessage}
                onChange={(event) => set("welcomeMessage", event.target.value)}
              />
            </Field>
            <Field label="Saran pertanyaan" hint={`Satu per baris, maks. ${MAX_SUGGESTIONS}.`}>
              <textarea
                className={fieldClass}
                rows={3}
                value={form.suggestedQuestions}
                onChange={(event) => set("suggestedQuestions", event.target.value)}
              />
            </Field>
            <Field
              label="Jawaban bila tidak ditemukan"
              hint="Dipakai saat dokumen tidak memuat jawaban, dan saat kuota harian habis."
            >
              <textarea
                className={fieldClass}
                rows={2}
                maxLength={500}
                placeholder="Maaf, saya belum tahu jawabannya. Hubungi support@contoh.com."
                value={form.fallbackMessage}
                onChange={(event) => set("fallbackMessage", event.target.value)}
              />
            </Field>
          </Section>

          <Section title="Tampilan">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Judul header"
                value={form.title}
                maxLength={60}
                placeholder={form.name || "Nama widget"}
                onChange={(event) => set("title", event.target.value)}
              />
              <Field label="Warna utama">
                <div className="flex gap-2">
                  <input
                    type="color"
                    aria-label="Pilih warna"
                    value={HEX_COLOR.test(form.primaryColor) && form.primaryColor.length === 7 ? form.primaryColor : "#2563eb"}
                    onChange={(event) => set("primaryColor", event.target.value)}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded border border-[var(--border-default)] bg-transparent"
                  />
                  <input
                    className={`${fieldClass} font-mono`}
                    value={form.primaryColor}
                    placeholder="#2563eb"
                    onChange={(event) => set("primaryColor", event.target.value)}
                  />
                </div>
              </Field>
              <Field label="Posisi">
                <select
                  className={fieldClass}
                  value={form.position}
                  onChange={(event) => set("position", event.target.value as WidgetPosition)}
                >
                  <option value="bottom-right">Kanan bawah</option>
                  <option value="bottom-left">Kiri bawah</option>
                </select>
              </Field>
              <Field label="Mode warna">
                <select
                  className={fieldClass}
                  value={form.mode}
                  onChange={(event) => set("mode", event.target.value as WidgetMode)}
                >
                  <option value="auto">Ikuti perangkat pengunjung</option>
                  <option value="light">Terang</option>
                  <option value="dark">Gelap</option>
                </select>
              </Field>
            </div>
            <AssetSelector
              label="Avatar (opsional)"
              value={form.avatarUrl}
              onChange={(url) => set("avatarUrl", url)}
              helpText="Pilih gambar dari Assets organisasi aktif, tampil di header widget."
            />
            <Input
              label="Atau tempel URL gambar (https)"
              value={form.avatarUrl}
              placeholder="https://…/logo.png"
              onChange={(event) => set("avatarUrl", event.target.value)}
            />
          </Section>
        </div>

        <aside className="space-y-3 xl:sticky xl:top-4 xl:self-start">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
              <Eye className="h-4 w-4" /> Preview
            </h4>
            {previewSrc && (
              <button
                type="button"
                onClick={() => setPreviewVersion((value) => value + 1)}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Muat ulang
              </button>
            )}
          </div>
          {previewSrc ? (
            <iframe
              key={previewSrc}
              src={previewSrc}
              title="Preview widget"
              className="h-[640px] w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]"
            />
          ) : (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-[var(--border-default)] p-4 text-center text-sm text-[var(--text-secondary)]">
              Simpan widget dulu untuk melihat preview dan snippet.
            </div>
          )}
          <p className="text-xs text-[var(--text-secondary)]">
            Preview memakai pengaturan yang sudah disimpan dan dihitung ke kuota widget.
          </p>
          {widget && (
            <div className="space-y-2 rounded-lg border border-[var(--border-default)] p-3">
              <p className="text-xs font-medium text-[var(--text-primary)]">Snippet</p>
              <code className="block break-all rounded bg-[var(--bg-hover)] px-2 py-1.5 text-[11px] text-[var(--text-primary)]">
                {widget.snippet}
              </code>
              <CopyButton text={widget.snippet} label="Salin snippet" />
              <p className="text-xs text-[var(--text-secondary)]">
                Tempel sebelum <code>&lt;/body&gt;</code>. Buka lewat kode:{" "}
                <code>window.BagdjaKnowledge.open()</code>
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
