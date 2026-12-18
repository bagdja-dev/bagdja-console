"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  AudioLines,
  Captions,
  CheckCircle2,
  MessageSquareText,
  Mic,
  Save,
  Upload,
  Wand2,
} from "lucide-react";
import AlertModal, { type AlertType } from "@/components/AlertModal";
import { Button } from "@/components/Button";
import type { AppScope } from "@/lib/console-user-api";
import {
  getAppAitoolsSettings,
  setAppUploadHosts,
  type AppAitoolsSettings,
} from "@/lib/aitools-app-api";
import { useOrganizationPermissions } from "@/lib/use-organization-permissions";
import AppLlmSection from "./AppLlmSection";
import AppSttSection from "./AppSttSection";
import AppVcCharactersSection from "./AppVcCharactersSection";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function splitList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatNumber(value: number | null): string {
  return value === null ? "tanpa batas" : value.toLocaleString("id-ID");
}

type SubTab = "tts" | "vc" | "stt" | "llm";

/** Satu tab per kemampuan, sama dengan Infrastructure › AI Tools Config. */
const SUB_TABS: Array<{
  key: SubTab;
  label: string;
  icon: typeof AudioLines;
}> = [
  { key: "tts", label: "Text to Speech", icon: AudioLines },
  { key: "vc", label: "Voice Conversion", icon: Mic },
  { key: "stt", label: "Speech to Text", icon: Captions },
  { key: "llm", label: "LLM", icon: MessageSquareText },
];

const cardClass =
  "rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4";
const labelClass =
  "text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]";

/**
 * Applications › Owned › [App] › AI Tools (plan/aitools-service/overview.md §5.4). Model, suara dan batas diatur
 * platform dan hanya dibaca di sini; pemilik App mengatur host upload_url (AIT-D15) dan karakter suara VC miliknya
 * (AIT-D19).
 */
