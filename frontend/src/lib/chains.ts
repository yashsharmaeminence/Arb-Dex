import { defineChain } from 'viem';

export const arbitrumSepolia = defineChain({
  id: 421614,
  name: 'Arbitrum Sepolia',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://sepolia-rollup.arbitrum.io/rpc'] },
  },
  blockExplorers: {
    default: { name: 'Arbiscan', url: 'https://sepolia.arbiscan.io' },
  },
  testnet: true,
});

export const EXPLORER_URL = 'https://sepolia.arbiscan.io';

export function getTxUrl(hash: string) {
  return `${EXPLORER_URL}/tx/${hash}`;
}

export function getAddressUrl(address: string) {
  return `${EXPLORER_URL}/address/${address}`;
}

export function getTokenUrl(address: string, tokenId: string | bigint) {
  return `${EXPLORER_URL}/token/${address}?a=${tokenId.toString()}`;
}
