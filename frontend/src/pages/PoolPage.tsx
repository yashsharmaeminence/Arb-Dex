import { useMemo, useState } from 'react';
import { useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AmountInput } from '@/components/AmountInput';
import { TokenSelect } from '@/components/TokenSelect';
import { FeeSelector } from '@/components/FeeSelector';
import { useBalances } from '@/hooks/useBalances';
import { useAllowance } from '@/hooks/useAllowance';
import { usePoolState } from '@/hooks/usePoolState';
import { CONTRACTS, sortTokens, type TokenInfo, type FeeTier } from '@/lib/addresses';
import { positionManagerAbi } from '@/lib/abis/positionManager';
import { parseTokenAmount, formatTokenAmount } from '@/lib/utils/format';
import { priceToSqrtPriceX96, nearestUsableTick, getTickSpacing, MIN_TICK, MAX_TICK, sqrtPriceX96ToPrice, tickToPrice } from '@/lib/utils/tick';
import { getTxUrl } from '@/lib/chains';
import { toast } from 'sonner';
import { Loader2, Plus } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useSettings } from '@/hooks/useSettings';
import { useWriteContractWithFees } from '@/hooks/useWriteContractWithFees';
import { Slider } from '@/components/ui/slider';

function clampSlippageBps(slippagePct: number) {
  if (!Number.isFinite(slippagePct) || slippagePct <= 0) return 0;
  // Keep UX safe: 50% max.
  const capped = Math.min(slippagePct, 50);
  return Math.round(capped * 100); // 1 bps = 0.01%
}

function applySlippageMin(amount: bigint, slippageBps: number) {
  const bps = BigInt(Math.max(0, Math.min(10_000, slippageBps)));
  return (amount * (10_000n - bps)) / 10_000n;
}

