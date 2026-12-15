"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button } from "@/ui/button";

const VERIFY_EXAMPLE = `// Node, library "jose"
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.BAGDJA_CONTEXT_SECRET);
const token = req.headers["x-bagdja-context"];
const { payload } = await jwtVerify(token, secret, {
  algorithms: ["HS256"],
  audience: "<URL server MCP ini>",
});
// payload.external_ref, payload.widget, payload.org, payload.app
// Saring data hanya untuk payload.external_ref. Jangan percaya argumen tool untuk tenant.`;

/**
 * Shows the context secret once (create or rotate), with how the MCP server verifies X-Bagdja-Context (D34).
 */
export default function McpContextSecretModal({
  secret,
  serverUrl,
  onClose,
}: {
  secret: string;
  serverUrl: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
      <div className="flex max-h-full w-full max-w-xl flex-col rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-5 py-3">
          <KeyRound className="h-5 w-5 text-amber-600" />
          <h3 className="text-base font-semibold text-[var(--text-primary)]">Rahasia konteks</h3>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-5 text-sm text-[var(--text-secondary)]">
          <p>
            Simpan sekarang di server MCP Anda. Rahasia ini <strong>tidak bisa ditampilkan lagi</strong>; kalau hilang,
            buat yang baru dengan &quot;Ganti rahasia&quot;.
          </p>
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-hover)] p-2">
            <code className="min-w-0 flex-1 break-all font-mono text-xs text-[var(--text-primary)]">{secret}</code>
            <Button size="sm" variant="outline" onClick={() => void copy()}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p>
            Setiap panggilan tool membawa header <code className="font-mono">X-Bagdja-Context</code>: JWT HS256
            berumur 60 detik dengan klaim <code className="font-mono">org</code>, <code className="font-mono">app</code>,{" "}
            <code className="font-mono">external_ref</code>, <code className="font-mono">widget</code>,{" "}
            <code className="font-mono">channel</code>, dan <code className="font-mono">aud</code> ={" "}
            <span className="break-all font-mono">{serverUrl}</span>. Nilai ini diisi server Bagdja, bukan AI, jadi
            pakai klaim ini (bukan argumen tool) untuk memilih data tenant.
          </p>
          <pre className="overflow-x-auto rounded-lg bg-[var(--bg-hover)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
            {VERIFY_EXAMPLE}
          </pre>
        </div>
        <div className="flex justify-end border-t border-[var(--border-default)] px-5 py-3">
          <Button onClick={onClose}>Sudah saya simpan</Button>
        </div>
      </div>
    </div>
  );
}
