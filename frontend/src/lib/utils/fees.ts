import type { PublicClient } from 'viem';

type Eip1559Fees = {
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
};

const MIN_PRIORITY_FEE_WEI = 1_000_000n; // 0.000001 gwei

export async function getSafeEip1559Fees(publicClient: PublicClient): Promise<Eip1559Fees> {
  try {
    const fees = await publicClient.estimateFeesPerGas();
    const maxPriorityFeePerGas = (fees.maxPriorityFeePerGas ?? 0n) > 0n
      ? fees.maxPriorityFeePerGas!
      : MIN_PRIORITY_FEE_WEI;

    // Add a buffer so we don't underprice if baseFee moves between estimation and send
    const bufferedMaxFeePerGas = (fees.maxFeePerGas ?? 0n) > 0n
      ? (fees.maxFeePerGas! * 12n) / 10n + 1n // +20%
      : 0n;

    if (bufferedMaxFeePerGas > 0n) {
      return {
        maxFeePerGas: bufferedMaxFeePerGas,
        maxPriorityFeePerGas,
      };
    }
  } catch {
    // fall through to manual fallback
  }

  const block = await publicClient.getBlock();
  const baseFeePerGas = block.baseFeePerGas ?? 0n;
  const maxPriorityFeePerGas = MIN_PRIORITY_FEE_WEI;

  // Very safe fallback: 2x base fee + priority
  return {
    maxFeePerGas: baseFeePerGas * 2n + maxPriorityFeePerGas,
    maxPriorityFeePerGas,
  };
}

