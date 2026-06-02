// Tick math utilities for Uniswap V3

export const MIN_TICK = -887272;
export const MAX_TICK = 887272;
export const Q96 = 2n ** 96n;

export function tickToPrice(tick: number, decimals0: number, decimals1: number): number {
  return Math.pow(1.0001, tick) * Math.pow(10, decimals0 - decimals1);
}

export function priceToTick(price: number, decimals0: number, decimals1: number): number {
  const adjustedPrice = price / Math.pow(10, decimals0 - decimals1);
  return Math.round(Math.log(adjustedPrice) / Math.log(1.0001));
}

export function nearestUsableTick(tick: number, tickSpacing: number): number {
  const rounded = Math.round(tick / tickSpacing) * tickSpacing;
  return Math.max(Math.min(rounded, MAX_TICK - (MAX_TICK % tickSpacing)), MIN_TICK - (MIN_TICK % tickSpacing));
}

export function sqrtPriceX96ToPrice(sqrtPriceX96: bigint, decimals0: number, decimals1: number): number {
  const num = Number(sqrtPriceX96) / Number(Q96);
  return (num * num) * Math.pow(10, decimals0 - decimals1);
}

export function priceToSqrtPriceX96(price: number, decimals0: number, decimals1: number): bigint {
  const adjustedPrice = price / Math.pow(10, decimals0 - decimals1);
  const sqrtPrice = Math.sqrt(adjustedPrice);
  return BigInt(Math.floor(sqrtPrice * Number(Q96)));
}

export function getTickSpacing(fee: number): number {
  switch (fee) {
    case 500: return 10;
    case 3000: return 60;
    case 10000: return 200;
    default: return 60;
  }
}
