"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  Check,
  Copy,
  KeyRound,
  Laptop,
  MessageCircle,
  Monitor,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Users,
} from "lucide-react";
import AlertModal, { type AlertType } from "@/components/AlertModal";
import { AssetSelector } from "@/components/AssetSelector";
import ConfirmModal from "@/components/ConfirmModal";
import { Button } from "@/components/Button";
import { Input } from "@/ui/input";
import type { AppScope } from "@/lib/console-user-api";
import {
  createChatWidget,
  deleteChatWidget,
  listChatWidgets,
  revokeChatWidgetKey,
  rotateChatWidgetKey,
  updateChatWidget,
  DEFAULT_CHAT_WIDGET_THEME,
  type ChatWidget,
  type ChatWidgetIdentityField,
  type ChatWidgetTheme,
} from "@/lib/chat-console-api";

const fieldClass =
  "w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]";

type PreviewMode = "visitor" | "agent" | "admin";
type PreviewViewport = "desktop" | "mobile";

interface FormState {
  name: string;
  enabled: boolean;
  allowedOrigins: string;
  identityFields: ChatWidgetIdentityField[];
  welcomeMessage: string;
  suggestions: string;
  offlineMessage: string;
  theme: ChatWidgetTheme;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function defaultOrigins(): string {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function newForm(): FormState {
  return {
    name: "",
    enabled: true,
    allowedOrigins: defaultOrigins(),
    identityFields: ["name", "email"],
    welcomeMessage: "Ada yang bisa kami bantu?",
    suggestions: "",
    offlineMessage: "Tim kami sedang offline.",
    theme: { ...DEFAULT_CHAT_WIDGET_THEME },
  };
}

function widgetForm(widget: ChatWidget): FormState {
  return {
    name: widget.name,
    enabled: widget.enabled,
    allowedOrigins: widget.allowedOrigins.join("\n"),
    identityFields: widget.identityFields,
    welcomeMessage: widget.welcomeMessage ?? "",
    suggestions: widget.suggestions.join("\n"),
    offlineMessage: widget.offlineMessage ?? "",
    theme: { ...widget.theme },
  };
}

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formInput(form: FormState) {
  return {
    name: form.name,
    enabled: form.enabled,
    allowedOrigins: lines(form.allowedOrigins),
    identityFields: form.identityFields,
    welcomeMessage: form.welcomeMessage || null,
    suggestions: lines(form.suggestions),
    offlineMessage: form.offlineMessage || null,
    aiEnabled: false,
    theme: form.theme,
  };
}

export default function ChatWidgetsPanel({
  scope,
  canManage,
}: {
  scope: AppScope;
  canManage: boolean;
}) {
  const [widgets, setWidgets] = useState<ChatWidget[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ChatWidget | "new" | null>(null);
  const [form, setForm] = useState<FormState>(newForm());
  const [previewMode, setPreviewMode] = useState<PreviewMode>("visitor");
  const [previewViewport, setPreviewViewport] =
    useState<PreviewViewport>("desktop");
  const [busy, setBusy] = useState(false);
  const [rotateTarget, setRotateTarget] = useState<ChatWidget | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ChatWidget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatWidget | null>(null);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    type: AlertType;
    title: string;
    message: string;
  }>({ isOpen: false, type: "info", title: "", message: "" });

  const load = useCallback(async () => {
    try {
      setWidgets(await listChatWidgets(scope));
    } catch (error) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Chat widget gagal dimuat",
        message: errorText(error),
      });
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const editingWidget = editing && editing !== "new" ? editing : null;
  const previewWidget = useMemo(
    () =>
      editingWidget
        ? { ...editingWidget, ...formInput(form) }
        : ({
            id: "preview",
            appId: scope.appId,
            orgId: scope.orgId,
            scopeType: null,
            scopeId: null,
            createdAt: "",
            updatedAt: "",
            publicKey: null,
            snippet: null,
            ...formInput(form),
          } as ChatWidget),
    [editingWidget, form, scope],
  );

  const openCreate = () => {
    setEditing("new");
    setForm(newForm());
  };

  const openEdit = (widget: ChatWidget) => {
    setEditing(widget);
    setForm(widgetForm(widget));
  };

  const save = async () => {
    const allowedOrigins = lines(form.allowedOrigins);
    if (allowedOrigins.length === 0) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Origin website wajib diisi",
        message: "Tambahkan minimal satu origin website yang boleh memakai widget.",
      });
      return;
    }
    if (form.identityFields.length === 0) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Identitas wajib diatur",
        message: "Pilih minimal satu field identitas yang wajib diisi visitor.",
      });
      return;
    }
    if (allowedOrigins.length > 20) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Terlalu banyak origin website",
        message: "Maksimal 20 origin website per widget.",
      });
      return;
    }

    setBusy(true);
    try {
      const saved =
        editing === "new"
          ? await createChatWidget(scope, formInput(form))
          : editing
            ? await updateChatWidget(scope, editing.id, formInput(form))
            : null;
      if (saved) {
        setWidgets((current) =>
          editing === "new"
            ? [saved, ...current]
            : current.map((item) => (item.id === saved.id ? saved : item)),
        );
        setEditing(saved);
        setForm(widgetForm(saved));
        setAlert({
          isOpen: true,
          type: "success",
          title: "Widget tersimpan",
          message: "Konfigurasi widget Chat berhasil disimpan.",
        });
      }
    } catch (error) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Widget gagal disimpan",
        message: errorText(error),
      });
    } finally {
      setBusy(false);
    }
  };

  const rotate = async () => {
    if (!rotateTarget) return;
    setBusy(true);
    try {
      const saved = await rotateChatWidgetKey(scope, rotateTarget.id);
      setWidgets((current) =>
        current.map((item) => (item.id === saved.id ? saved : item)),
      );
      setRotateTarget(null);
      setAlert({
        isOpen: true,
        type: "success",
        title: "Key berhasil diganti",
        message: "Gunakan snippet baru pada website.",
      });
    } catch (error) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Key gagal diganti",
        message: errorText(error),
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteChatWidget(scope, deleteTarget.id);
      setWidgets((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      setEditing(null);
    } catch (error) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Widget gagal dihapus",
        message: errorText(error),
      });
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    if (!revokeTarget) return;
    setBusy(true);
    try {
      await revokeChatWidgetKey(scope, revokeTarget.id);
      setWidgets((current) =>
        current.map((item) =>
          item.id === revokeTarget.id
            ? { ...item, publicKey: null, snippet: null }
            : item,
        ),
      );
      setRevokeTarget(null);
      setAlert({
        isOpen: true,
        type: "success",
        title: "Key dicabut",
        message: "Widget berhenti menerima request dengan key lama.",
      });
    } catch (error) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Key gagal dicabut",
        message: errorText(error),
      });
    } finally {
      setBusy(false);
    }
  };

  if (!canManage) {
    return (
      <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-700">
        Anda butuh izin <code>chat.admin.widget.manage</code>.
      </div>
    );
  }

  const confirmations = (
    <>
      <ConfirmModal
        isOpen={rotateTarget !== null}
        onClose={() => setRotateTarget(null)}
        onConfirm={rotate}
        title="Ganti public key?"
        message="Key lama tetap berlaku selama grace period. Gunakan snippet baru setelah rotasi."
        detail={rotateTarget?.name}
        confirmLabel="Ganti key"
        cancelLabel="Batal"
        variant="warning"
        loading={busy}
      />
      <ConfirmModal
        isOpen={revokeTarget !== null}
        onClose={() => setRevokeTarget(null)}
        onConfirm={revoke}
        title="Cabut public key?"
        message="Widget berhenti menerima request dengan key saat ini."
        detail={revokeTarget?.name}
        confirmLabel="Cabut key"
        cancelLabel="Batal"
        variant="danger"
        loading={busy}
      />
      <ConfirmModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="Hapus widget?"
        message="Widget dan key-nya akan berhenti digunakan."
        detail={deleteTarget?.name}
        confirmLabel="Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={busy}
      />
      <AlertModal
        isOpen={alert.isOpen}
        onClose={() => setAlert((current) => ({ ...current, isOpen: false }))}
        type={alert.type}
        title={alert.title}
        message={alert.message}
      />
    </>
  );

  if (editing !== null) {
    return (
      <div className="grid min-h-[680px] grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-4">
          <Button size="sm" variant="outline" onClick={() => setEditing(null)}>
            ← Kembali ke daftar
          </Button>
          <Editor
            editing={editing}
            form={form}
            setForm={setForm}
            busy={busy}
            onSave={() => void save()}
            onClose={() => setEditing(null)}
          />
        </div>
        <Preview
          widget={previewWidget}
          mode={previewMode}
          setMode={setPreviewMode}
          viewport={previewViewport}
          setViewport={setPreviewViewport}
        />
        {confirmations}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Chat Widgets
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Widget visitor untuk aplikasi ini.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-1 h-4 w-4" /> Widget baru
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-[var(--text-secondary)]">Memuat widget...</p>
      ) : widgets.length === 0 ? (
        <EmptyState onCreate={openCreate} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {widgets.map((widget) => (
            <WidgetCard
              key={widget.id}
              widget={widget}
              onEdit={() => openEdit(widget)}
              onRotate={() => setRotateTarget(widget)}
              onRevoke={() => setRevokeTarget(widget)}
              onDelete={() => setDeleteTarget(widget)}
            />
          ))}
        </div>
      )}

      {confirmations}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border-default)] p-8 text-center">
      <MessageCircle className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
      <p className="mt-3 font-medium text-[var(--text-primary)]">
        Belum ada Chat Widget
      </p>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        Buat widget pertama untuk website aplikasi ini.
      </p>
      <Button className="mt-4" onClick={onCreate}>
        Buat widget
      </Button>
    </div>
  );
}

