"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@/hooks/useWallet";
import { useVault }  from "@/hooks/useVault";
import WalletButton  from "@/components/WalletButton";
import BalanceCard   from "@/components/BalanceCard";
import DepositForm   from "@/components/DepositForm";
import WithdrawForm  from "@/components/WithdrawForm";
import GoalForm      from "@/components/GoalForm";
import { ARC_TESTNET, VAULT_ADDRESS } from "@/utils/constants";
import type { WalletState } from "@/hooks/useWallet";
import type { VaultHookReturn } from "@/hooks/useVault";
import { formatAmount } from "@/utils/formatting";

type Tab = "deposit" | "withdraw" | "goal";
type Theme = "dark" | "light";

const THEME_STORAGE_KEY = "arc_vault_theme";

export default function Home() {
  const wallet = useWallet();
  const vault  = useVault(wallet.address, wallet.signer, wallet.provider);
  const [activeTab, setActiveTab] = useState<Tab>("goal");
  const [theme, setTheme] = useState<Theme>("dark");
  // ── Hydration guard: render nothing wallet-related until client mounts ──────
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
    const initialTheme: Theme =
      stored === "light" || stored === "dark" ? stored : (prefersLight ? "light" : "dark");

    setTheme(initialTheme);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950">

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/30">
              A
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-100 text-sm tracking-tight">Arc Savings Vault</span>
              <span className="hidden sm:inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-400 uppercase">
                Testnet
              </span>
            </div>
          </div>

          {/* Right: network badge + wallet */}
          <div className="flex items-center gap-3">
            {mounted ? (
              <button
                suppressHydrationWarning
                onClick={toggleTheme}
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-400"
              >
                <span>{theme === "dark" ? "☀" : "☾"}</span>
                <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
              </button>
            ) : (
              <div className="h-9 w-20 rounded-xl bg-slate-800 animate-pulse" />
            )}
            {mounted && wallet.isConnected && wallet.isCorrectNetwork && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1 text-xs font-medium text-green-400">
                <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                Arc Testnet
              </div>
            )}
            {mounted ? (
              <WalletButton
                address={wallet.address}
                isConnected={wallet.isConnected}
                isCorrectNetwork={wallet.isCorrectNetwork}
                isConnecting={wallet.isConnecting}
                connect={wallet.connect}
                disconnect={wallet.disconnect}
                switchNetwork={wallet.switchNetwork}
              />
            ) : (
              <div className="h-9 w-36 rounded-xl bg-slate-800 animate-pulse" />
            )}
          </div>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────────────────────── */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-10">

        {/* Wallet error banner */}
        {mounted && wallet.error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            <span>⚠</span>
            {wallet.error}
          </div>
        )}

        {/* ── pre-mount skeleton ── */}
        {!mounted && <PageSkeleton />}

        {/* ── State: Not connected ── */}
        {mounted && !wallet.isConnected && (
          <HeroSection onConnect={wallet.connect} isConnecting={wallet.isConnecting} />
        )}

        {/* ── State: Wrong network ── */}
        {mounted && wallet.isConnected && !wallet.isCorrectNetwork && (
          <WrongNetworkSection onSwitch={wallet.switchNetwork} />
        )}

        {/* ── State: Vault not deployed ── */}
        {mounted && wallet.isConnected && wallet.isCorrectNetwork && !VAULT_ADDRESS && (
          <NotDeployedSection />
        )}

        {/* ── State: Dashboard ── */}
        {mounted && wallet.isConnected && wallet.isCorrectNetwork && !!VAULT_ADDRESS && (
          <Dashboard wallet={wallet} vault={vault} activeTab={activeTab} setActiveTab={setActiveTab} />
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 py-6 mt-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span className="text-xs text-slate-600">© 2026 Arc Savings Vault · Built on Arc Network</span>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <a href={ARC_TESTNET.explorerUrl} target="_blank" rel="noopener noreferrer"
              className="hover:text-slate-400 transition-colors">Explorer ↗</a>
            <a href={ARC_TESTNET.faucetUrl} target="_blank" rel="noopener noreferrer"
              className="hover:text-slate-400 transition-colors">Faucet ↗</a>
            <a href="https://docs.arc.network" target="_blank" rel="noopener noreferrer"
              className="hover:text-slate-400 transition-colors">Docs ↗</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ── Pre-mount skeleton ────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center py-32 gap-4 animate-pulse">
      <div className="h-12 w-12 rounded-2xl bg-slate-800" />
      <div className="h-5 w-52 rounded-lg bg-slate-800" />
      <div className="h-4 w-72 rounded-lg bg-slate-800/60" />
      <div className="h-10 w-44 rounded-xl bg-slate-800/60 mt-4" />
    </div>
  );
}

