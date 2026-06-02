import { useReadContract, useReadContracts } from 'wagmi';
import { factoryAbi } from '@/lib/abis/factory';
import { poolAbi } from '@/lib/abis/pool';
import { CONTRACTS } from '@/lib/addresses';

export function usePoolState(
  tokenA: `0x${string}` | undefined,
  tokenB: `0x${string}` | undefined,
  fee: number,
) {
  const { data: poolAddress, isLoading: isLoadingPool } = useReadContract({
    address: CONTRACTS.factory,
    abi: factoryAbi,
    functionName: 'getPool',
    args: tokenA && tokenB ? [tokenA, tokenB, fee] : undefined,
    query: { enabled: !!tokenA && !!tokenB },
  });

  const pool = poolAddress as `0x${string}` | undefined;
  const poolExists = pool && pool !== '0x0000000000000000000000000000000000000000';

  const { data: slot0Data, isLoading: isLoadingSlot0 } = useReadContracts({
    contracts: poolExists ? [
      { address: pool!, abi: poolAbi, functionName: 'slot0' },
      { address: pool!, abi: poolAbi, functionName: 'liquidity' },
    ] : [],
    query: { enabled: !!poolExists, refetchInterval: 12_000 },
  });

  const slot0 = slot0Data?.[0]?.status === 'success' ? slot0Data[0].result as any : null;
  const liquidity = slot0Data?.[1]?.status === 'success' ? slot0Data[1].result as bigint : 0n;

  return {
    poolAddress: poolExists ? pool : undefined,
    poolExists: !!poolExists,
    sqrtPriceX96: slot0?.[0] as bigint | undefined,
    tick: slot0?.[1] != null ? Number(slot0[1]) : undefined,
    liquidity,
    isLoading: isLoadingPool || isLoadingSlot0,
  };
}
