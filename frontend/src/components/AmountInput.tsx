import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { type TokenInfo } from '@/lib/addresses';
import { formatTokenAmount } from '@/lib/utils/format';
import { ChevronDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  label: string;
  token: TokenInfo | null;
  amount: string;
  onAmountChange?: (value: string) => void;
  balance: bigint;
  isBalanceLoading?: boolean;
  onTokenClick: () => void;
  readOnly?: boolean;
  isQuoteLoading?: boolean;
}

export function AmountInput({
  label, token, amount, onAmountChange, balance,
  isBalanceLoading, onTokenClick, readOnly, isQuoteLoading,
}: Props) {
  return (
    <div className="rounded-xl border border-border bg-accent/30 p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {token && (
          <span className="text-xs text-muted-foreground">
            Balance:{' '}
            {isBalanceLoading ? (
              <Skeleton className="inline-block h-3 w-12" />
            ) : (
              formatTokenAmount(balance, token.decimals, 4)
            )}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {isQuoteLoading ? (
          <Skeleton className="h-10 flex-1" />
        ) : (
          <Input
            type="text"
            inputMode="decimal"
            placeholder="0.0"
            value={amount}
            onChange={e => {
              const val = e.target.value.replace(/[^0-9.]/g, '');
              if (val.split('.').length <= 2) onAmountChange?.(val);
            }}
            readOnly={readOnly}
            className="flex-1 border-0 bg-transparent text-2xl font-semibold shadow-none focus-visible:ring-0"
          />
        )}
        <div className="flex items-center gap-1">
          {token && !readOnly && balance > 0n && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-primary"
              onClick={() => onAmountChange?.(formatTokenAmount(balance, token.decimals, token.decimals))}
            >
              MAX
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onTokenClick}
            className="flex items-center gap-2 rounded-full px-3"
          >
            {token ? (
              <>
                <div
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: token.logoColor }}
                >
                  {token.symbol.slice(0, 2)}
                </div>
                <span className="font-medium">{token.symbol}</span>
              </>
            ) : (
              <span>Select</span>
            )}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
