"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, Cable, FileText, MessageCircle, MessageSquare, Plug } from "lucide-react";
import AlertModal, { type AlertType } from "@/components/AlertModal";
import type { AppScope } from "@/lib/console-user-api";
import {
  getFolderTree,
  getKnowledgeUsage,
  type KnowledgeFolderNode,
  type KnowledgeUsage,
} from "@/lib/knowledge-console-api";
import { useOrganizationPermissions } from "@/lib/use-organization-permissions";
import ApiIntegrationsPanel from "./ApiIntegrationsPanel";
import McpConnectionsPanel from "./McpConnectionsPanel";
import DailyUsageChart from "./DailyUsageChart";
import DocumentsPanel from "./DocumentsPanel";
import PlaygroundPanel from "./PlaygroundPanel";
import WidgetsPanel from "./WidgetsPanel";

type SubTab = "documents" | "playground" | "widgets" | "api" | "mcp" | "usage";

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error)
    return String((error as { message: unknown }).message);
  return "Terjadi kesalahan";
}

function formatBytes(bytes: number): string {
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

/**
 * Applications › Owned › [App] › Knowledge (plan/knowledge-service/overview.md §10): the app's own documents, a
 * playground to try questions, chat widgets for the app's websites, and usage against the plan limits.
 */
export default function KnowledgeTab({
  orgId,
  appId,
}: {
  orgId: string;
  appId: string;
}) {
  const scope: AppScope = useMemo(() => ({ orgId, appId }), [orgId, appId]);
  const { hasOrgPermission } = useOrganizationPermissions();
  const canManage = hasOrgPermission(orgId, "knowledge.documents.manage");
  const canViewUsage = hasOrgPermission(orgId, "knowledge.usage.view");
  const canManageWidgets = hasOrgPermission(orgId, "knowledge.widgets.manage");
  // Integrasi API (Fase 6.A): its own tab, like every later integration type (D29).
  const canViewApi = hasOrgPermission(orgId, "knowledge.api.view");
  const canManageApi = hasOrgPermission(orgId, "knowledge.api.manage");
  // Koneksi MCP (Fase 6.B): its own tab too.
  const canViewMcp = hasOrgPermission(orgId, "knowledge.mcp.view");
  const canManageMcp = hasOrgPermission(orgId, "knowledge.mcp.manage");

  const [subTab, setSubTab] = useState<SubTab>("documents");
  const [folders, setFolders] = useState<KnowledgeFolderNode[]>([]);
  const [usage, setUsage] = useState<KnowledgeUsage | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [alert, setAlert] = useState<{
    isOpen: boolean;
    type: AlertType;
    title: string;
    message: string;
  }>({
    isOpen: false,
    type: "info",
    title: "",
    message: "",
  });

  const loadFolders = useCallback(async () => {
    try {
      setFolders(await getFolderTree(scope));
      setLoadError(null);
    } catch (error) {
      setLoadError(errorText(error));
    }
  }, [scope]);

  const loadUsage = useCallback(() => {
    getKnowledgeUsage(scope)
      .then(setUsage)
      .catch(() => setUsage(null));
  }, [scope]);

  useEffect(() => {
    let cancelled = false;
    getFolderTree(scope)
      .then((items) => {
        if (cancelled) return;
        setFolders(items);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(errorText(error));
      });
    getKnowledgeUsage(scope)
      .then((value) => {
        if (!cancelled) setUsage(value);
      })
      .catch(() => {
        if (!cancelled) setUsage(null);
      });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const onError = useCallback(
    (title: string, message: string) =>
      setAlert({ isOpen: true, type: "error", title, message }),
    [],
  );
  const onInfo = useCallback(
    (title: string, message: string) =>
      setAlert({ isOpen: true, type: "info", title, message }),
    [],
  );

  const tabs: Array<{
    id: SubTab;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }> = [
    {
      id: "documents",
      label: "Dokumen",
      icon: <FileText className="h-4 w-4" />,
      visible: true,
    },
    {
      id: "playground",
      label: "Playground",
      icon: <MessageSquare className="h-4 w-4" />,
      visible: true,
    },
    {
      id: "widgets",
      label: "Widget",
      icon: <MessageCircle className="h-4 w-4" />,
      visible: canManageWidgets,
    },
    {
      id: "api",
      label: "Integrasi API",
      icon: <Plug className="h-4 w-4" />,
      visible: canViewApi || canManageApi,
    },
    {
      id: "mcp",
      label: "Koneksi MCP",
      icon: <Cable className="h-4 w-4" />,
      visible: canViewMcp || canManageMcp,
    },
    {
      id: "usage",
      label: "Pemakaian",
      icon: <BarChart3 className="h-4 w-4" />,
      visible: canViewUsage,
    },
  ];

  return (
    <div className="flex h-full flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {tabs
          .filter((tab) => tab.visible)
          .map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                subTab === tab.id
                  ? "bg-[var(--action-primary)]/10 text-[var(--action-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        {usage && (
          <span className="ml-auto text-xs text-[var(--text-secondary)]">
            {usage.documentCount}/{usage.limits.maxDocuments} dokumen ·{" "}
            {formatBytes(usage.storageBytes)}
          </span>
        )}
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-600">
          Knowledge tidak bisa dimuat: {loadError}
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          {subTab === "documents" && (
            <DocumentsPanel
              scope={scope}
              folders={folders}
              usage={usage}
              canManage={canManage}
              onFoldersChanged={loadFolders}
              onUsageChanged={loadUsage}
              onError={onError}
              onInfo={onInfo}
            />
          )}
          {subTab === "playground" && (
            <PlaygroundPanel
              scope={scope}
              folders={folders}
              canUseApi={canViewApi || canManageApi}
              canUseMcp={canViewMcp || canManageMcp}
            />
          )}
          {subTab === "widgets" && (
            <WidgetsPanel
              scope={scope}
              folders={folders}
              canManage={canManageWidgets}
              canUseApi={canViewApi || canManageApi}
              canUseMcp={canViewMcp || canManageMcp}
              onError={onError}
              onInfo={onInfo}
            />
          )}
          {subTab === "api" && (
            <ApiIntegrationsPanel
              scope={scope}
              canManage={canManageApi}
              onError={onError}
              onInfo={onInfo}
            />
          )}
          {subTab === "mcp" && (
            <McpConnectionsPanel
              scope={scope}
              canManage={canManageMcp}
              onError={onError}
              onInfo={onInfo}
            />
          )}
          {subTab === "usage" && (
            <div className="space-y-4">
              <UsageCards usage={usage} />
              <DailyUsageChart scope={scope} />
            </div>
          )}
        </div>
      )}

      <AlertModal
        isOpen={alert.isOpen}
        onClose={() => setAlert((prev) => ({ ...prev, isOpen: false }))}
        type={alert.type}
        title={alert.title}
        message={alert.message}
      />
    </div>
  );
}

