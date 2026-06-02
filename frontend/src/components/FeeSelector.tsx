import { cn } from '@/lib/utils';
import { FEE_TIERS, type FeeTier } from '@/lib/addresses';

interface Props {
  value: FeeTier;
  onChange: (fee: FeeTier) => void;
}

export function FeeSelector({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {FEE_TIERS.map(tier => (
        <button
          key={tier.value}
          onClick={() => onChange(tier.value as FeeTier)}
          className={cn(
            'rounded-lg border p-3 text-center transition-all',
            value === tier.value
              ? 'border-primary bg-primary/10 text-foreground'
              : 'border-border text-muted-foreground hover:border-primary/50',
          )}
        >
          <div className="text-sm font-semibold">{tier.label}</div>
          <div className="text-xs text-muted-foreground">{tier.description}</div>
        </button>
      ))}
    </div>
  );
}
