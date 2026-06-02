export const CONTRACTS = {
  factory: '0xEdfBae750B750421319eBcf6CF7c0ed4262EA774' as const,
  positionManager: '0x3e6d0a5E09A521Ba523Ca978DD24bc72d2AAC7cD' as const,
  swapRouter: '0xf0087afC96F8C21a1c877C521Fb3041f2E98C2c0' as const,
  quoterV2: '0xe3eA1Ba92435ce128aA890aABE9B2AF4FBc85E89' as const,
  weth9: '0x018510726f144DB84130c4Dda59D6D49AA5E177d' as const,
  multicall2: '0x3E5d68a43465DBCcFcBf64116750C189f6161C8F' as const,
  interfaceMulticall: '0xB3656d7492eC0492AD790e6dB85f5746ad9FB521' as const,
} as const;

export interface TokenInfo {
  address: `0x${string}`;
  symbol: string;
  name: string;
  decimals: number;
  logoColor: string; // for placeholder icons
}

export const TOKENS: TokenInfo[] = [
  { address: '0x018510726f144DB84130c4Dda59D6D49AA5E177d', symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, logoColor: '#627EEA' },
  { address: '0xbD3CADf2eF5Bc51F814EbD67AB8d489143492Dfb', symbol: 'BNB', name: 'BNB Token', decimals: 18, logoColor: '#F3BA2F' },
  { address: '0xC22308CE4425647548e71834209F7e12582bf93e', symbol: 'METALAMP', name: 'Metalamp Token', decimals: 18, logoColor: '#8B5CF6' },
  { address: '0x1bd67aFB086232c56ADFb3E4e976B319aA409031', symbol: 'SHIBA', name: 'Shiba Token', decimals: 18, logoColor: '#E45826' },
  { address: '0xe4d2e2c444b96829379Bf2f2cBEEFe3782fAB853', symbol: 'USDC', name: 'USD Coin', decimals: 6, logoColor: '#2775CA' },
  { address: '0x90f4036eBB4ADE0378902107a84D625bf1675645', symbol: 'USDT', name: 'Tether USD', decimals: 6, logoColor: '#50AF95' },
  { address: '0xf97A9030b60AE7785eBf96B55785B4C0aF0F5c19', symbol: 'WBTC', name: 'Wrapped Bitcoin', decimals: 8, logoColor: '#F7931A' },
];

export const MINTABLE_TOKENS = TOKENS.filter(t => t.symbol !== 'WETH');

export function getToken(address: string): TokenInfo | undefined {
  return TOKENS.find(t => t.address.toLowerCase() === address.toLowerCase());
}

export function sortTokens(tokenA: `0x${string}`, tokenB: `0x${string}`): [`0x${string}`, `0x${string}`] {
  return BigInt(tokenA) < BigInt(tokenB) ? [tokenA, tokenB] : [tokenB, tokenA];
}

export const FEE_TIERS = [
  { value: 500, label: '0.05%', description: 'Best for stable pairs' },
  { value: 3000, label: '0.3%', description: 'Best for most pairs' },
  { value: 10000, label: '1%', description: 'Best for exotic pairs' },
] as const;

export type FeeTier = 500 | 3000 | 10000;
