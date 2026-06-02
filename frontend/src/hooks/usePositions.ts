import { useReadContract, useReadContracts } from 'wagmi';
import { positionManagerAbi } from '@/lib/abis/positionManager';
import { CONTRACTS, getToken } from '@/lib/addresses';

export interface PositionData {
  tokenId: bigint;
  token0: `0x${string}`;
  token1: `0x${string}`;
  fee: number;
  tickLower: number;
  tickUpper: number;
  liquidity: bigint;
  tokensOwed0: bigint;
  tokensOwed1: bigint;
  token0Info: ReturnType<typeof getToken>;
  token1Info: ReturnType<typeof getToken>;
}

export function usePositions(owner: `0x${string}` | undefined) {
  const { data: balanceData } = useReadContract({
    address: CONTRACTS.positionManager,
    abi: positionManagerAbi,
    functionName: 'balanceOf',
    args: owner ? [owner] : undefined,
    query: { enabled: !!owner, refetchInterval: 15_000 },
  });

  const balance = Number(balanceData ?? 0);

  const tokenIdContracts = Array.from({ length: balance }, (_, i) => ({
    address: CONTRACTS.positionManager,
    abi: positionManagerAbi,
    functionName: 'tokenOfOwnerByIndex' as const,
    args: [owner!, BigInt(i)] as const,
  }));

  const { data: tokenIdResults } = useReadContracts({
    contracts: owner && balance > 0 ? tokenIdContracts : [],
    query: { enabled: !!owner && balance > 0 },
  });

  const tokenIds = (tokenIdResults ?? [])
    .filter(r => r.status === 'success')
    .map(r => r.result as bigint);

  const positionContracts = tokenIds.map(tokenId => ({
    address: CONTRACTS.positionManager,
    abi: positionManagerAbi,
    functionName: 'positions' as const,
    args: [tokenId] as const,
  }));

  const { data: positionResults, isLoading, refetch } = useReadContracts({
    contracts: tokenIds.length > 0 ? positionContracts : [],
    query: { enabled: tokenIds.length > 0, refetchInterval: 15_000 },
  });

  const positions: PositionData[] = (positionResults ?? [])
    .map((r, i) => {
      if (r.status !== 'success') return null;
      const p = r.result as any;
      return {
        tokenId: tokenIds[i],
        token0: p[2] as `0x${string}`,
        token1: p[3] as `0x${string}`,
        fee: Number(p[4]),
        tickLower: Number(p[5]),
        tickUpper: Number(p[6]),
        liquidity: p[7] as bigint,
        tokensOwed0: p[10] as bigint,
        tokensOwed1: p[11] as bigint,
        token0Info: getToken(p[2]),
        token1Info: getToken(p[3]),
      };
    })
    .filter(Boolean) as PositionData[];

  return { positions, isLoading, refetch, balance };
}
