"use client";

import Spinner from "./Spinner";
import { truncateAddress } from "@/utils/formatting";
import type { WalletState } from "@/hooks/useWallet";

type Props = Pick<
  WalletState,
  "address" | "isConnected" | "isCorrectNetwork" | "isConnecting" | "connect" | "disconnect" | "switchNetwork"
>;

export default function WalletButton({
  address,
  isConnected,
  isCorrectNetwork,
  isConnecting,
  connect,
  disconnect,
  switchNetwork,
}: Props) {
  // ─── Not connected ──────────────────────────────────────────────────────────
  if (!isConnected) {
    return (
      <button
        suppressHydrationWarning
        onClick={connect}
        disabled={isConnecting}
        className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isConnecting ? (
          <>
            <Spinner size="sm" />
            Connecting…
          </>
        ) : (
          <>
            <span className="text-base">⬡</span>
            Connect Wallet
          </>
        )}
      </button>
    );
  }

  // ─── Wrong network ──────────────────────────────────────────────────────────
  if (!isCorrectNetwork) {
    return (
      <button
        suppressHydrationWarning
        onClick={switchNetwork}
        className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-400 transition hover:bg-amber-500/20"
      >
        <span className="text-base">⚠</span>
        Switch to Arc Testnet
      </button>
    );
  }

  // ─── Connected + correct network ────────────────────────────────────────────
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm">
        <span className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_6px_#4ade80]" />
        <span className="font-mono text-slate-300">{truncateAddress(address!)}</span>
      </div>
      <button
        suppressHydrationWarning
        onClick={disconnect}
        className="rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
      >
        Disconnect
      </button>
    </div>
  );
}
