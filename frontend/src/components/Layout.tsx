import { Link, useLocation } from 'react-router-dom';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { ArrowLeftRight, Droplets, LayoutGrid, Coins, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { path: '/swap', label: 'Swap', icon: ArrowLeftRight },
  { path: '/pool', label: 'Pool', icon: Droplets },
  { path: '/positions', label: 'Positions', icon: LayoutGrid },
  { path: '/faucet', label: 'Faucet', icon: Coins },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-background">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute -bottom-40 left-[-120px] h-[520px] w-[520px] rounded-full bg-indigo-500/10 blur-[120px]" />
        <div className="absolute -bottom-56 right-[-160px] h-[620px] w-[620px] rounded-full bg-fuchsia-500/10 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,theme(colors.white/6),transparent_55%)]" />
      </div>
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg">
                <BrandMark className="h-8 w-8" />
              </div>
              <span className="text-lg font-bold text-foreground">ArbDEX</span>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {NAV_ITEMS.map(item => {
                const isActive = location.pathname === item.path || (item.path === '/swap' && location.pathname === '/');
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute inset-0 rounded-lg bg-accent/70 ring-1 ring-border/60"
                        style={{ zIndex: -1 }}
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Arbitrum Sepolia
            </div>
            <ConnectButton.Custom>
              {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
                const ready = mounted;
                const connected = ready && account && chain;

                if (!ready) {
                  return (
                    <Button variant="outline" size="sm" disabled className="opacity-0">
                      Connect
                    </Button>
                  );
                }

                if (!connected) {
                  return (
                    <Button size="sm" onClick={openConnectModal}>
                      Connect Wallet
                    </Button>
                  );
                }

                return (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={openChainModal}
                      className="hidden sm:inline-flex"
                      title="Network"
                    >
                      {chain?.name ?? 'Network'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={openAccountModal} title="Wallet">
                      {account?.displayName ?? 'Account'}
                    </Button>
                  </div>
                );
              }}
            </ConnectButton.Custom>
            <Link
              to="/settings"
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </div>
        {/* Mobile nav */}
        <div className="flex items-center justify-around border-t border-border/40 px-2 py-1 md:hidden">
          {NAV_ITEMS.map(item => {
            const isActive = location.pathname === item.path || (item.path === '/swap' && location.pathname === '/');
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8">
        <div className="flex-1">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            {children}
          </motion.div>
        </div>
        <footer className="mt-10 border-t border-border/40 py-6 text-xs text-muted-foreground">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span className="font-medium text-foreground/80">ArbDEX</span>
              <span className="hidden sm:inline">·</span>
              <span>Testnet MVP on Arbitrum Sepolia</span>
            </div>
            <div className="flex items-center gap-4">
              <a
                className="hover:text-foreground transition-colors"
                href="https://sepolia.arbiscan.io"
                target="_blank"
                rel="noreferrer"
              >
                Arbiscan
              </a>
              <a
                className="hover:text-foreground transition-colors"
                href="https://arbitrum.io"
                target="_blank"
                rel="noreferrer"
              >
                Arbitrum
              </a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
