import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { arbitrumSepolia } from './chains';

export const wagmiConfig = getDefaultConfig({
  appName: 'ArbDEX',
  projectId: 'demo-project-id', // WalletConnect project ID placeholder
  chains: [arbitrumSepolia],
  ssr: false,
});
