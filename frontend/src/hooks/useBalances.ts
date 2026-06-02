import { useReadContracts } from 'wagmi';
import { erc20Abi } from '@/lib/abis/erc20';
import { TOKENS } from '@/lib/addresses';

export function useBalances(address: `0x${string}` | undefined) {
  const contracts = TOKENS.map(token => ({
    address: token.address,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [address!],
  }));

  const { data, isLoading, refetch } = useReadContracts({
    contracts: address ? contracts : [],
    query: {
      enabled: !!address,
      refetchInterval: 12_000,
    },
  });

  const balances: Record<string, bigint> = {};
  if (data) {
    data.forEach((result, i) => {
      if (result.status === 'success') {
        balances[TOKENS[i].address.toLowerCase()] = result.result as bigint;
      }
    });
  }

  return { balances, isLoading, refetch };
}

export function useTokenBalance(tokenAddress: `0x${string}` | undefined, account: `0x${string}` | undefined) {
  const { data, isLoading, refetch } = useReadContracts({
    contracts: tokenAddress && account ? [{
      address: tokenAddress,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [account],
    }] : [],
    query: { enabled: !!tokenAddress && !!account, refetchInterval: 12_000 },
  });

  return {
    balance: data?.[0]?.status === 'success' ? (data[0].result as bigint) : 0n,
    isLoading,
    refetch,
  };
}
