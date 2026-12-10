"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/ui/button";
import { FancySelect, type FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";
import {
  getEffectiveLlmConfiguration,
  type EffectiveLlmConfiguration,
  type EffectiveSource,
} from "@/lib/llm-configurations-api";

const SCOPE_LABEL: Record<EffectiveSource["scope"], string> = {
  default: "Default",
  org: "Organisasi",
  app: "App",
};

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

/** "Which model does this app actually use, and from which level?" */
export default function EffectiveLlmConfigPanel() {
  const [orgId, setOrgId] = useState("");
  const [appId, setAppId] = useState("");
  const [orgOptions, setOrgOptions] = useState<FancySelectOption[]>([]);
  const [appOptions, setAppOptions] = useState<FancySelectOption[]>([]);
  const [result, setResult] = useState<EffectiveLlmConfiguration | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const check = async () => {
    if (!orgId || !appId) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await getEffectiveLlmConfiguration(orgId, appId));
    } catch (e) {
      setError(errorText(e));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const sections = result
    ? ([
        ["Chat", result.chat, result.chat ? result.chat.provider : ""],
        [
          "Embedding",
          result.embed,
          result.embed
            ? `${result.embed.provider} · ${result.embed.dimensions}d${result.embed.truncate ? " (potong)" : ""}`
            : "",
        ],
      ] as const)
    : [];

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <h2 className="text-base font-semibold text-[var(--text-primary)]">
        Konfigurasi efektif
      </h2>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Pilih organisasi dan App untuk melihat model yang benar-benar dipakai
        dan asal levelnya.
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
          {sections.map(([title, section, extra]) => (
            <div
              key={title}
              className="rounded-lg border border-[var(--border-default)] p-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                {title}
              </p>
              {section ? (
                <>
                  <p className="mt-1 font-mono text-sm text-[var(--text-primary)] break-all">
                    {section.model}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {extra}
                  </p>
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    Dari level{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {SCOPE_LABEL[section.scope]}
                    </span>{" "}
                    <span className="font-mono">
                      ({section.sourceOrgId} / {section.sourceAppId})
                    </span>
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-red-600">
                  Belum dikonfigurasi di level mana pun
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
