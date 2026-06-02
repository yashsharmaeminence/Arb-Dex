import { useState } from 'react';
import { useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MINTABLE_TOKENS, type TokenInfo } from '@/lib/addresses';
import { erc20Abi } from '@/lib/abis/erc20';
import { parseUnits } from 'viem';
import { getTxUrl } from '@/lib/chains';
import { toast } from 'sonner';
import { Coins, Loader2, AlertTriangle } from 'lucide-react';
import { useBalances } from '@/hooks/useBalances';
import { formatTokenAmount } from '@/lib/utils/format';
import { useWriteContractWithFees } from '@/hooks/useWriteContractWithFees';

const PRESET_AMOUNTS = ['100', '1000', '10000'];

function FaucetTokenCard({ token }: { token: TokenInfo }) {
  const { address } = useAccount();
  const { balances, refetch } = useBalances(address);
  const { writeContractAsync, isPending, data: txHash } = useWriteContractWithFees();
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash });

  const balance = balances[token.address.toLowerCase()] ?? 0n;

  const handleMint = (amount: string) => {
    if (!address) return;
    const parsed = parseUnits(amount, token.decimals);
    writeContractAsync({
      address: token.address,
      abi: erc20Abi,
      functionName: 'mint',
      args: [address, parsed],
    } as any)
      .then((hash) => {
        toast.success(`Minted ${amount} ${token.symbol}!`, {
          action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') },
        });
        setTimeout(() => refetch(), 3000);
      })
      .catch((err: any) => toast.error('Mint failed', { description: String(err?.message ?? err).slice(0, 120) }));
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: token.logoColor }}
          >
            {token.symbol.slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="font-semibold text-foreground">{token.symbol}</div>
            <div className="text-xs text-muted-foreground">{token.name}</div>
          </div>
          <div className="text-right text-sm text-muted-foreground">
            {formatTokenAmount(balance, token.decimals, 2)}
          </div>
        </div>
        <div className="flex gap-2">
          {PRESET_AMOUNTS.map(amount => (
            <Button
              key={amount}
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => handleMint(amount)}
              disabled={isPending || isConfirming}
            >
              {(isPending || isConfirming) ? <Loader2 className="h-3 w-3 animate-spin" /> : amount}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function FaucetPage() {
  const { isConnected } = useAccount();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Coins className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">Faucet</h1>
        <Badge variant="secondary">Testnet</Badge>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
        <AlertTriangle className="h-4 w-4 text-destructive" />
        <p className="text-sm text-destructive">These tokens are on Arbitrum Sepolia testnet only. They have no real value.</p>
      </div>

      {!isConnected ? (
        <Card className="border-border/50 bg-card/50 p-8 text-center">
          <p className="text-muted-foreground">Connect your wallet to mint test tokens</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {MINTABLE_TOKENS.map(token => (
            <FaucetTokenCard key={token.address} token={token} />
          ))}
        </div>
      )}
    </div>
  );
}