function UsageCards({ usage }: { usage: KnowledgeUsage | null }) {
  if (!usage)
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        Data pemakaian belum tersedia.
      </p>
    );
  const cards = [
    {
      label: "Dokumen",
      value: usage.documentCount,
      max: usage.limits.maxDocuments,
      text: `${usage.documentCount} / ${usage.limits.maxDocuments}`,
    },
    {
      label: "Penyimpanan",
      value: usage.storageBytes,
      max: usage.limits.maxStorageBytes,
      text: `${formatBytes(usage.storageBytes)} / ${formatBytes(usage.limits.maxStorageBytes)}`,
    },
    {
      label: "Pertanyaan hari ini",
      value: usage.asksToday,
      max: usage.limits.maxAsksPerDay,
      text: `${usage.asksToday} / ${usage.limits.maxAsksPerDay}`,
    },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((card) => {
          const percent =
            card.max > 0
              ? Math.min(100, Math.round((card.value / card.max) * 100))
              : 0;
          return (
            <div
              key={card.label}
              className="rounded-lg border border-[var(--border-default)] p-4"
            >
              <p className="text-xs text-[var(--text-secondary)]">
                {card.label}
              </p>
              <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {card.text}
              </p>
              <div className="mt-3 h-1.5 rounded-full bg-[var(--bg-hover)]">
                <div
                  className={`h-1.5 rounded-full ${percent >= 90 ? "bg-red-500" : "bg-[var(--action-primary)]"}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Paket: {usage.limits.tier}. Batas upload langsung{" "}
        {formatBytes(usage.limits.maxUploadBytes)}, upload besar hingga{" "}
        {formatBytes(usage.limits.maxDirectUploadBytes)}.
      </p>
    </div>
  );
}