// ── Hero: not connected ────────────────────────────────────────────────────────

function HeroSection({ onConnect, isConnecting }: { onConnect: () => void; isConnecting: boolean }) {
  const features = [
    { icon: "💵", title: "USDC & EURC", desc: "Both Arc-native stablecoins" },
    { icon: "🎯", title: "Savings Goals", desc: "Set targets, track progress" },
    { icon: "🔓", title: "Always Liquid", desc: "Withdraw any time, no fees" },
    { icon: "⛓", title: "On-chain", desc: "Self-custodied, no middleman" },
  ];

  return (
    <div className="flex flex-col items-center py-16 sm:py-24 text-center">
      {/* Glow orb */}
      <div className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

      {/* Icon */}
      <div className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-xl shadow-emerald-500/30">
        <span className="text-2xl">🏦</span>
      </div>

      {/* Title */}
      <h1 className="mb-4 text-4xl sm:text-5xl font-bold tracking-tight text-slate-100">
        Your Stablecoin{" "}
        <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
          Savings Vault
        </span>
      </h1>

      <p className="mb-2 max-w-lg text-base text-slate-400 leading-relaxed">
        A permissionless savings vault built on{" "}
        <a href="https://arc.network" target="_blank" rel="noopener noreferrer"
          className="text-emerald-400 hover:text-emerald-300 transition-colors underline underline-offset-2">
          Arc Network
        </a>
        . Deposit stablecoins, set savings goals, and withdraw any time.
      </p>
      <p className="mb-10 text-sm text-slate-600">
        No lock-ups · No custodian · No yield — just pure savings tracking
      </p>

      {/* Feature grid */}
      <div className="mb-10 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl">
        {features.map((f) => (
          <div key={f.title}
            className="flex flex-col items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-4 text-center">
            <span className="text-xl">{f.icon}</span>
            <span className="text-xs font-semibold text-slate-300">{f.title}</span>
            <span className="text-[11px] text-slate-500 leading-tight">{f.desc}</span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        suppressHydrationWarning
        onClick={onConnect}
        disabled={isConnecting}
        className="group relative flex items-center gap-2.5 rounded-xl bg-emerald-500 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-400 hover:shadow-emerald-500/40 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className="text-base">⬡</span>
        {isConnecting ? "Connecting…" : "Connect Wallet to Get Started"}
      </button>
      <p className="mt-3 text-xs text-slate-600">
        Requires MetaMask · Arc Testnet (Chain ID 5042002)
      </p>
    </div>
  );
}

// ── Wrong network ──────────────────────────────────────────────────────────────

function WrongNetworkSection({ onSwitch }: { onSwitch: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-2xl">
        ⚠️
      </div>
      <h2 className="mb-2 text-xl font-bold text-amber-400">Wrong Network</h2>
      <p className="mb-6 text-sm text-slate-400 max-w-sm leading-relaxed">
        You&apos;re connected to the wrong network. Switch to{" "}
        <strong className="text-slate-200">Arc Testnet</strong> (Chain ID 5042002) to continue.
      </p>
      <button
        onClick={onSwitch}
        className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-6 py-2.5 text-sm font-semibold text-amber-400 transition hover:bg-amber-500/20 hover:border-amber-500/50"
      >
        Switch to Arc Testnet
      </button>
    </div>
  );
}

// ── Vault not yet deployed ─────────────────────────────────────────────────────

function NotDeployedSection() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-2xl">
        🚀
      </div>
      <h2 className="mb-2 text-xl font-bold text-slate-200">Vault Not Deployed</h2>
      <p className="mb-5 text-sm text-slate-400 max-w-md leading-relaxed">
        The vault contract has not been deployed yet. Run the deployment script, then paste the
        address into{" "}
        <code className="rounded-md bg-slate-800 border border-slate-700 px-1.5 py-0.5 font-mono text-xs text-indigo-300">.env.local</code>.
      </p>
      <div className="w-full max-w-md rounded-xl border border-slate-700/60 bg-slate-900/80 px-5 py-4 text-left text-xs font-mono space-y-1.5">
        <p className="text-slate-500"># 1. Add your private key to .env, then run:</p>
        <p className="text-indigo-300">~/.foundry/bin/forge script script/Deploy.s.sol \</p>
        <p className="text-indigo-300 pl-6">--rpc-url $ARC_TESTNET_RPC_URL --broadcast</p>
        <p className="text-slate-500 pt-1"># 2. Copy the printed vault address to .env.local:</p>
        <p className="text-green-400">NEXT_PUBLIC_VAULT_ADDRESS=0x...</p>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

function Dashboard({
  wallet,
  vault,
  activeTab,
  setActiveTab,
}: {
  wallet: WalletState;
  vault: VaultHookReturn;
  activeTab: Tab;
  setActiveTab: (t: Tab) => void;
}) {
  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "goal",     label: "Set Goal", icon: "🎯" },
    { id: "deposit",  label: "Deposit",  icon: "↓" },
    { id: "withdraw", label: "Withdraw", icon: "↑" },
  ];

  // Total deposited across both tokens (denominated as strings, purely display)
  const totalUSDC = parseFloat(vault.usdcData.vaultBalance);
  const totalEURC = parseFloat(vault.eurcData.vaultBalance);

  return (
    <div className="space-y-6">

      {/* ── Vault not deployed warning ── */}
      {!vault.isVaultDeployed && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5">
          <span className="mt-0.5 text-base">⚠️</span>
          <div className="text-sm">
            <p className="font-semibold text-amber-300 mb-0.5">Vault contract not found on-chain</p>
            <p className="text-amber-400/70 text-xs leading-relaxed">
              The vault address is set but no contract code exists there. Deploy the contract first, then update{" "}
              <code className="rounded bg-amber-500/10 border border-amber-500/20 px-1 font-mono text-[11px]">NEXT_PUBLIC_VAULT_ADDRESS</code>{" "}
              in <code className="rounded bg-amber-500/10 border border-amber-500/20 px-1 font-mono text-[11px]">.env.local</code> and restart the dev server.
            </p>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-white/5 bg-gradient-to-r from-slate-900 to-slate-900/50 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">
              Total Deposited
            </p>
            <div className="flex items-center gap-3">
              {totalUSDC > 0 && (
                <span className="text-sm font-bold text-slate-100">
                  {formatAmount(vault.usdcData.vaultBalance)}{" "}
                  <span className="text-xs font-semibold text-blue-400">USDC</span>
                </span>
              )}
              {totalUSDC > 0 && totalEURC > 0 && (
                <span className="text-slate-700">+</span>
              )}
              {totalEURC > 0 && (
                <span className="text-sm font-bold text-slate-100">
                  {formatAmount(vault.eurcData.vaultBalance)}{" "}
                  <span className="text-xs font-semibold text-violet-400">EURC</span>
                </span>
              )}
              {totalUSDC === 0 && totalEURC === 0 && (
                <span className="text-sm text-slate-500 italic">Nothing deposited yet</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
            Connected as{" "}
            <span className="font-mono text-slate-400">
              {wallet.address?.slice(0, 6)}…{wallet.address?.slice(-4)}
            </span>
          </div>
        </div>
      </div>

      {/* ── Balance Cards ── */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-600">
          Your Balances
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <BalanceCard symbol="USDC" data={vault.usdcData} />
          <BalanceCard symbol="EURC" data={vault.eurcData} />
        </div>
      </div>

      {/* ── Action Panel ── */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-600">
          Actions
        </h2>
        <div className="rounded-2xl border border-white/5 bg-slate-900/70 overflow-hidden shadow-xl shadow-black/20">
          {/* Tab Bar */}
          <div className="flex bg-slate-900/80 border-b border-white/5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); vault.clearTx(); }}
                className={`flex flex-1 items-center justify-center gap-1.5 py-3.5 text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-emerald-500/10 text-emerald-400 border-b-2 border-emerald-500"
                    : "text-slate-500 hover:text-slate-300 hover:bg-white/5 border-b-2 border-transparent"
                }`}
              >
                <span className="text-sm">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-5 sm:p-6">
            {activeTab === "deposit" && (
              <DepositForm
                usdcData={vault.usdcData}
                eurcData={vault.eurcData}
                txStatus={vault.txStatus}
                onDeposit={vault.deposit}
                onClearTx={vault.clearTx}
              />
            )}
            {activeTab === "withdraw" && (
              <WithdrawForm
                usdcData={vault.usdcData}
                eurcData={vault.eurcData}
                txStatus={vault.txStatus}
                onWithdraw={vault.withdraw}
                onClearTx={vault.clearTx}
              />
            )}
            {activeTab === "goal" && (
              <GoalForm
                usdcData={vault.usdcData}
                eurcData={vault.eurcData}
                txStatus={vault.txStatus}
                onSetGoal={vault.setGoal}
                onClearTx={vault.clearTx}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

