// ─── Arc Testnet Network Config ────────────────────────────────────────────────

export const ARC_TESTNET = {
  chainId: 5042002,
  chainIdHex: "0x4CEF52",
  name: "Arc Testnet",
  rpcUrl: "https://rpc.testnet.arc.network",
  explorerUrl: "https://testnet.arcscan.app",
  faucetUrl: "https://faucet.circle.com",
  currency: "USDC",
} as const;

// ─── Token Addresses (Arc Testnet) ─────────────────────────────────────────────

export const USDC_ADDRESS = "0x3600000000000000000000000000000000000000";
export const EURC_ADDRESS = "0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a";

export const VAULT_ADDRESS: string =
  process.env.NEXT_PUBLIC_VAULT_ADDRESS ?? "";

// ─── Token Metadata ────────────────────────────────────────────────────────────

export const TOKENS = {
  USDC: {
    address: USDC_ADDRESS,
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    colorClass: "text-blue-400",
    bgClass: "bg-blue-500/10",
    borderClass: "border-blue-500/30",
    progressClass: "bg-blue-500",
    dotClass: "bg-blue-400",
  },
  EURC: {
    address: EURC_ADDRESS,
    symbol: "EURC",
    name: "Euro Coin",
    decimals: 6,
    colorClass: "text-violet-400",
    bgClass: "bg-violet-500/10",
    borderClass: "border-violet-500/30",
    progressClass: "bg-violet-500",
    dotClass: "bg-violet-400",
  },
} as const;

export type TokenSymbol = keyof typeof TOKENS;
