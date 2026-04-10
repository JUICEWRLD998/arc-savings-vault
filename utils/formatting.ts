/**
 * Format a raw decimal string (from ethers formatUnits) into a readable number.
 * e.g. "1234.567890" → "1,234.57"
 */
export function formatAmount(value: string, decimals = 2): string {
  const num = parseFloat(value);
  if (isNaN(num)) return "0.00";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Truncate a hex address: "0x1234...abcd"
 */
export function truncateAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/**
 * Convert basis points (0-10000) to a human-readable percentage string.
 * e.g. 5000 → "50%"
 */
export function bpsToPercent(bps: number): string {
  return `${Math.min(Math.round(bps / 100), 100)}%`;
}
