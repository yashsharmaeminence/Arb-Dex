import { useEffect } from 'react';
import { useReadContract, useWaitForTransactionReceipt } from 'wagmi';
import { erc20Abi } from '@/lib/abis/erc20';
import { maxUint256 } from 'viem';
import { useWriteContractWithFees } from '@/hooks/useWriteContractWithFees';

export function useAllowance(
  tokenAddress: `0x${string}` | undefined,
  owner: `0x${string}` | undefined,
  spender: `0x${string}` | undefined,
) {
  const { data: allowance, isLoading, refetch } = useReadContract({
    address: tokenAddress,
    abi: erc20Abi,
    functionName: 'allowance',
    args: owner && spender ? [owner, spender] : undefined,
    query: { enabled: !!tokenAddress && !!owner && !!spender },
  });

  const { writeContractAsync, data: txHash, isPending: isApproving } = useWriteContractWithFees();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => {
    // After approval is mined, refetch allowance so the UI can unblock the next action (swap/mint/etc).
    if (isConfirmed) {
      refetch();
    }
  }, [isConfirmed, refetch]);

  const approve = async () => {
    if (!tokenAddress || !spender) return;
    await writeContractAsync({
      address: tokenAddress,
      abi: erc20Abi,
      functionName: 'approve',
      args: [spender, maxUint256],
    } as any);
  };

  return {
    allowance: (allowance as bigint) ?? 0n,
    isLoading,
    approve,
    isApproving: isApproving || isConfirming,
    isConfirmed,
    refetch,
    txHash,
  };
}
