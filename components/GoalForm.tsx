"use client";

import { useState } from "react";
import { TOKENS, type TokenSymbol } from "@/utils/constants";
import { formatAmount, bpsToPercent } from "@/utils/formatting";
import type { TokenData, TxStatus } from "@/hooks/useVault";
import Spinner from "./Spinner";
import TxAlert from "./TxAlert";

interface GoalFormProps {
  usdcData: TokenData;
  eurcData: TokenData;
  txStatus: TxStatus;
  onSetGoal: (tokenAddress: string, amount: string) => Promise<void>;
  onClearTx:  () => void;
}

export default function GoalForm({
  usdcData,
  eurcData,
  txStatus,
  onSetGoal,
  onClearTx,
}: GoalFormProps) {
  const [selectedToken, setSelectedToken] = useState<TokenSymbol>("USDC");
  const [amount, setAmount] = useState("");
  const [validationError, setValidationError] = useState("");

  const token  = TOKENS[selectedToken];
  const data   = selectedToken === "USDC" ? usdcData : eurcData;
  const isBusy = txStatus.state === "pending";
  const hasGoal = parseFloat(data.goal) > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    // Allow "0" to clear the goal
    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed < 0) {
      setValidationError("Enter a valid amount (use 0 to clear the goal).");
      return;
    }

    await onSetGoal(token.address, amount);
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

      {/* ── Current goal ── */}
      {hasGoal ? (
        <div className={`rounded-xl border ${token.borderClass} ${token.bgClass} px-4 py-3 text-sm`}>
          <div className="flex justify-between items-center mb-2">
            <span className="text-slate-400">Current goal</span>
            <span className={`font-semibold ${token.colorClass}`}>
              {formatAmount(data.goal)} {selectedToken}
            </span>
          </div>
          <div className="flex justify-between text-xs text-slate-500 mb-1.5">
            <span>{formatAmount(data.vaultBalance)} saved</span>
            <span>{bpsToPercent(data.progressBps)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-700/60">
            <div
              className={`h-full rounded-full transition-all duration-500 ${token.progressClass}`}
              style={{ width: `${Math.min(data.progressBps / 100, 100)}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 italic">No goal set for {selectedToken} yet.</p>
      )}

      {/* ── Input ── */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block">
          <span className="text-xs text-slate-500 mb-1.5 block">New goal amount (0 to clear)</span>
          <input
            type="number"
            step="any"
            min="0"
            placeholder="e.g. 1000"
            value={amount}
            onChange={(e) => { setAmount(e.target.value); setValidationError(""); }}
            disabled={isBusy}
            className="w-full rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 text-slate-100 placeholder-slate-600 text-sm focus:border-emerald-500/60 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 disabled:opacity-50 transition"
          />
        </label>

        {validationError && (
          <p className="text-xs text-red-400">{validationError}</p>
        )}

        <TxAlert status={txStatus} onDismiss={onClearTx} />

        <button
          type="submit"
          disabled={isBusy || !amount}
          className={`w-full rounded-xl py-3 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed ${token.progressClass} hover:opacity-90`}
        >
          {isBusy ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner size="sm" /> Updating goal…
            </span>
          ) : (
            `Set ${selectedToken} Goal`
          )}
        </button>
      </form>
    </div>
  );
}
