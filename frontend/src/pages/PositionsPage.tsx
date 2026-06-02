import { useMemo, useState } from 'react';
import { useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { usePositions, type PositionData } from '@/hooks/usePositions';
import { CONTRACTS } from '@/lib/addresses';
import { positionManagerAbi } from '@/lib/abis/positionManager';
import { MAX_TICK, MIN_TICK, getTickSpacing, nearestUsableTick, tickToPrice } from '@/lib/utils/tick';
import { getTxUrl, getAddressUrl } from '@/lib/chains';
import { toast } from 'sonner';
import { ExternalLink, Loader2, LayoutGrid, Settings2, TrendingUp, TrendingDown, Flame } from 'lucide-react';
import { maxUint128 } from 'viem';
import { useWriteContractWithFees } from '@/hooks/useWriteContractWithFees';
import { formatCompactBigint, formatPrice, formatTokenAmount } from '@/lib/utils/format';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { AmountInput } from '@/components/AmountInput';
import { useBalances } from '@/hooks/useBalances';
import { useAllowance } from '@/hooks/useAllowance';
import { useSettings } from '@/hooks/useSettings';
import { parseTokenAmount } from '@/lib/utils/format';

function clampSlippageBps(slippagePct: number) {
  if (!Number.isFinite(slippagePct) || slippagePct <= 0) return 0;
  const capped = Math.min(slippagePct, 50);
  return Math.round(capped * 100);
}

function applySlippageMin(amount: bigint, slippageBps: number) {
  const bps = BigInt(Math.max(0, Math.min(10_000, slippageBps)));
  return (amount * (10_000n - bps)) / 10_000n;
}

function PositionManageDialog({ pos, onAfterWrite }: { pos: PositionData; onAfterWrite: () => void }) {
  const { address } = useAccount();
  const { settings } = useSettings();
  const { balances, isLoading: isBalanceLoading, refetch: refetchBalances } = useBalances(address);

  const token0 = pos.token0Info;
  const token1 = pos.token1Info;

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [amount0, setAmount0] = useState('');
  const [amount1, setAmount1] = useState('');
  const [removePct, setRemovePct] = useState(25);

  const { allowance: allowance0, approve: approve0, isApproving: isApproving0 } = useAllowance(token0?.address, address, CONTRACTS.positionManager);
  const { allowance: allowance1, approve: approve1, isApproving: isApproving1 } = useAllowance(token1?.address, address, CONTRACTS.positionManager);

  const desired0 = token0 ? parseTokenAmount(amount0, token0.decimals) : 0n;
  const desired1 = token1 ? parseTokenAmount(amount1, token1.decimals) : 0n;

  const needsApproval0 = desired0 > 0n && allowance0 < desired0;
  const needsApproval1 = desired1 > 0n && allowance1 < desired1;

  const bal0 = token0 ? (balances[token0.address.toLowerCase()] ?? 0n) : 0n;
  const bal1 = token1 ? (balances[token1.address.toLowerCase()] ?? 0n) : 0n;

  const { writeContractAsync, isPending, data: txHash } = useWriteContractWithFees();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const deadline = useMemo(
    () => BigInt(Math.floor(Date.now() / 1000) + settings.deadline * 60),
    // only recompute when dialog opened or settings change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, settings.deadline],
  );

  const slippageBps = clampSlippageBps(settings.slippage);

  const canBurn = pos.liquidity === 0n && pos.tokensOwed0 === 0n && pos.tokensOwed1 === 0n;

  const handleIncrease = async () => {
    if (!address || !token0 || !token1) return;
    if (desired0 === 0n && desired1 === 0n) return;

    const min0 = applySlippageMin(desired0, slippageBps);
    const min1 = applySlippageMin(desired1, slippageBps);

    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.positionManager,
        abi: positionManagerAbi,
        functionName: 'increaseLiquidity',
        args: [{
          tokenId: pos.tokenId,
          amount0Desired: desired0,
          amount1Desired: desired1,
          amount0Min: min0,
          amount1Min: min1,
          deadline,
        }],
      } as any);
      toast.success('Liquidity added', { action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') } });
      setAmount0('');
      setAmount1('');
      setTimeout(() => refetchBalances(), 2500);
      onAfterWrite();
    } catch (err: any) {
      toast.error('Add liquidity failed', { description: String(err?.message ?? err).slice(0, 140) });
    }
  };

  const handleDecrease = async () => {
    if (!address) return;
    if (pos.liquidity === 0n) return;

    const pct = Math.max(0, Math.min(100, removePct));
    const liqToRemove = (pos.liquidity * BigInt(pct)) / 100n;
    if (liqToRemove <= 0n) return;

    // We don't attempt to compute expected amounts client-side without the full SDK math;
    // apply slippage by allowing any amount >= 0 with a deadline.
    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.positionManager,
        abi: positionManagerAbi,
        functionName: 'decreaseLiquidity',
        args: [{
          tokenId: pos.tokenId,
          liquidity: liqToRemove,
          amount0Min: 0n,
          amount1Min: 0n,
          deadline,
        }],
      } as any);
      toast.success('Liquidity removed (pending collect)', { action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') } });
      onAfterWrite();
    } catch (err: any) {
      toast.error('Remove liquidity failed', { description: String(err?.message ?? err).slice(0, 140) });
    }
  };

  const handleBurn = async () => {
    if (!address) return;
    if (!canBurn) {
      toast.error('Cannot burn yet', { description: 'Remove liquidity and collect fees first.' });
      return;
    }
    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.positionManager,
        abi: positionManagerAbi,
        functionName: 'burn',
        args: [pos.tokenId],
      } as any);
      toast.success('Position burned', { action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') } });
      onAfterWrite();
      setOpen(false);
    } catch (err: any) {
      toast.error('Burn failed', { description: String(err?.message ?? err).slice(0, 140) });
    }
  };

  const busy = isPending || isConfirming;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex-1">
          <Settings2 className="mr-2 h-3.5 w-3.5" />
          Manage
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Manage position #{pos.tokenId.toString()}</DialogTitle>
          <DialogDescription>
            {token0?.symbol ?? 'Token0'}/{token1?.symbol ?? 'Token1'} · {pos.fee / 10000}% fee
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={mode === 'add' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMode('add')}
            className="flex-1"
          >
            <TrendingUp className="mr-2 h-4 w-4" />
            Add
          </Button>
          <Button
            type="button"
            variant={mode === 'remove' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMode('remove')}
            className="flex-1"
          >
            <TrendingDown className="mr-2 h-4 w-4" />
            Remove
          </Button>
        </div>

        {mode === 'add' ? (
          <div className="space-y-3">
            {!token0 || !token1 ? (
              <Card className="border-border/50 bg-card/50 p-4">
                <p className="text-sm text-muted-foreground">Unknown tokens for this position (not in token list).</p>
              </Card>
            ) : (
              <>
                <AmountInput
                  label={`${token0.symbol} amount`}
                  token={token0}
                  amount={amount0}
                  onAmountChange={setAmount0}
                  balance={bal0}
                  isBalanceLoading={isBalanceLoading}
                />
                <AmountInput
                  label={`${token1.symbol} amount`}
                  token={token1}
                  amount={amount1}
                  onAmountChange={setAmount1}
                  balance={bal1}
                  isBalanceLoading={isBalanceLoading}
                />
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-border/60 bg-card/40 p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Remove liquidity</span>
                <span className="font-medium text-foreground">{removePct}%</span>
              </div>
              <Slider
                value={[removePct]}
                min={0}
                max={100}
                step={1}
                onValueChange={(v) => setRemovePct(v[0] ?? 0)}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                After removing, you usually need to <span className="text-foreground">Collect Fees</span> to withdraw tokens to your wallet.
              </p>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {mode === 'add' ? (
            !address ? (
              <Button disabled className="w-full">Connect wallet</Button>
            ) : needsApproval0 ? (
              <Button onClick={approve0} disabled={isApproving0} className="w-full">
                {isApproving0 && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Approve {token0?.symbol ?? 'Token0'}
              </Button>
            ) : needsApproval1 ? (
              <Button onClick={approve1} disabled={isApproving1} className="w-full">
                {isApproving1 && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Approve {token1?.symbol ?? 'Token1'}
              </Button>
            ) : (
              <Button onClick={handleIncrease} disabled={busy || (!token0 || !token1) || (desired0 === 0n && desired1 === 0n)} className="w-full">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add liquidity
              </Button>
            )
          ) : (
            <Button onClick={handleDecrease} disabled={busy || pos.liquidity === 0n || removePct === 0} className="w-full">
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Remove liquidity
            </Button>
          )}

          <Button
            variant="destructive"
            onClick={handleBurn}
            disabled={busy || !canBurn}
            className="w-full sm:w-auto"
            title={canBurn ? 'Burn NFT' : 'Remove liquidity and collect first'}
          >
            <Flame className="mr-2 h-4 w-4" />
            Burn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PositionCard({ pos, onAfterWrite }: { pos: PositionData; onAfterWrite: () => void }) {
  const { address } = useAccount();
  const { writeContractAsync, isPending, data: txHash } = useWriteContractWithFees();
  const { isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash });

  const priceLower = pos.token0Info && pos.token1Info
    ? tickToPrice(pos.tickLower, pos.token0Info.decimals, pos.token1Info.decimals)
    : 0;
  const priceUpper = pos.token0Info && pos.token1Info
    ? tickToPrice(pos.tickUpper, pos.token0Info.decimals, pos.token1Info.decimals)
    : 0;

  const sym0 = pos.token0Info?.symbol ?? '???';
  const sym1 = pos.token1Info?.symbol ?? '???';
  const feeLabel = `${pos.fee / 10000}%`;
  const inRange = pos.liquidity > 0n;
  const tickSpacing = getTickSpacing(pos.fee);
  const fullRangeLower = nearestUsableTick(MIN_TICK, tickSpacing);
  const fullRangeUpper = nearestUsableTick(MAX_TICK, tickSpacing);
  const isFullRange = pos.tickLower <= fullRangeLower && pos.tickUpper >= fullRangeUpper;

  const handleCollect = () => {
    if (!address) return;
    writeContractAsync({
      address: CONTRACTS.positionManager,
      abi: positionManagerAbi,
      functionName: 'collect',
      args: [{
        tokenId: pos.tokenId,
        recipient: address,
        amount0Max: maxUint128,
        amount1Max: maxUint128,
      }],
    } as any)
      .then((hash) => {
        toast.success('Fees collected!', {
          action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') },
        });
        onAfterWrite();
      })
      .catch((err: any) => toast.error('Collect failed', { description: String(err?.message ?? err).slice(0, 120) }));
  };

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur transition-colors hover:bg-card/60">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{sym0}/{sym1}</span>
            <Badge variant="secondary" className="text-xs">{feeLabel}</Badge>
          </div>
          <Badge variant={inRange ? 'default' : 'destructive'} className="text-xs">
            {inRange ? 'Active' : 'Closed'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Token ID</span>
          <span className="text-right font-mono text-foreground">#{pos.tokenId.toString()}</span>
          <span>Range</span>
          <span className="text-right text-foreground">
            {isFullRange
              ? 'Full range'
              : `${formatPrice(priceLower, { maxDecimals: 6 })} — ${formatPrice(priceUpper, { maxDecimals: 6 })}`}
          </span>
          <span>Liquidity (L)</span>
          <span
            className="text-right font-mono text-foreground"
            title={pos.liquidity.toString()}
          >
            {formatCompactBigint(pos.liquidity)}
          </span>
          <span>Fees owed</span>
          <span className="text-right text-foreground">
            {pos.token0Info && pos.token1Info
              ? `${formatTokenAmount(pos.tokensOwed0, pos.token0Info.decimals, 6)} ${sym0} / ${formatTokenAmount(pos.tokensOwed1, pos.token1Info.decimals, 6)} ${sym1}`
              : '—'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline" size="sm" className="flex-1"
            onClick={handleCollect} disabled={isPending || isConfirming}
          >
            {(isPending || isConfirming) && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
            Collect Fees
          </Button>
          <PositionManageDialog pos={pos} onAfterWrite={onAfterWrite} />
          <Button variant="ghost" size="sm" asChild>
            <a href={getAddressUrl(CONTRACTS.positionManager)} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3 w-3" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PositionsPage() {
  const { address, isConnected } = useAccount();
  const { positions, isLoading, refetch } = usePositions(address);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-border/60 bg-card/50 p-2 backdrop-blur">
            <LayoutGrid className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold leading-tight text-foreground">Your Positions</h1>
            <p className="text-sm text-muted-foreground">Manage liquidity and collect fees.</p>
          </div>
        </div>
        <Badge variant="secondary" className="h-7">{positions.length} total</Badge>
      </div>

      {!isConnected ? (
        <Card className="border-border/50 bg-card/50 p-8 text-center">
          <p className="text-muted-foreground">Connect your wallet to view positions</p>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      ) : positions.length === 0 ? (
        <Card className="border-border/50 bg-card/50 p-8 text-center">
          <p className="text-muted-foreground">No positions found. Add liquidity to get started.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {positions.map(pos => (
            <PositionCard key={pos.tokenId.toString()} pos={pos} onAfterWrite={refetch} />
          ))}
        </div>
      )}
    </div>
  );
}
