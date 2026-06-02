import { useReadContract } from 'wagmi';
import { quoterV2Abi } from '@/lib/abis/quoterV2';
import { CONTRACTS } from '@/lib/addresses';
import { useState, useEffect } from 'react';

export function useQuote(
  tokenIn: `0x${string}` | undefined,
  tokenOut: `0x${string}` | undefined,
  amountIn: bigint,
  fee: number,
) {
  const [debouncedAmount, setDebouncedAmount] = useState(amountIn);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedAmount(amountIn), 500);
    return () => clearTimeout(timer);
  }, [amountIn]);

  const enabled = !!tokenIn && !!tokenOut && debouncedAmount > 0n && tokenIn !== tokenOut;

  const { data, isLoading, error, refetch } = useReadContract({
    address: CONTRACTS.quoterV2,
    abi: quoterV2Abi,
    functionName: 'quoteExactInputSingle',
    args: enabled ? [{
      tokenIn: tokenIn!,
      tokenOut: tokenOut!,
      amountIn: debouncedAmount,
      fee,
      sqrtPriceLimitX96: 0n,
    }] : undefined,
    query: {
      enabled,
      staleTime: 10_000,
      retry: 1,
    },
  });

  const result = data as readonly [bigint, bigint, number, bigint] | undefined;

  return {
    amountOut: result?.[0] ?? 0n,
    sqrtPriceX96After: result?.[1] ?? 0n,
    initializedTicksCrossed: result?.[2] ?? 0,
    gasEstimate: result?.[3] ?? 0n,
    isLoading: isLoading && enabled,
    error,
    refetch,
  };
}
