"use client";

import { useState, useEffect, useCallback } from "react";
import { Contract, parseUnits, formatUnits } from "ethers";
import type { JsonRpcSigner, BrowserProvider } from "ethers";
import SavingsVaultABI from "@/contracts/SavingsVault.json";
import ERC20ABI from "@/contracts/ERC20.json";
import { VAULT_ADDRESS, USDC_ADDRESS, EURC_ADDRESS } from "@/utils/constants";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface TokenData {
  walletBalance: string; // formatted decimal string, e.g. "1234.56"
  vaultBalance: string;
  goal: string;
  progressBps: number; // 0 – 10 000
}

export type TxState =
  | "idle"
  | "approving"
  | "pending"
  | "success"
  | "error";

export interface TxStatus {
  state: TxState;
  hash?: string;
  message?: string;
}

export interface VaultHookReturn {
  usdcData: TokenData;
  eurcData: TokenData;
  txStatus: TxStatus;
  isVaultDeployed: boolean;
  deposit:  (tokenAddress: string, amount: string) => Promise<void>;
  withdraw: (tokenAddress: string, amount: string) => Promise<void>;
  setGoal:  (tokenAddress: string, amount: string) => Promise<void>;
  refresh:  () => Promise<void>;
  clearTx:  () => void;
}

