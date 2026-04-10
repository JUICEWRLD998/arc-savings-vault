"use client";

import { ARC_TESTNET } from "@/utils/constants";
import type { TxStatus } from "@/hooks/useVault";
import Spinner from "./Spinner";

interface TxAlertProps {
  status: TxStatus;
  onDismiss: () => void;
}

export default function TxAlert({ status, onDismiss }: TxAlertProps) {
  if (status.state === "idle") return null;

  // ─── Loading states ────────────────────────────────────────────────────────
  if (status.state === "approving" || status.state === "pending") {
    const label =
      status.state === "approving"
        ? "Step 1/2 — Approving token spend…"
        : "Step 2/2 — Confirming transaction…";

    return (
      <div className="flex items-center gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-300">
        <Spinner size="sm" />
        <span>{label}</span>
        {status.hash && (
          <a
            href={`${ARC_TESTNET.explorerUrl}/tx/${status.hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto underline opacity-70 hover:opacity-100 shrink-0"
          >
            View tx ↗
          </a>
        )}
      </div>
    );
  }

  // ─── Success ──────────────────────────────────────────────────────────────
  if (status.state === "success") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-400">
        <span className="mt-0.5 shrink-0 text-base">✓</span>
        <div className="flex-1">
          <p className="font-medium">{status.message ?? "Transaction confirmed!"}</p>
          {status.hash && (
            <a
              href={`${ARC_TESTNET.explorerUrl}/tx/${status.hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline opacity-70 hover:opacity-100"
            >
              View on Explorer ↗
            </a>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="ml-auto shrink-0 text-green-400/50 hover:text-green-400 transition-colors"
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    );
  }

  // ─── Error ────────────────────────────────────────────────────────────────
  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
      <span className="mt-0.5 shrink-0 text-base">✕</span>
      <p className="flex-1">{status.message ?? "Transaction failed."}</p>
      <button
        onClick={onDismiss}
        className="ml-auto shrink-0 text-red-400/50 hover:text-red-400 transition-colors"
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  );
}
