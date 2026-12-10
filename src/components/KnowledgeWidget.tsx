"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const KEY = process.env.NEXT_PUBLIC_KNOWLEDGE_WIDGET_KEY?.trim();
const BASE = process.env.NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL?.trim().replace(/\/+$/, "");

/**
 * Dogfooding: the console's own help widget (knowledge-service Fase 2), shown before and after login.
 * Renders nothing without NEXT_PUBLIC_KNOWLEDGE_WIDGET_KEY. Hidden on /widget-preview, which loads the widget
 * being edited instead (widget.js runs once per page).
 */
export default function KnowledgeWidget() {
  const pathname = usePathname();
  if (!KEY || !BASE || pathname?.startsWith("/widget-preview")) return null;
  return (
    <Script
      id="bagdja-knowledge-widget"
      src={`${BASE}/widget.js`}
      data-key={KEY}
      strategy="lazyOnload"
    />
  );
}
