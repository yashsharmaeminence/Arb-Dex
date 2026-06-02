import { formatUnits, parseUnits } from 'viem';

export function formatTokenAmount(amount: bigint, decimals: number, maxDecimals = 6): string {
  const formatted = formatUnits(amount, decimals);
  const parts = formatted.split('.');
  if (parts.length === 1) return parts[0];
  const truncated = parts[1].slice(0, maxDecimals).replace(/0+$/, '');
  return truncated ? `${parts[0]}.${truncated}` : parts[0];
}

export function parseTokenAmount(amount: string, decimals: number): bigint {
  if (!amount || amount === '.' || amount === '') return 0n;
  try {
    return parseUnits(amount, decimals);
  } catch {
    return 0n;
  }
}

export function shortenAddress(address: string, chars = 4): string {
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function formatUSD(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

export function formatPrice(value: number, opts?: { maxDecimals?: number }): string {
  const maxDecimals = opts?.maxDecimals ?? 6;
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';

  const abs = Math.abs(value);

  // Avoid unreadable scientific notation for very small/large prices.
  // Use compact for large numbers, and fixed-ish for small ones.
  if (abs >= 1e9) {
    return new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(value);
  }

  if (abs >= 1) {
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: maxDecimals,
    }).format(value);
  }

  // For small values < 1, show enough decimals to reveal non-zero digits
  // but keep it bounded so it doesn't explode.
  const decimals = Math.min(12, Math.max(2, Math.ceil(-Math.log10(abs)) + 2));
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactBigint(value: bigint): string {
  const sign = value < 0n ? '-' : '';
  let v = value < 0n ? -value : value;
  if (v < 1_000n) return `${sign}${v.toString()}`;

  const UNITS = [
    { s: '', d: 0n },
    { s: 'K', d: 3n },
    { s: 'M', d: 6n },
    { s: 'B', d: 9n },
    { s: 'T', d: 12n },
    { s: 'Q', d: 15n },
    { s: 'Qi', d: 18n },
  ] as const;

  const digits = v.toString().length;
  const power = BigInt(Math.max(0, digits - 1));
  const unit = [...UNITS].reverse().find(u => u.d <= power) ?? UNITS[0];
  const divisor = 10n ** unit.d;
  const whole = v / divisor;
  const frac = (v % divisor) / (divisor / 100n); // 2 decimals
  const fracStr = frac.toString().padStart(2, '0').replace(/0+$/, '');
  return `${sign}${whole.toString()}${fracStr ? `.${fracStr}` : ''}${unit.s}`;
}
