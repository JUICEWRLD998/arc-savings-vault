"use client";

import { useState } from "react";
import { TOKENS, type TokenSymbol } from "@/utils/constants";
import { formatAmount } from "@/utils/formatting";
import type { TokenData, TxStatus } from "@/hooks/useVault";
import Spinner from "./Spinner";
import TxAlert from "./TxAlert";

interface DepositFormProps {
  usdcData: TokenData;
  eurcData: TokenData;
  txStatus: TxStatus;
  onDeposit: (tokenAddress: string, amount: string) => Promise<void>;
  onClearTx: () => void;
}

export default function DepositForm({
  usdcData,
  eurcData,
  txStatus,
  onDeposit,
  onClearTx,
}: DepositFormProps) {
  const [selectedToken, setSelectedToken] = useState<TokenSymbol>("USDC");
  const [amount, setAmount] = useState("");
  const [validationError, setValidationError] = useState("");

  const token   = TOKENS[selectedToken];
  const data    = selectedToken === "USDC" ? usdcData : eurcData;
  const isBusy  = txStatus.state === "approving" || txStatus.state === "pending";

  const handleMax = () => {
    setAmount(parseFloat(data.walletBalance).toFixed(6));
    setValidationError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed <= 0) {
      setValidationError("Enter a valid amount greater than zero.");
      return;
    }
    if (parsed > parseFloat(data.walletBalance)) {
      setValidationError("Amount exceeds your wallet balance.");
      return;
    }

    await onDeposit(token.address, amount);
    if (txStatus.state !== "error") setAmount("");
  };

  return (
    <div className="space-y-4">
      {/* ── Token selector ── */}
      <div className="flex gap-2">
        {(["USDC", "EURC"] as TokenSymbol[]).map((sym) => {
          const t = TOKENS[sym];
          const active = sym === selectedToken;
          return (
            <button
              key={sym}
              type="button"
              onClick={() => { setSelectedToken(sym); setAmount(""); setValidationError(""); onClearTx(); }}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                active
                  ? `${t.borderClass} ${t.bgClass} ${t.colorClass}`
                  : "border-slate-700 bg-slate-800/40 text-slate-400 hover:border-slate-600 hover:text-slate-200"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${t.dotClass}`} />
              {sym}
            </button>
          );
        })}
      </div>

      {/* ── Balance hint ── */}
      <p className="text-xs text-slate-500">
        Available:{" "}
        <span className={`font-semibold ${token.colorClass}`}>
          {formatAmount(data.walletBalance)} {selectedToken}
        </span>
      </p>

      {/* ── Amount input ── */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <input
            type="number"
            step="any"
            min="0"
            placeholder="0.00"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setValidationError(""); }}
            disabled={isBusy}
            className="w-full rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 pr-20 text-slate-100 placeholder-slate-600 text-sm focus:border-emerald-500/60 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 disabled:opacity-50 transition"
          />
          <button
            type="button"
            onClick={handleMax}
            disabled={isBusy}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg bg-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-600 transition disabled:opacity-50"
          >
            MAX
          </button>
        </div>

        {validationError && (
          <p className="text-xs text-red-400">{validationError}</p>
        )}

        {/* ── Tx Alert ── */}
        <TxAlert status={txStatus} onDismiss={onClearTx} />

        {/* ── Submit button ── */}
        <button
          type="submit"
          disabled={isBusy || !amount}
          className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {txStatus.state === "approving" ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner size="sm" /> Approving spend…
            </span>
          ) : txStatus.state === "pending" ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner size="sm" /> Depositing…
            </span>
          ) : (
            `Approve & Deposit ${selectedToken}`
          )}
        </button>

        <p className="text-xs text-slate-600 text-center">
          Two MetaMask prompts may appear — one to approve, one to deposit.
        </p>
      </form>
    </div>
  );
}