const EMPTY_TOKEN: TokenData = {
  walletBalance: "0",
  vaultBalance: "0",
  goal: "0",
  progressBps: 0,
};

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useVault(
  address: string | null,
  signer: JsonRpcSigner | null,
  provider: BrowserProvider | null
): VaultHookReturn {
  const [usdcData, setUsdcData] = useState<TokenData>(EMPTY_TOKEN);
  const [eurcData, setEurcData] = useState<TokenData>(EMPTY_TOKEN);
  const [txStatus, setTxStatus] = useState<TxStatus>({ state: "idle" });
  const [isVaultDeployed, setIsVaultDeployed] = useState(true);

  // ─── Read balances ───────────────────────────────────────────────────────────
  const refresh = useCallback(async () => {
    if (!address || !provider || !VAULT_ADDRESS) return;

    // Check that the vault contract actually has bytecode
    const code = await provider.getCode(VAULT_ADDRESS).catch(() => "0x");
    if (code === "0x") {
      setIsVaultDeployed(false);
      return;
    }
    setIsVaultDeployed(true);

    // Each call falls back to 0n so a missing/undeployed contract doesn't crash the UI
    const safe = async (p: Promise<bigint>) => { try { return await p; } catch { return BigInt(0); } };

    try {
      const vault    = new Contract(VAULT_ADDRESS, SavingsVaultABI, provider);
      const usdcErc  = new Contract(USDC_ADDRESS,  ERC20ABI, provider);
      const eurcErc  = new Contract(EURC_ADDRESS,  ERC20ABI, provider);

      const [
        usdcWallet, eurcWallet,
        usdcVault,  eurcVault,
        usdcGoal,   eurcGoal,
        usdcProg,   eurcProg,
      ] = await Promise.all([
        safe(usdcErc.balanceOf(address)),
        safe(eurcErc.balanceOf(address)),
        safe(vault.balances(address, USDC_ADDRESS)),
        safe(vault.balances(address, EURC_ADDRESS)),
        safe(vault.goals(address, USDC_ADDRESS)),
        safe(vault.goals(address, EURC_ADDRESS)),
        safe(vault.goalProgress(address, USDC_ADDRESS)),
        safe(vault.goalProgress(address, EURC_ADDRESS)),
      ]);

      const fmt = (v: bigint) => formatUnits(v, 6);

      setUsdcData({
        walletBalance: fmt(usdcWallet),
        vaultBalance:  fmt(usdcVault),
        goal:          fmt(usdcGoal),
        progressBps:   Number(usdcProg),
      });
      setEurcData({
        walletBalance: fmt(eurcWallet),
        vaultBalance:  fmt(eurcVault),
        goal:          fmt(eurcGoal),
        progressBps:   Number(eurcProg),
      });
    } catch (err) {
      console.warn("Failed to refresh vault data:", err);
    }
  }, [address, provider]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // ─── Deposit ─────────────────────────────────────────────────────────────────
  const deposit = useCallback(
    async (tokenAddress: string, amount: string) => {
      if (!signer || !VAULT_ADDRESS) return;
      setTxStatus({ state: "approving" });
      try {
        const amountWei  = parseUnits(amount, 6);
        const token      = new Contract(tokenAddress, ERC20ABI, signer);
        const vault      = new Contract(VAULT_ADDRESS, SavingsVaultABI, signer);
        const signerAddr = await signer.getAddress();

        // Approve the exact amount needed (only if current allowance is insufficient)
        const allowance: bigint = await token.allowance(signerAddr, VAULT_ADDRESS);
        if (allowance < amountWei) {
          const approveTx = await token.approve(VAULT_ADDRESS, amountWei);
          await approveTx.wait();
        }

        setTxStatus({ state: "pending" });
        const tx = await vault.deposit(tokenAddress, amountWei);
        setTxStatus({ state: "pending", hash: tx.hash });
        await tx.wait();
        setTxStatus({ state: "success", hash: tx.hash, message: "Deposit successful!" });
        await refresh();
      } catch (err: unknown) {
        setTxStatus({ state: "error", message: parseError(err) });
      }
    },
    [signer, refresh]
  );

  // ─── Withdraw ────────────────────────────────────────────────────────────────
  const withdraw = useCallback(
    async (tokenAddress: string, amount: string) => {
      if (!signer || !VAULT_ADDRESS) return;
      setTxStatus({ state: "pending" });
      try {
        const amountWei = parseUnits(amount, 6);
        const vault     = new Contract(VAULT_ADDRESS, SavingsVaultABI, signer);
        const tx        = await vault.withdraw(tokenAddress, amountWei);
        setTxStatus({ state: "pending", hash: tx.hash });
        await tx.wait();
        setTxStatus({ state: "success", hash: tx.hash, message: "Withdrawal successful!" });
        await refresh();
      } catch (err: unknown) {
        setTxStatus({ state: "error", message: parseError(err) });
      }
    },
    [signer, refresh]
  );

  // ─── Set Goal ────────────────────────────────────────────────────────────────
  const setGoal = useCallback(
    async (tokenAddress: string, amount: string) => {
      if (!signer || !VAULT_ADDRESS) return;
      setTxStatus({ state: "pending" });
      try {
        const amountWei = parseUnits(amount, 6);
        const vault     = new Contract(VAULT_ADDRESS, SavingsVaultABI, signer);
        const tx        = await vault.setGoal(tokenAddress, amountWei);
        setTxStatus({ state: "pending", hash: tx.hash });
        await tx.wait();
        setTxStatus({ state: "success", hash: tx.hash, message: "Savings goal updated!" });
        await refresh();
      } catch (err: unknown) {
        setTxStatus({ state: "error", message: parseError(err) });
      }
    },
    [signer, refresh]
  );

  const clearTx = useCallback(() => setTxStatus({ state: "idle" }), []);

  return { usdcData, eurcData, txStatus, isVaultDeployed, deposit, withdraw, setGoal, refresh, clearTx };
}

// ─── Error Parser ─────────────────────────────────────────────────────────────

function parseError(err: unknown): string {
  if (typeof err !== "object" || !err) return "An unexpected error occurred.";
  const e = err as { code?: number | string; message?: string; reason?: string };

  if (e.code === 4001 || e.code === "ACTION_REJECTED") return "Transaction rejected.";
  if (e.reason) return e.reason;
  if (e.message?.includes("insufficient funds"))  return "Insufficient USDC for gas fees.";
  if (e.message?.includes("InsufficientBalance")) return "Not enough balance in vault.";
  if (e.message?.includes("ZeroAmount"))          return "Amount must be greater than zero.";
  if (e.message) return e.message.slice(0, 120);
  return "Transaction failed. Please try again.";
}
