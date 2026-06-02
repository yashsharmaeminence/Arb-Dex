import { useState } from 'react';
import { useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AmountInput } from '@/components/AmountInput';
import { TokenSelect } from '@/components/TokenSelect';
import { FeeSelector } from '@/components/FeeSelector';
import { useBalances } from '@/hooks/useBalances';
import { useQuote } from '@/hooks/useQuote';
import { useAllowance } from '@/hooks/useAllowance';
import { useSettings } from '@/hooks/useSettings';
import { CONTRACTS, type TokenInfo, type FeeTier } from '@/lib/addresses';
import { swapRouterAbi } from '@/lib/abis/swapRouter';
import { parseTokenAmount, formatTokenAmount } from '@/lib/utils/format';
import { getTxUrl } from '@/lib/chains';
import { toast } from 'sonner';
import { ArrowDown, Loader2, Settings, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import { useWriteContractWithFees } from '@/hooks/useWriteContractWithFees';

export function SwapCard() {
  const { address, isConnected } = useAccount();
  const { balances, isLoading: isBalanceLoading, refetch: refetchBalances } = useBalances(address);
  const { settings } = useSettings();

  const [tokenIn, setTokenIn] = useState<TokenInfo | null>(null);
  const [tokenOut, setTokenOut] = useState<TokenInfo | null>(null);
  const [amountIn, setAmountIn] = useState('');
  const [fee, setFee] = useState<FeeTier>(3000);
  const [showTokenSelect, setShowTokenSelect] = useState<'in' | 'out' | null>(null);
  const [showFeeSelector, setShowFeeSelector] = useState(false);

  const parsedAmountIn = tokenIn ? parseTokenAmount(amountIn, tokenIn.decimals) : 0n;
  const { amountOut, isLoading: isQuoting } = useQuote(
    tokenIn?.address, tokenOut?.address, parsedAmountIn, fee,
  );

  const { allowance, approve, isApproving } = useAllowance(
    tokenIn?.address, address, CONTRACTS.swapRouter,
  );
  const needsApproval = parsedAmountIn > 0n && allowance < parsedAmountIn;

  const { writeContractAsync, isPending: isSwapping, data: swapHash } = useWriteContractWithFees();
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({
    hash: swapHash,
    query: {
      enabled: !!swapHash,
    },
  });

  const balanceIn = tokenIn ? (balances[tokenIn.address.toLowerCase()] ?? 0n) : 0n;
  const balanceOut = tokenOut ? (balances[tokenOut.address.toLowerCase()] ?? 0n) : 0n;
  const insufficientBalance = parsedAmountIn > 0n && parsedAmountIn > balanceIn;

  const handleSwap = () => {
    if (!tokenIn || !tokenOut || !address || parsedAmountIn === 0n) return;
    const deadline = BigInt(Math.floor(Date.now() / 1000) + settings.deadline * 60);
    const slippageBps = BigInt(Math.floor(settings.slippage * 100));
    const amountOutMin = amountOut - (amountOut * slippageBps) / 10000n;

    writeContractAsync({
      address: CONTRACTS.swapRouter,
      abi: swapRouterAbi,
      functionName: 'exactInputSingle',
      args: [{
        tokenIn: tokenIn.address,
        tokenOut: tokenOut.address,
        fee,
        recipient: address,
        deadline,
        amountIn: parsedAmountIn,
        amountOutMinimum: amountOutMin,
        sqrtPriceLimitX96: 0n,
      }],
    } as any)
      .then((hash) => {
        toast.success('Swap submitted!', {
          description: 'View on Arbiscan',
          action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') },
        });
        setAmountIn('');
        setTimeout(() => refetchBalances(), 3000);
      })
      .catch((error: any) => {
        toast.error('Swap failed', { description: String(error?.message ?? error).slice(0, 120) });
      });
  };

  const handleFlip = () => {
    setTokenIn(tokenOut);
    setTokenOut(tokenIn);
    setAmountIn('');
  };

  const minReceived = amountOut > 0n && tokenOut
    ? formatTokenAmount(amountOut - (amountOut * BigInt(Math.floor(settings.slippage * 100))) / 10000n, tokenOut.decimals)
    : null;

  return (
    <>
      <Card className="mx-auto w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg">Swap</CardTitle>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowFeeSelector(!showFeeSelector)}>
            <Settings className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-1">
          {showFeeSelector && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mb-3 overflow-hidden">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Fee Tier</p>
              <FeeSelector value={fee} onChange={setFee} />
            </motion.div>
          )}

          <AmountInput
            label="You pay"
            token={tokenIn}
            amount={amountIn}
            onAmountChange={setAmountIn}
            balance={balanceIn}
            isBalanceLoading={isBalanceLoading}
            onTokenClick={() => setShowTokenSelect('in')}
          />

          <div className="flex justify-center -my-3 relative z-10">
            <motion.button
              whileHover={{ rotate: 180 }}
              transition={{ duration: 0.3 }}
              onClick={handleFlip}
              className="rounded-xl border border-border bg-card p-2 shadow-sm"
            >
              <ArrowDown className="h-4 w-4 text-muted-foreground" />
            </motion.button>
          </div>

          <AmountInput
            label="You receive"
            token={tokenOut}
            amount={amountOut > 0n && tokenOut ? formatTokenAmount(amountOut, tokenOut.decimals) : ''}
            balance={balanceOut}
            isBalanceLoading={isBalanceLoading}
            onTokenClick={() => setShowTokenSelect('out')}
            readOnly
            isQuoteLoading={isQuoting}
          />

          {amountOut > 0n && tokenIn && tokenOut && (
            <div className="rounded-lg bg-accent/50 p-3 space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Info className="h-3 w-3" /> Min received</span>
                <span>{minReceived} {tokenOut.symbol}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Slippage</span>
                <span>{settings.slippage}%</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Fee tier</span>
                <span>{fee / 10000}%</span>
              </div>
            </div>
          )}

          {!isConnected ? (
            <Button className="w-full" size="lg" disabled>Connect Wallet</Button>
          ) : !tokenIn || !tokenOut ? (
            <Button className="w-full" size="lg" disabled>Select tokens</Button>
          ) : !amountIn || parsedAmountIn === 0n ? (
            <Button className="w-full" size="lg" disabled>Enter amount</Button>
          ) : insufficientBalance ? (
            <Button className="w-full" size="lg" disabled variant="destructive">Insufficient balance</Button>
          ) : needsApproval ? (
            <Button className="w-full" size="lg" onClick={approve} disabled={isApproving}>
              {isApproving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Approve {tokenIn.symbol}
            </Button>
          ) : (
            <Button className="w-full" size="lg" onClick={handleSwap} disabled={isSwapping || isConfirming || amountOut === 0n}>
              {(isSwapping || isConfirming) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Swap
            </Button>
          )}
        </CardContent>
      </Card>

      <TokenSelect
        open={showTokenSelect !== null}
        onClose={() => setShowTokenSelect(null)}
        onSelect={token => {
          if (showTokenSelect === 'in') setTokenIn(token);
          else setTokenOut(token);
        }}
        excludeAddress={showTokenSelect === 'in' ? tokenOut?.address : tokenIn?.address}
      />
    </>
  );
}
