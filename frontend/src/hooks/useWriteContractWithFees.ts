import { useCallback } from 'react';
import { usePublicClient, useWriteContract, type UseWriteContractReturnType } from 'wagmi';
import { getSafeEip1559Fees } from '@/lib/utils/fees';

type WriteAsync = NonNullable<UseWriteContractReturnType['writeContractAsync']>;

export function useWriteContractWithFees() {
  const publicClient = usePublicClient();
  const write = useWriteContract();

  const writeContractAsync = useCallback<WriteAsync>(
    async (request) => {
      // If caller already set fees, don't override.
      const hasFees =
        'gasPrice' in (request as any) ||
        'maxFeePerGas' in (request as any) ||
        'maxPriorityFeePerGas' in (request as any);

      if (!hasFees && publicClient) {
        const fees = await getSafeEip1559Fees(publicClient);
        return write.writeContractAsync({
          ...(request as any),
          ...fees,
        });
      }

      return write.writeContractAsync(request);
    },
    [publicClient, write],
  );

  return {
    ...write,
    writeContractAsync,
  };
}