function WidgetCard({
  widget,
  onEdit,
  onRotate,
  onRevoke,
  onDelete,
}: {
  widget: ChatWidget;
  onEdit: () => void;
  onRotate: () => void;
  onRevoke: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-[var(--text-primary)]">
            {widget.name}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {widget.allowedOrigins.join(", ") || "Belum ada origin"}
          </p>
        </div>
        <span
          className={`rounded-full px-2 py-1 text-xs ${
            widget.enabled
              ? "bg-emerald-500/10 text-emerald-600"
              : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
          }`}
        >
          {widget.enabled ? "Aktif" : "Nonaktif"}
        </span>
      </div>
      {widget.snippet && (
        <code className="mt-3 block overflow-x-auto whitespace-nowrap rounded bg-[var(--bg-hover)] px-2 py-2 text-[11px]">
          {widget.snippet}
        </code>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {widget.snippet && (
          <CopyButton text={widget.snippet} label="Salin snippet" />
        )}
        <Button size="sm" variant="outline" onClick={onEdit}>
          <Pencil className="mr-1 h-4 w-4" /> Atur
        </Button>
        <Button size="sm" variant="outline" onClick={onRotate}>
          <KeyRound className="mr-1 h-4 w-4" /> Ganti key
        </Button>
        <Button size="sm" variant="outline" onClick={onRevoke}>
          Cabut key
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onDelete}
          className="text-red-600"
        >
          <Trash2 className="mr-1 h-4 w-4" /> Hapus
        </Button>
      </div>
    </div>
  );
}

function Editor({
  editing,
  form,
  setForm,
  busy,
  onSave,
  onClose,
}: {
  editing: ChatWidget | "new";
  form: FormState;
  setForm: Dispatch<SetStateAction<FormState>>;
  busy: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const setTheme = <K extends keyof ChatWidgetTheme>(
    key: K,
    value: ChatWidgetTheme[K],
  ) =>
    setForm((current) => ({
      ...current,
      theme: { ...current.theme, [key]: value },
    }));

  return (
    <div className="rounded-xl border border-[var(--border-default)] p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-[var(--text-primary)]">
          {editing === "new" ? "Buat widget" : "Edit widget"}
        </h3>
        <Button size="sm" variant="outline" onClick={onClose}>
          Tutup
        </Button>
      </div>

      <div className="mt-4 grid gap-4">
        <Field label="Nama widget">
          <input
            className={fieldClass}
            value={form.name}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>
        <Field label="Welcome message">
          <input
            className={fieldClass}
            value={form.welcomeMessage}
            onChange={(event) => set("welcomeMessage", event.target.value)}
          />
        </Field>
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
        <Field label="Suggestions" hint="Satu suggestion per baris">
          <textarea
            className={fieldClass}
            rows={4}
            value={form.suggestions}
            onChange={(event) => set("suggestions", event.target.value)}
          />
        </Field>
        <Field label="Offline message">
          <input
            className={fieldClass}
            value={form.offlineMessage}
            onChange={(event) => set("offlineMessage", event.target.value)}
          />
        </Field>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {(["name", "email", "phone"] as ChatWidgetIdentityField[]).map(
          (field) => (
            <label key={field} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.identityFields.includes(field)}
                onChange={(event) =>
                  set(
                    "identityFields",
                    event.target.checked
                      ? [...form.identityFields, field]
                      : form.identityFields.filter((item) => item !== field),
                  )
                }
              />
              {field}
            </label>
          ),
        )}
      </div>
      <p className="mt-2 text-xs text-[var(--text-secondary)]">
        Semua field identitas yang dipilih wajib diisi sebelum visitor mengirim
        pertanyaan awal.
      </p>

      <div className="mt-4 grid gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(event) => set("enabled", event.target.checked)}
          />
          Widget aktif
        </label>
      </div>

      <ThemeEditor theme={form.theme} setTheme={setTheme} />

      <div className="mt-5 flex justify-end">
        <Button onClick={onSave} disabled={busy || !form.name.trim()}>
          Simpan widget
        </Button>
      </div>
    </div>
  );
}

function ThemeEditor({
  theme,
  setTheme,
}: {
  theme: ChatWidgetTheme;
  setTheme: <K extends keyof ChatWidgetTheme>(
    key: K,
    value: ChatWidgetTheme[K],
  ) => void;
}) {
  return (
    <div className="mt-5 rounded-lg border border-[var(--border-default)] p-4">
      <h4 className="font-medium text-[var(--text-primary)]">Tema widget</h4>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ColorField
          label="Primary"
          value={theme.primaryColor}
          onChange={(v) => setTheme("primaryColor", v)}
        />
        <ColorField
          label="Secondary"
          value={theme.secondaryColor}
          onChange={(v) => setTheme("secondaryColor", v)}
        />
        <ColorField
          label="Text"
          value={theme.textColor}
          onChange={(v) => setTheme("textColor", v)}
        />
        <ColorField
          label="Background"
          value={theme.backgroundColor}
          onChange={(v) => setTheme("backgroundColor", v)}
        />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Mode">
          <select
            className={fieldClass}
            value={theme.mode}
            onChange={(event) =>
              setTheme("mode", event.target.value as ChatWidgetTheme["mode"])
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </Field>
        <Field label="Posisi">
          <select
            className={fieldClass}
            value={theme.position}
            onChange={(event) =>
              setTheme(
                "position",
                event.target.value as ChatWidgetTheme["position"],
              )
            }
          >
            <option value="bottom-right">Bawah kanan</option>
            <option value="bottom-left">Bawah kiri</option>
          </select>
        </Field>
        <Field label="Font">
          <select
            className={fieldClass}
            value={theme.fontSize}
            onChange={(event) =>
              setTheme(
                "fontSize",
                event.target.value as ChatWidgetTheme["fontSize"],
              )
            }
          >
            <option value="small">Kecil</option>
            <option value="medium">Medium</option>
            <option value="large">Besar</option>
          </select>
        </Field>
        <Field label="Border radius">
          <input
            className={fieldClass}
            type="number"
            min={0}
            max={32}
            value={theme.borderRadius}
            onChange={(event) =>
              setTheme("borderRadius", Number(event.target.value))
            }
          />
        </Field>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <AssetSelector
            label="Launcher icon"
            value={theme.launcherIconUrl ?? undefined}
            onChange={(url) => setTheme("launcherIconUrl", url || null)}
            helpText="Pilih gambar dari Assets organisasi aktif."
            filterByGroup="icon"
          />
          <Input
            label="Atau tempel URL icon (https)"
            value={theme.launcherIconUrl ?? ""}
            placeholder="https://…/icon.png"
            onChange={(event) =>
              setTheme("launcherIconUrl", event.target.value || null)
            }
          />
        </div>
        <div className="space-y-2">
          <AssetSelector
            label="Avatar"
            value={theme.avatarUrl ?? undefined}
            onChange={(url) => setTheme("avatarUrl", url || null)}
            helpText="Pilih gambar dari Assets organisasi aktif."
            filterByGroup="logo"
          />
          <Input
            label="Atau tempel URL avatar (https)"
            value={theme.avatarUrl ?? ""}
            placeholder="https://…/avatar.png"
            onChange={(event) =>
              setTheme("avatarUrl", event.target.value || null)
            }
          />
        </div>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-xs text-[var(--text-secondary)]">
      {label}
      <div className="mt-1 flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          className={fieldClass}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </label>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-xs text-[var(--text-secondary)]">
      {label}
      {hint && <span className="ml-1 text-[10px]">({hint})</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Preview({
  widget,
  mode,
  setMode,
  viewport,
  setViewport,
}: {
  widget: ChatWidget;
  mode: PreviewMode;
  setMode: (mode: PreviewMode) => void;
  viewport: PreviewViewport;
  setViewport: (viewport: PreviewViewport) => void;
}) {
  const size =
    viewport === "mobile" ? "w-[320px] h-[560px]" : "w-full h-[620px]";
  return (
    <div className="rounded-xl border border-[var(--border-default)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-[var(--text-primary)]">Preview</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Mock preview, tidak mengirim data nyata.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={viewport === "desktop" ? "primary" : "outline"}
            onClick={() => setViewport("desktop")}
          >
            <Monitor className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant={viewport === "mobile" ? "primary" : "outline"}
            onClick={() => setViewport("mobile")}
          >
            <Smartphone className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        {(["visitor", "agent", "admin"] as PreviewMode[]).map((item) => (
          <Button
            key={item}
            size="sm"
            variant={mode === item ? "primary" : "outline"}
            onClick={() => setMode(item)}
          >
            {item}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex justify-center overflow-hidden rounded-lg bg-[var(--bg-hover)] p-4">
        <div
          className={`${size} overflow-hidden rounded-xl border border-[var(--border-default)] bg-white`}
        >
          <PreviewContent widget={widget} mode={mode} />
        </div>
      </div>
      {widget.snippet && (
        <div className="mt-4 space-y-2 rounded-lg border border-[var(--border-default)] p-3">
          <p className="text-xs font-medium text-[var(--text-primary)]">
            Snippet
          </p>
          <code className="block break-all rounded bg-[var(--bg-hover)] px-2 py-1.5 text-[11px] text-[var(--text-primary)]">
            {widget.snippet}
          </code>
          <CopyButton text={widget.snippet} label="Salin snippet" />
        </div>
      )}
    </div>
  );
}

function PreviewContent({
  widget,
  mode,
}: {
  widget: ChatWidget;
  mode: PreviewMode;
}) {
  const theme = widget.theme;
  const panelStyle = {
    background: theme.backgroundColor,
    color: theme.textColor,
    borderRadius: theme.borderRadius,
  };
  const headerStyle = { background: theme.secondaryColor, color: "#FFFFFF" };
  const primaryStyle = { background: theme.primaryColor, color: "#FFFFFF" };
  return (
    <div className="relative h-full" style={panelStyle}>
      <div className="p-4" style={headerStyle}>
        <div className="flex items-center gap-2">
          {theme.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={theme.avatarUrl}
              alt=""
              className="h-8 w-8 rounded-full object-cover"
            />
          )}
          <p className="font-semibold">{widget.name || "Chat Widget"}</p>
        </div>
        <p className="text-xs opacity-80">
          {widget.welcomeMessage || "Ada yang bisa kami bantu?"}
        </p>
      </div>
      {mode === "visitor" && (
        <div className="p-4 text-sm">
          <p className="font-medium">Mulai percakapan</p>
          <div className="mt-3 space-y-2">
            <button className="w-full rounded-lg p-2" style={primaryStyle}>
              Lanjut tanpa identitas
            </button>
            <button className="w-full rounded-lg border p-2">
              Masukkan identitas
            </button>
            <button
              className="w-full rounded-lg p-2"
              style={{ background: theme.secondaryColor, color: "#FFFFFF" }}
            >
              Login dengan Bagdja
            </button>
          </div>
          {widget.suggestions.length > 0 && (
            <div className="mt-4">
              <p className="text-xs opacity-70">Suggestions</p>
              {widget.suggestions.slice(0, 3).map((suggestion) => (
                <p key={suggestion} className="mt-2 rounded-lg border p-2">
                  {suggestion}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
      {mode === "agent" && (
        <div className="p-4 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <Laptop className="h-4 w-4" /> Agent Inbox
          </div>
          {["Conversation 1", "Conversation 2", "Conversation 3"].map(
            (item) => (
              <div key={item} className="mt-3 rounded-lg border p-3">
                <p className="font-medium">{item}</p>
                <p className="text-xs opacity-70">
                  Waiting agent · mock preview
                </p>
              </div>
            ),
          )}
        </div>
      )}
      {mode === "admin" && (
        <div className="p-4 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <Users className="h-4 w-4" /> Admin Queue
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-lg border p-3">
              <p className="text-xs opacity-70">Open</p>
              <p className="text-xl font-semibold">12</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs opacity-70">Agents</p>
              <p className="text-xl font-semibold">4</p>
            </div>
          </div>
          <p className="mt-4 text-xs opacity-70">
            Handoff history · mock preview
          </p>
        </div>
      )}
      <div
        className="absolute grid h-12 w-12 place-items-center rounded-full shadow"
        style={{
          background: theme.primaryColor,
          [theme.position === "bottom-left" ? "left" : "right"]: 16,
          bottom: 16,
        }}
      >
        {theme.launcherIconUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={theme.launcherIconUrl}
            alt=""
            className="h-full w-full rounded-full object-cover"
          />
        )}
        {!theme.launcherIconUrl && (
          <MessageCircle
            className="h-6 w-6 text-white"
            aria-hidden="true"
          />
        )}
      </div>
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
          // clipboard blocked: text remains visible for manual copy
        }
      }}
    >
      {copied ? (
        <Check className="mr-1 h-4 w-4" />
      ) : (
        <Copy className="mr-1 h-4 w-4" />
      )}
      {copied ? "Tersalin" : label}
    </Button>
  );
}