export default function PoolPage() {
  const { address, isConnected } = useAccount();
  const { balances, isLoading: isBalanceLoading, refetch: refetchBalances } = useBalances(address);
  const { settings } = useSettings();

  const [tokenA, setTokenA] = useState<TokenInfo | null>(null);
  const [tokenB, setTokenB] = useState<TokenInfo | null>(null);
  const [fee, setFee] = useState<FeeTier>(3000);
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [initPrice, setInitPrice] = useState('');
  const [fullRange, setFullRange] = useState(true);
  // Two-thumb slider around current tick: [lower, upper] in 0..1000 space (500 is centered).
  const [range, setRange] = useState<[number, number]>([450, 550]);
  const [showTokenSelect, setShowTokenSelect] = useState<'a' | 'b' | null>(null);

  const { poolExists, sqrtPriceX96, tick: currentTick, isLoading: isPoolLoading } = usePoolState(tokenA?.address, tokenB?.address, fee);

  const [sorted0, sorted1] = tokenA && tokenB ? sortTokens(tokenA.address, tokenB.address) : [undefined, undefined];
  const isToken0A = sorted0 === tokenA?.address;
  const token0 = isToken0A ? tokenA : tokenB;
  const token1 = isToken0A ? tokenB : tokenA;

  const { allowance: allowanceA, approve: approveA, isApproving: isApprovingA } = useAllowance(tokenA?.address, address, CONTRACTS.positionManager);
  const { allowance: allowanceB, approve: approveB, isApproving: isApprovingB } = useAllowance(tokenB?.address, address, CONTRACTS.positionManager);

  const parsedAmountA = tokenA ? parseTokenAmount(amountA, tokenA.decimals) : 0n;
  const parsedAmountB = tokenB ? parseTokenAmount(amountB, tokenB.decimals) : 0n;

  const needsApprovalA = parsedAmountA > 0n && allowanceA < parsedAmountA;
  const needsApprovalB = parsedAmountB > 0n && allowanceB < parsedAmountB;

  const balA = tokenA ? (balances[tokenA.address.toLowerCase()] ?? 0n) : 0n;
  const balB = tokenB ? (balances[tokenB.address.toLowerCase()] ?? 0n) : 0n;

  const { writeContractAsync: initPoolAsync, isPending: isInitializing, data: initHash } = useWriteContractWithFees();
  const { writeContractAsync: mintPositionAsync, isPending: isMinting, data: mintHash } = useWriteContractWithFees();
  const { isLoading: isInitConfirming } = useWaitForTransactionReceipt({ hash: initHash });
  const { isLoading: isMintConfirming } = useWaitForTransactionReceipt({ hash: mintHash });

  const tickSpacing = useMemo(() => getTickSpacing(fee), [fee]);

  const derivedTicks = useMemo(() => {
    if (fullRange) {
      return {
        tickLower: nearestUsableTick(MIN_TICK, tickSpacing),
        tickUpper: nearestUsableTick(MAX_TICK, tickSpacing),
      };
    }

    if (!poolExists || currentTick == null) return null;

    const [a, b] = range;
    const lowerRaw = Math.min(a, b);
    const upperRaw = Math.max(a, b);

    // Map slider 0..1000 => tick offset around current tick in multiples of tickSpacing.
    const lowerOffsetSteps = Math.round(lowerRaw - 500);
    const upperOffsetSteps = Math.round(upperRaw - 500);
    let tickLower = nearestUsableTick(currentTick + lowerOffsetSteps * tickSpacing, tickSpacing);
    let tickUpper = nearestUsableTick(currentTick + upperOffsetSteps * tickSpacing, tickSpacing);

    // Clamp to bounds.
    tickLower = Math.max(tickLower, nearestUsableTick(MIN_TICK, tickSpacing));
    tickUpper = Math.min(tickUpper, nearestUsableTick(MAX_TICK, tickSpacing));

    // Ensure strictly ordered by at least 1 spacing.
    if (tickLower >= tickUpper) {
      tickUpper = tickLower + tickSpacing;
    }

    return { tickLower, tickUpper };
  }, [currentTick, fullRange, poolExists, range, tickSpacing]);

  const derivedPrices = useMemo(() => {
    if (!derivedTicks || !token0 || !token1) return null;
    const minP = tickToPrice(derivedTicks.tickLower, token0.decimals, token1.decimals);
    const maxP = tickToPrice(derivedTicks.tickUpper, token0.decimals, token1.decimals);
    return { minP, maxP };
  }, [derivedTicks, token0, token1]);

  const handleInitPool = () => {
    if (!token0 || !token1 || !initPrice) return;
    const sqrtPrice = priceToSqrtPriceX96(Number(initPrice), token0.decimals, token1.decimals);
    initPoolAsync({
      address: CONTRACTS.positionManager,
      abi: positionManagerAbi,
      functionName: 'createAndInitializePoolIfNecessary',
      args: [token0.address, token1.address, fee, sqrtPrice],
    } as any)
      .then((hash) => {
        toast.success('Pool initialized!', {
          action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') },
        });
      })
      .catch((err: any) => toast.error('Init failed', { description: String(err?.message ?? err).slice(0, 120) }));
  };

  const handleMint = () => {
    if (!token0 || !token1 || !address) return;
    if (!poolExists) {
      toast.error('Pool not initialized', { description: 'Initialize the pool first, then add liquidity.' });
      return;
    }
    if (!derivedTicks) {
      toast.error('Range unavailable', { description: 'Wait for the pool price, then set your range.' });
      return;
    }
    const { tickLower, tickUpper } = derivedTicks;

    const amount0 = isToken0A ? parsedAmountA : parsedAmountB;
    const amount1 = isToken0A ? parsedAmountB : parsedAmountA;
    const slippageBps = clampSlippageBps(settings.slippage);
    const amount0Min = applySlippageMin(amount0, slippageBps);
    const amount1Min = applySlippageMin(amount1, slippageBps);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + settings.deadline * 60);

    mintPositionAsync({
      address: CONTRACTS.positionManager,
      abi: positionManagerAbi,
      functionName: 'mint',
      args: [{
        token0: token0.address,
        token1: token1.address,
        fee,
        tickLower,
        tickUpper,
        amount0Desired: amount0,
        amount1Desired: amount1,
        amount0Min,
        amount1Min,
        recipient: address,
        deadline,
      }],
    } as any)
      .then((hash) => {
        toast.success('Position minted!', {
          action: { label: 'View', onClick: () => window.open(getTxUrl(hash), '_blank') },
        });
        setAmountA('');
        setAmountB('');
        setTimeout(() => refetchBalances(), 3000);
      })
      .catch((err: any) => toast.error('Mint failed', { description: String(err?.message ?? err).slice(0, 120) }));
  };

  const currentPrice = sqrtPriceX96 && token0 && token1
    ? sqrtPriceX96ToPrice(sqrtPriceX96, token0.decimals, token1.decimals)
    : null;

  return (
    <div className="flex flex-1 items-start justify-center pt-8 md:pt-16">
      <Card className="mx-auto w-full max-w-lg border-border/50 bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Plus className="h-5 w-5" /> Add Liquidity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Select pair</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="justify-start" onClick={() => setShowTokenSelect('a')}>
                {tokenA ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: tokenA.logoColor }} />
                    {tokenA.symbol}
                  </span>
                ) : 'Token A'}
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => setShowTokenSelect('b')}>
                {tokenB ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: tokenB.logoColor }} />
                    {tokenB.symbol}
                  </span>
                ) : 'Token B'}
              </Button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">Fee tier</p>
            <FeeSelector value={fee} onChange={setFee} />
          </div>

          {tokenA && tokenB && !poolExists && !isPoolLoading && (
            <div className="rounded-lg border border-border bg-accent/30 p-4 space-y-3">
              <p className="text-sm font-medium text-foreground">Pool does not exist. Initialize it:</p>
              <div>
                <Label className="text-xs text-muted-foreground">
                  Initial price ({token1?.symbol} per {token0?.symbol})
                </Label>
                <Input
                  placeholder="1.0"
                  value={initPrice}
                  onChange={e => setInitPrice(e.target.value.replace(/[^0-9.]/g, ''))}
                />
              </div>
              <Button className="w-full" onClick={handleInitPool} disabled={isInitializing || isInitConfirming || !initPrice}>
                {(isInitializing || isInitConfirming) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Initialize Pool
              </Button>
            </div>
          )}

          {poolExists && currentPrice !== null && (
            <div className="rounded-lg bg-accent/50 p-3">
              <p className="text-xs text-muted-foreground">
                Current price: <span className="font-medium text-foreground">{currentPrice.toPrecision(6)}</span> {token1?.symbol} per {token0?.symbol}
              </p>
            </div>
          )}

          {tokenA && tokenB && (
            <>
              <div className="flex items-center gap-2">
                <Switch checked={fullRange} onCheckedChange={setFullRange} id="full-range" />
                <Label htmlFor="full-range" className="text-sm">Full range</Label>
              </div>

              {!fullRange && (
                <div className="rounded-lg border border-border/60 bg-card/40 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">Price range</p>
                      <p className="text-xs text-muted-foreground">Slide to choose your active range around the current price.</p>
                    </div>
                    {derivedPrices ? (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Min / Max</p>
                        <p className="text-sm font-medium text-foreground">
                          {derivedPrices.minP.toPrecision(6)} — {derivedPrices.maxP.toPrecision(6)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Waiting for pool price…</p>
                    )}
                  </div>

                  <Slider
                    value={[range[0], range[1]]}
                    min={0}
                    max={1000}
                    step={1}
                    disabled={!poolExists || currentTick == null}
                    onValueChange={(v) => {
                      const a = Math.max(0, Math.min(1000, v[0] ?? 450));
                      const b = Math.max(0, Math.min(1000, v[1] ?? 550));
                      setRange([a, b]);
                    }}
                  />

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Narrow</span>
                    <span>Wide</span>
                  </div>
                </div>
              )}

              <AmountInput
                label={`${tokenA.symbol} amount`}
                token={tokenA}
                amount={amountA}
                onAmountChange={setAmountA}
                balance={balA}
                isBalanceLoading={isBalanceLoading}
                onTokenClick={() => setShowTokenSelect('a')}
              />

              <AmountInput
                label={`${tokenB.symbol} amount`}
                token={tokenB}
                amount={amountB}
                onAmountChange={setAmountB}
                balance={balB}
                isBalanceLoading={isBalanceLoading}
                onTokenClick={() => setShowTokenSelect('b')}
              />

              {!isConnected ? (
                <Button className="w-full" size="lg" disabled>Connect Wallet</Button>
              ) : !poolExists ? (
                <Button className="w-full" size="lg" disabled>
                  Initialize pool to add liquidity
                </Button>
              ) : needsApprovalA ? (
                <Button className="w-full" size="lg" onClick={approveA} disabled={isApprovingA}>
                  {isApprovingA && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Approve {tokenA.symbol}
                </Button>
              ) : needsApprovalB ? (
                <Button className="w-full" size="lg" onClick={approveB} disabled={isApprovingB}>
                  {isApprovingB && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Approve {tokenB.symbol}
                </Button>
              ) : (
                <Button className="w-full" size="lg" onClick={handleMint} disabled={isMinting || isMintConfirming || (parsedAmountA === 0n && parsedAmountB === 0n)}>
                  {(isMinting || isMintConfirming) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Add Liquidity
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <TokenSelect
        open={showTokenSelect !== null}
        onClose={() => setShowTokenSelect(null)}
        onSelect={token => {
          if (showTokenSelect === 'a') setTokenA(token);
          else setTokenB(token);
        }}
        excludeAddress={showTokenSelect === 'a' ? tokenB?.address : tokenA?.address}
      />
    </div>
  );
}
