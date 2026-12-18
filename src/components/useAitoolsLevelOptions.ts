"use client";

import { useEffect, useState } from "react";
import type { FancySelectOption } from "@/ui/fancy-select";
import { getAllOrganizations, getAppsByOrgSlug } from "@/lib/api";

export const DEFAULT_LEVEL_OPTION: FancySelectOption = {
  value: "default",
  label: "Default",
  description:
    "Berlaku untuk semua organisasi / App kecuali ada baris yang lebih spesifik",
};

/** Pilihan organisasi dan App untuk level baris aitools (Default / org / App); hanya dimuat saat menambah. */
export function useAitoolsLevelOptions(
  isOpen: boolean,
  isEdit: boolean,
  orgId: string,
) {
  // Loading flags are derived from what has arrived, so the effects only set state from their callbacks.
  const [orgs, setOrgs] = useState<FancySelectOption[] | null>(null);
  const [apps, setApps] = useState<{
    orgId: string;
    options: FancySelectOption[];
  } | null>(null);

  useEffect(() => {
    if (!isOpen || isEdit) return;
    let cancelled = false;
    getAllOrganizations()
      .then((list) => {
        if (!cancelled) {
          setOrgs([
            DEFAULT_LEVEL_OPTION,
            ...list.map((o) => ({
              value: o.orgId,
              label: o.name,
              description: o.orgId,
            })),
          ]);
        }
      })
      .catch(() => !cancelled && setOrgs([DEFAULT_LEVEL_OPTION]));
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit]);

  useEffect(() => {
    if (!isOpen || isEdit || orgId === "default") return;
    let cancelled = false;
    getAppsByOrgSlug(orgId)
      .then((list) => {
        if (!cancelled) {
          setApps({
            orgId,
            options: [
              {
                ...DEFAULT_LEVEL_OPTION,
                description: "Semua App di organisasi ini",
              },
              ...list.map((a) => ({
                value: a.appId,
                label: a.appName,
                description: a.appId,
              })),
            ],
          });
        }
      })
      .catch(
        () => !cancelled && setApps({ orgId, options: [DEFAULT_LEVEL_OPTION] }),
      );
    return () => {
      cancelled = true;
    };
  }, [isOpen, isEdit, orgId]);

  const active = isOpen && !isEdit;
  const appsReady = orgId === "default" || apps?.orgId === orgId;
  return {
    orgOptions: orgs ?? [DEFAULT_LEVEL_OPTION],
    appOptions:
      orgId !== "default" && apps?.orgId === orgId
        ? apps.options
        : [DEFAULT_LEVEL_OPTION],
    orgsLoading: active && orgs === null,
    appsLoading: active && !appsReady,
  };
}
