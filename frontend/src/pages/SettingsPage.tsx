import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useSettings } from '@/hooks/useSettings';
import { Settings } from 'lucide-react';

const SLIPPAGE_PRESETS = [0.1, 0.5, 1.0];

export default function SettingsPage() {
  const { settings, updateSlippage, updateDeadline } = useSettings();

  return (
    <div className="flex flex-1 items-start justify-center pt-8 md:pt-16">
      <Card className="mx-auto w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" /> Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Slippage Tolerance</Label>
            <div className="flex items-center gap-2">
              {SLIPPAGE_PRESETS.map(v => (
                <Button
                  key={v}
                  variant={settings.slippage === v ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => updateSlippage(v)}
                >
                  {v}%
                </Button>
              ))}
              <div className="relative flex-1">
                <Input
                  type="number"
                  step="0.1"
                  min="0.01"
                  max="50"
                  value={settings.slippage}
                  onChange={e => updateSlippage(Number(e.target.value))}
                  className="pr-6 text-right"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium">Transaction Deadline</Label>
            <div className="relative w-32">
              <Input
                type="number"
                min="1"
                max="60"
                value={settings.deadline}
                onChange={e => updateDeadline(Number(e.target.value))}
                className="pr-12 text-right"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">min</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
