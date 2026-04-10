import { formatAmount, bpsToPercent } from "@/utils/formatting";
import { TOKENS, type TokenSymbol } from "@/utils/constants";
import type { TokenData } from "@/hooks/useVault";

interface BalanceCardProps {
  symbol: TokenSymbol;
  data: TokenData;
}

export default function BalanceCard({ symbol, data }: BalanceCardProps) {
  const token   = TOKENS[symbol];
  const hasGoal = parseFloat(data.goal) > 0;
  const pct     = Math.min(data.progressBps / 100, 100);
  const goalMet = data.progressBps >= 10_000;

  return (
    <div className={`relative rounded-2xl border ${token.borderClass} bg-slate-900/70 overflow-hidden`}>
      {/* Subtle top-edge glow */}
      <div className={`absolute inset-x-0 top-0 h-px ${token.progressClass} opacity-60`} />

      <div className="p-5 flex flex-col gap-4">
        {/* ── Header ── */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${token.bgClass} border ${token.borderClass}`}>
              <span className={`text-xs font-black ${token.colorClass}`}>{symbol.slice(0, 1)}</span>
            </div>
            <div>
              <p className={`text-sm font-bold ${token.colorClass}`}>{symbol}</p>
              <p className="text-[10px] text-slate-500">{token.name}</p>
            </div>
          </div>
          {hasGoal && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
              goalMet
                ? "border-green-500/30 bg-green-500/10 text-green-400"
                : "border-slate-700 bg-slate-800/60 text-slate-400"
            }`}>
              {goalMet ? "🎉 Reached" : `${bpsToPercent(data.progressBps)}`}
            </span>
          )}
        </div>

        {/* ── Hero stat: vault balance ── */}
        <div>
          <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-1 font-medium">In Vault</p>
          <p className="text-2xl font-bold tabular-nums text-slate-100">
            {formatAmount(data.vaultBalance)}
            <span className={`ml-1.5 text-sm font-semibold ${token.colorClass}`}>{symbol}</span>
          </p>
        </div>

        {/* ── Wallet balance (secondary) ── */}
        <div className="flex items-center justify-between rounded-xl bg-slate-800/40 border border-white/5 px-3 py-2.5">
          <p className="text-xs text-slate-500">Wallet balance</p>
          <p className="text-xs font-semibold tabular-nums text-slate-300">
            {formatAmount(data.walletBalance)}{" "}
            <span className={`${token.colorClass}`}>{symbol}</span>
          </p>
        </div>

        {/* ── Goal progress ── */}
        {hasGoal ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500">Goal: {formatAmount(data.goal)} {symbol}</span>
              <span className={`font-semibold ${goalMet ? "text-green-400" : "text-slate-400"}`}>
                {bpsToPercent(data.progressBps)}
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-700 ${token.progressClass}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-slate-700 italic">
            No goal set — set one in the Goal tab
          </p>
        )}
      </div>
    </div>
  );
}
