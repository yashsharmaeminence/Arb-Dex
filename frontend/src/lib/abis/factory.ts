export const factoryAbi = [
  {
    type: 'function', name: 'getPool',
    inputs: [{ name: 'tokenA', type: 'address' }, { name: 'tokenB', type: 'address' }, { name: 'fee', type: 'uint24' }],
    outputs: [{ name: 'pool', type: 'address' }],
    stateMutability: 'view',
  },
] as const;
