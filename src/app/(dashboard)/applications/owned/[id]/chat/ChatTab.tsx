"use client";

import { useMemo } from "react";
import type { AppScope } from "@/lib/console-user-api";
import { useOrganizationPermissions } from "@/lib/use-organization-permissions";
import ChatWidgetsPanel from "./ChatWidgetsPanel";

export default function ChatTab({
  orgId,
  appId,
}: {
  orgId: string;
  appId: string;
}) {
  const scope: AppScope = useMemo(() => ({ orgId, appId }), [orgId, appId]);
  const { hasOrgPermission } = useOrganizationPermissions();
  const canManage = hasOrgPermission(orgId, "chat.admin.widget.manage");

  return (
    <div className="h-full p-4 sm:p-6">
      <ChatWidgetsPanel scope={scope} canManage={canManage} />
    </div>
  );
}
