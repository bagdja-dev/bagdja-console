"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Star } from "lucide-react";
import { Button } from "@/ui/button";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";
import {
  CAPABILITY_INFO,
  getEffectiveAitoolsConfiguration,
  type AitoolsCapability,
  type CredentialScope,
  type EffectiveAitoolsConfiguration,
  type EffectiveLimit,
} from "@/lib/aitools-configurations-api";

const SCOPE_LABEL: Record<CredentialScope, string> = {
  default: "Default",
  org: "Organisasi",
  app: "App",
};

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function LimitText({ limit, unit }: { limit: EffectiveLimit; unit: string }) {
  if (limit.value === null)
    return <span className="text-[var(--text-secondary)]">tanpa batas</span>;
  return (
    <span>
      {limit.value.toLocaleString("id-ID")} {unit}{" "}
      {limit.scope && (
        <span className="text-[var(--text-secondary)]">
          (dari {SCOPE_LABEL[limit.scope]})
        </span>
      )}
    </span>
  );
}

/** "Which models (with whose key) and limits does this app actually get, and from which level?" */
export default function EffectiveAitoolsConfigPanel({
  capability,
  refreshTrigger = 0,
}: {
  capability: AitoolsCapability;
  /** Bumped by the page after a save: the shown result is fetched again. */
  refreshTrigger?: number;
}) {
  const [orgId, setOrgId] = useState("");
  const [appId, setAppId] = useState("");
  const [orgOptions, setOrgOptions] = useState<FancySelectOption[]>([]);
  const [appOptions, setAppOptions] = useState<FancySelectOption[]>([]);
  const [result, setResult] = useState<EffectiveAitoolsConfiguration | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unit = CAPABILITY_INFO[capability].unit;

  useEffect(() => {
    let cancelled = false;
    getAllOrganizations()
      .then((orgs) => {
        if (!cancelled)
          setOrgOptions(
            orgs.map((o) => ({
              value: o.orgId,
              label: o.name,
              description: o.orgId,
            })),
          );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    getAppsByOrgSlug(orgId)
      .then((apps) => {
        if (!cancelled)
          setAppOptions(
            apps.map((a) => ({
              value: a.appId,
              label: a.appName,
              description: a.appId,
            })),
          );
      })
      .catch(() => {
        if (!cancelled) setAppOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  const check = useCallback(async () => {
    if (!orgId || !appId) return;
    setBusy(true);
    setError(null);
    try {
      setResult(
        await getEffectiveAitoolsConfiguration(orgId, appId, capability),
      );
    } catch (e) {
      setError(errorText(e));
      setResult(null);
    } finally {
      setBusy(false);
    }
  }, [orgId, appId, capability]);

  // Re-check after a save when a result is on screen.
  const shown = Boolean(result);
  useEffect(() => {
    if (refreshTrigger > 0 && shown) void check();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on a new save
  }, [refreshTrigger]);

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">
        Konfigurasi efektif
      </h2>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Pilih organisasi dan App untuk melihat model (dan API key siapa), model
        default, serta batas yang benar-benar dipakai, beserta asal levelnya.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <FancySelect
          label="Organisasi"
          value={orgId}
          onChange={(value) => {
            setOrgId(value);
            setAppId("");
            setAppOptions([]);
            setResult(null);
          }}
          options={orgOptions}
          searchable
          placeholder="Pilih organisasi"
        />
        <FancySelect
          label="App"
          value={appId}
          onChange={setAppId}
          options={appOptions}
          searchable
          disabled={!orgId}
          placeholder="Pilih App"
        />
        <Button
          type="button"
          onClick={() => void check()}
          disabled={!orgId || !appId || busy}
          className="flex items-center justify-center gap-2"
        >
          <Search className="h-4 w-4" />
          {busy ? "Memeriksa…" : "Periksa"}
        </Button>
      </div>
      {error && (
        <p className="mt-3 text-sm text-red-600 break-words">{error}</p>
      )}
      {result && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-default)] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Model ({result.models.length})
            </p>
            {result.models.length === 0 ? (
              <p className="mt-1 text-sm text-red-600">
                Tidak ada model di level mana pun: App akan menerima 503
              </p>
            ) : (
              <ul className="mt-1 space-y-2">
                {result.models.map((model) => (
                  <li key={model.modelId} className="text-xs">
                    <span className="flex items-center gap-1 font-mono text-sm text-[var(--text-primary)] break-all">
                      {model.isEffectiveDefault && (
                        <Star
                          className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500"
                          aria-label="Model default"
                        />
                      )}
                      {model.modelId}
                    </span>
                    <span className="text-[var(--text-secondary)] break-all">
                      {SCOPE_LABEL[model.scope]} ({model.orgId} / {model.appId})
                      {model.provider === "onnx"
                        ? " · engine internal"
                        : model.apiKeySet
                          ? ` · key …${model.apiKeyLast4 ?? "••••"}`
                          : " · tanpa key"}
                      {model.capability === "vc"
                        ? ` · ${model.options.targets?.length ?? 0} karakter suara`
                        : model.capability === "stt"
                          ? ""
                          : model.capability === "llm"
                            ? ` · JSON ${model.options.jsonMode ?? "json_schema"}`
                            : ` · suara ${model.options.defaultVoice ?? "bawaan"}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              {result.defaultModel ? (
                <>
                  Default:{" "}
                  <span className="font-mono text-[var(--text-primary)]">
                    {result.defaultModel.modelId}
                  </span>{" "}
                  (dari {SCOPE_LABEL[result.defaultModel.scope]})
                </>
              ) : (
                <span className="text-amber-600">
                  Tidak ada model default: permintaan wajib menyebut model
                </span>
              )}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-default)] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Batas &amp; upload
            </p>
            <p className="mt-1 text-sm text-[var(--text-primary)]">
              Per permintaan:{" "}
              <LimitText limit={result.maxUnitsPerRequest} unit={unit} />
            </p>
            <p className="mt-1 text-sm text-[var(--text-primary)]">
              Per hari: <LimitText limit={result.maxUnitsPerDay} unit={unit} />
            </p>
            <p className="mt-1 text-sm text-[var(--text-primary)]">
              Upload (diatur pemilik App):{" "}
              {result.uploadHosts.length === 0 ? (
                <span className="text-[var(--text-secondary)]">mati</span>
              ) : (
                <span className="font-mono text-xs">
                  {result.uploadHosts.join(", ")}
                </span>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