export default function AitoolsTab({
  orgId,
  appId,
}: {
  orgId: string;
  appId: string;
}) {
  const scope: AppScope = useMemo(() => ({ orgId, appId }), [orgId, appId]);
  const { hasOrgPermission } = useOrganizationPermissions();
  const canManage = hasOrgPermission(orgId, "aitools.settings.manage");

  const [tab, setTab] = useState<SubTab>("tts");
  const [settings, setSettings] = useState<AppAitoolsSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadOn, setUploadOn] = useState(false);
  const [hostsText, setHostsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    type: AlertType;
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: "success",
    title: "",
    message: "",
  });

  const applyHosts = (hosts: string[]) => {
    setUploadOn(hosts.length > 0);
    setHostsText(hosts.join("\n"));
  };

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await getAppAitoolsSettings(scope);
      setSettings(result);
      applyHosts(result.uploadHosts.hosts);
    } catch (error) {
      setLoadError(errorText(error));
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const savedHosts = settings?.uploadHosts.hosts ?? [];
  const draftHosts = uploadOn ? splitList(hostsText) : [];
  const dirty = JSON.stringify(draftHosts) !== JSON.stringify(savedHosts);

  const handleSave = async () => {
    if (uploadOn && draftHosts.length === 0) {
      setAlert({
        isOpen: true,
        type: "warning",
        title: "Host belum diisi",
        message: "Isi minimal satu host, atau matikan upload.",
      });
      return;
    }
    setSaving(true);
    try {
      const saved = await setAppUploadHosts(scope, draftHosts);
      setSettings((current) =>
        current ? { ...current, uploadHosts: saved } : current,
      );
      applyHosts(saved.hosts);
      setAlert({
        isOpen: true,
        type: "success",
        title: "Tersimpan",
        message: saved.hosts.length
          ? "Host upload langsung berlaku."
          : "upload_url dimatikan untuk App ini.",
      });
    } catch (error) {
      setAlert({
        isOpen: true,
        type: "error",
        title: "Gagal menyimpan",
        message: errorText(error),
      });
    } finally {
      setSaving(false);
    }
  };

  const renderTts = (settings: AppAitoolsSettings) => {
    const usage = settings.usage;
    return (
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Model dan batas diatur platform Bagdja. Panggil{" "}
          <code className="font-mono text-xs">POST /v1/audio/speech</code>{" "}
          dengan token App ini.
        </p>
        {!settings.configured && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Text to Speech belum dikonfigurasi untuk App ini; panggilan API akan
            dijawab 503. Hubungi tim Bagdja.
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Models (read only) */}
          <section className={`${cardClass} lg:col-span-2`}>
            <p className={labelClass}>Model yang bisa dipakai</p>
            {settings.models.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Belum ada model.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[var(--border-default)]">
                {settings.models.map((model) => (
                  <li key={model.id} className="py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm text-[var(--text-primary)] break-all">
                        {model.id}
                      </span>
                      {model.is_default && (
                        <span className="rounded border border-[var(--action-primary)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--action-primary)]">
                          default
                        </span>
                      )}
                      {model.available ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-600">
                          <CheckCircle2 className="h-3 w-3" /> tersedia
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--text-secondary)]">
                          belum tersedia
                        </span>
                      )}
                      {model.commercial_use === false && (
                        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          non-komersial
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] break-words">
                      Suara:{" "}
                      {model.voices.length ? model.voices.join(", ") : "—"}
                      {model.default_voice &&
                        ` (default ${model.default_voice})`}
                      {model.supports_instructions &&
                        " · mendukung gaya bicara (instructions)"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Usage (read only) */}
          <section className={cardClass}>
            <p className={labelClass}>Pemakaian hari ini</p>
            {usage ? (
              <div className="mt-2 space-y-1 text-sm text-[var(--text-primary)]">
                <p className="text-2xl font-semibold">
                  {usage.used.toLocaleString("id-ID")}
                  <span className="ml-1 text-sm font-normal text-[var(--text-secondary)]">
                    / {formatNumber(usage.maxPerDay)} karakter
                  </span>
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Maks. {formatNumber(usage.maxPerRequest)} karakter per
                  permintaan · hari {usage.day} (WIB)
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[var(--text-secondary)]">—</p>
            )}
          </section>
        </div>

        {/* Upload hosts (app owner) */}
        <section className={`${cardClass} space-y-3`}>
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <Upload className="h-4 w-4" /> Host upload (upload_url)
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Opsional. Tanpa upload_url, audio dikembalikan langsung di
              respons. Dengan upload_url, aitools mem-PUT audio ke presigned URL
              storage milik App ini; aitools tidak menyimpan apa pun. Hanya host
              di daftar ini yang diterima. Alamat privat, nama internal dan host
              milik Bagdja selalu ditolak.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={uploadOn}
              onChange={(e) => setUploadOn(e.target.checked)}
              disabled={!canManage || saving}
              className="h-4 w-4"
            />
            Izinkan upload_url
          </label>

          {uploadOn && (
            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
                Host yang diizinkan
              </label>
              <textarea
                value={hostsText}
                onChange={(e) => setHostsText(e.target.value)}
                disabled={!canManage || saving}
                rows={3}
                placeholder={"*.r2.cloudflarestorage.com\nfiles.contoh.co.id"}
                className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--action-primary)]"
              />
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Satu per baris atau dipisah koma, tanpa https:// dan path.
                *.domain = semua subdomain. Maks. 20 host.
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[var(--text-secondary)]">
              {settings.uploadHosts.updatedAt
                ? `Terakhir diubah ${new Date(settings.uploadHosts.updatedAt).toLocaleString()}`
                : "Belum pernah diatur (upload_url mati)"}
            </p>
            {canManage ? (
              <Button
                onClick={() => void handleSave()}
                disabled={!dirty || saving}
              >
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Menyimpan…" : "Simpan"}
              </Button>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Perlu izin aitools.settings.manage untuk mengubah.
              </p>
            )}
          </div>
        </section>
      </div>
    );
  };

  let ttsContent: React.ReactNode;
  if (loading) {
    ttsContent = (
      <p className="text-sm text-[var(--text-secondary)]">Memuat AI Tools…</p>
    );
  } else if (loadError || !settings) {
    ttsContent = (
      <div className="space-y-3">
        <p className="text-sm text-red-600">
          {loadError ?? "Data tidak tersedia"}
        </p>
        <Button variant="outline" onClick={() => void load()}>
          Coba lagi
        </Button>
      </div>
    );
  } else {
    ttsContent = renderTts(settings);
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--text-primary)]">
          <Wand2 className="h-5 w-5" /> AI Tools
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Kemampuan AI konversi untuk App ini; tiap kemampuan punya pengaturan
          sendiri.
        </p>
      </div>

      <div className="border-b border-[var(--border-default)] overflow-x-auto">
        <nav className="flex gap-6 min-w-max" aria-label="AI Tools App">
          {SUB_TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                tab === key
                  ? "border-[var(--action-primary)] text-[var(--action-primary)]"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {label}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {tab === "tts" ? (
        ttsContent
      ) : tab === "llm" ? (
        <AppLlmSection
          scope={scope}
          canManage={canManage}
          cardClass={cardClass}
          labelClass={labelClass}
        />
      ) : tab === "stt" ? (
        <AppSttSection
          scope={scope}
          canManage={canManage}
          cardClass={cardClass}
          labelClass={labelClass}
        />
      ) : (
        <AppVcCharactersSection
          scope={scope}
          canManage={canManage}
          cardClass={cardClass}
          labelClass={labelClass}
          notify={(type, title, message) =>
            setAlert({ isOpen: true, type, title, message })
          }
        />
      )}

      <AlertModal
        isOpen={alert.isOpen}
        onClose={() => setAlert((current) => ({ ...current, isOpen: false }))}
        type={alert.type}
        title={alert.title}
        message={alert.message}
      />
    </div>
  );
}
