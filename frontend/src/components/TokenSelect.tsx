import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { TOKENS, type TokenInfo } from '@/lib/addresses';
import { useBalances } from '@/hooks/useBalances';
import { useAccount } from 'wagmi';
import { formatTokenAmount } from '@/lib/utils/format';
import { Search, Star } from 'lucide-react';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (token: TokenInfo) => void;
  excludeAddress?: string;
}

export function TokenSelect({ open, onClose, onSelect, excludeAddress }: Props) {
  const [search, setSearch] = useState('');
  const { address } = useAccount();
  const { balances } = useBalances(address);
  const { settings, toggleFavorite } = useSettings();

  const filtered = TOKENS
    .filter(t => t.address.toLowerCase() !== excludeAddress?.toLowerCase())
    .filter(t =>
      t.symbol.toLowerCase().includes(search.toLowerCase()) ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.address.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const aFav = settings.favoriteTokens.includes(a.address);
      const bFav = settings.favoriteTokens.includes(b.address);
      if (aFav !== bFav) return aFav ? -1 : 1;
      const aBalance = balances[a.address.toLowerCase()] ?? 0n;
      const bBalance = balances[b.address.toLowerCase()] ?? 0n;
      if (aBalance > 0n && bBalance === 0n) return -1;
      if (aBalance === 0n && bBalance > 0n) return 1;
      return 0;
    });

  return (
    <Dialog open={open} onOpenChange={() => { onClose(); setSearch(''); }}>
      <DialogContent className="max-w-md gap-0 p-0">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle>Select a token</DialogTitle>
        </DialogHeader>
        <div className="relative px-4 pb-3">
          <Search className="absolute left-7 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or address"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="max-h-80 overflow-y-auto border-t border-border">
          {filtered.map(token => {
            const balance = balances[token.address.toLowerCase()] ?? 0n;
            const isFav = settings.favoriteTokens.includes(token.address);
            return (
              <button
                key={token.address}
                onClick={() => { onSelect(token); onClose(); setSearch(''); }}
                className="flex w-full items-center gap-3 px-4 py-3 transition-colors hover:bg-accent"
              >
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: token.logoColor }}
                >
                  {token.symbol.slice(0, 2)}
                </div>
                <div className="flex-1 text-left">
                  <div className="text-sm font-medium text-foreground">{token.symbol}</div>
                  <div className="text-xs text-muted-foreground">{token.name}</div>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); toggleFavorite(token.address); }}
                  className="p-1"
                >
                  <Star className={cn('h-3.5 w-3.5', isFav ? 'fill-yellow-500 text-yellow-500' : 'text-muted-foreground')} />
                </button>
                {balance > 0n && (
                  <div className="text-sm text-muted-foreground">
                    {formatTokenAmount(balance, token.decimals, 4)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
