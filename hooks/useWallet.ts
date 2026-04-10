"use client";

import { useState, useEffect, useCallback } from "react";
import { BrowserProvider, JsonRpcSigner } from "ethers";
import { ARC_TESTNET } from "@/utils/constants";

const DISCONNECT_FLAG_KEY = "arc_vault_wallet_disconnected";

export interface WalletState {
  address: string | null;
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  chainId: number | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  isConnecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<void>;
}

export function useWallet(): WalletState {
  const [address, setAddress]     = useState<string | null>(null);
  const [provider, setProvider]   = useState<BrowserProvider | null>(null);
  const [signer, setSigner]       = useState<JsonRpcSigner | null>(null);
  const [chainId, setChainId]     = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError]         = useState<string | null>(null);

  const isConnected      = !!address;
  const isCorrectNetwork = chainId === ARC_TESTNET.chainId;

  // ─── Silent Reconnect (on reload) ───────────────────────────────────────────
  const restoreConnection = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) return;

    // Respect explicit user disconnects across page reloads.
    const manuallyDisconnected = window.localStorage.getItem(DISCONNECT_FLAG_KEY) === "1";
    if (manuallyDisconnected) return;

    try {
      const p = new BrowserProvider(window.ethereum);
      const accounts = (await p.send("eth_accounts", [])) as string[];
      if (accounts.length === 0) return;

      const s = await p.getSigner();
      const network = await p.getNetwork();
      setProvider(p);
      setSigner(s);
      setAddress(accounts[0]);
      setChainId(Number(network.chainId));
      setError(null);
    } catch {
      // Silent restore failure is non-fatal; user can still connect manually.
    }
  }, []);

  // ─── Connect ─────────────────────────────────────────────────────────────────
  const connect = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      setError("No wallet detected. Please install MetaMask or a compatible wallet.");
      return;
    }
    setIsConnecting(true);
    setError(null);
    try {
      const p = new BrowserProvider(window.ethereum);
      // wallet_requestPermissions forces the account picker every time,
      // so users can connect any account (including switching after disconnect).
      try {
        await p.send("wallet_requestPermissions", [{ eth_accounts: {} }]);
      } catch {
        // Some wallets don't support this — fall through to eth_requestAccounts
      }
      await p.send("eth_requestAccounts", []);
      const s = await p.getSigner();
      const addr = await s.getAddress();
      const network = await p.getNetwork();
      window.localStorage.removeItem(DISCONNECT_FLAG_KEY);
      setProvider(p);
      setSigner(s);
      setAddress(addr);
      setChainId(Number(network.chainId));
    } catch (err: unknown) {
      if ((err as { code?: number }).code === 4001) {
        setError("Connection rejected by user.");
      } else {
        setError("Failed to connect wallet. Please try again.");
      }
    } finally {
      setIsConnecting(false);
    }
  }, []);

  // ─── Disconnect ──────────────────────────────────────────────────────────────
  const disconnect = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DISCONNECT_FLAG_KEY, "1");
    }
    setProvider(null);
    setSigner(null);
    setAddress(null);
    setChainId(null);
    setError(null);
  }, []);

  // ─── Switch Network ──────────────────────────────────────────────────────────
  const switchNetwork = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) return;
    setError(null);
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: ARC_TESTNET.chainIdHex }],
      });
    } catch (err: unknown) {
      // 4902 = chain not yet added to MetaMask
      if ((err as { code?: number }).code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: ARC_TESTNET.chainIdHex,
                chainName: ARC_TESTNET.name,
                rpcUrls: [ARC_TESTNET.rpcUrl],
                nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
                blockExplorerUrls: [ARC_TESTNET.explorerUrl],
              },
            ],
          });
        } catch {
          setError("Failed to add Arc Testnet to MetaMask.");
        }
      } else {
        setError("Failed to switch network.");
      }
    }
  }, []);

  // ─── Event listeners ─────────────────────────────────────────────────────────
  useEffect(() => {
    void restoreConnection();
  }, [restoreConnection]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const handleAccountsChanged = (rawAccounts: unknown) => {
      const accounts = rawAccounts as string[];
      if (accounts.length === 0) {
        disconnect();
      } else {
        window.localStorage.removeItem(DISCONNECT_FLAG_KEY);
        setAddress(accounts[0]);
      }
    };

    const handleChainChanged = (rawChainId: unknown) => {
      setChainId(parseInt(rawChainId as string, 16));
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum?.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnect]);

  return {
    address,
    provider,
    signer,
    chainId,
    isConnected,
    isCorrectNetwork,
    isConnecting,
    error,
    connect,
    disconnect,
    switchNetwork,
  };
}
