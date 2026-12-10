"use client";

import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const KEY_PATTERN = /^wk_[A-Za-z0-9_-]{32}$/;

function Preview() {
  const params = useSearchParams();
  const key = params.get("key") ?? "";
  const base = process.env.NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL?.trim().replace(/\/+$/, "");

  if (!KEY_PATTERN.test(key) || !base) {
    return (
      <p className="p-6 text-sm text-[var(--text-secondary)]">
        {base ? "Key widget tidak valid." : "NEXT_PUBLIC_KNOWLEDGE_SERVICE_URL belum diisi."}
      </p>
    );
  }

  return (
    <>
      <div className="p-6 text-sm text-[var(--text-secondary)]">
        <p className="font-medium text-[var(--text-primary)]">Halaman contoh</p>
        <p>Widget tampil seperti di website pengunjung.</p>
      </div>
      <Script src={`${base}/widget.js`} data-key={key} data-open="true" strategy="afterInteractive" />
    </>
  );
}

export default function WidgetPreview() {
  return (
    <main className="min-h-screen bg-[var(--bg-main,transparent)]">
      <Suspense fallback={null}>
        <Preview />
      </Suspense>
    </main>
  );
}
