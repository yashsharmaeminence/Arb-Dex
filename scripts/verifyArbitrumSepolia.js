const path = require("path");
const fs = require("fs");

async function main() {
  const hre = require("hardhat");

  const deploymentDir = path.join(
    __dirname,
    "..",
    "ignition",
    "deployments",
    "arbitrumSepolia"
  );
  const deployedAddressesPath = path.join(deploymentDir, "deployed_addresses.json");

  if (!fs.existsSync(deployedAddressesPath)) {
    throw new Error(
      `Missing ${deployedAddressesPath}. Run Ignition deploy first (deployment-id: arbitrumSepolia).`
    );
  }

  const deployed = JSON.parse(fs.readFileSync(deployedAddressesPath, "utf8"));

  const addr = (key) => {
    const a = deployed[key];
    if (!a) throw new Error(`Missing address for ${key} in deployed_addresses.json`);
    return a;
  };

  // Mirrors ignition/modules/UniswapV3.ts constructor args
  const nativeCurrencyLabelBytes =
    "0x46554e4e594d4f4e455900000000000000000000000000000000000000000000"; // "FUNNYMONEY" bytes32

  const plan = [
    // Token mocks (no constructor args)
    { key: "Tokens#BNB", contract: "src/mocks/BNB.sol:BNB" },
    { key: "Tokens#METALAMP", contract: "src/mocks/METALAMP.sol:METALAMP" },
    { key: "Tokens#SHIBA", contract: "src/mocks/SHIBA.sol:SHIBA" },
    { key: "Tokens#USDC", contract: "src/mocks/USDC.sol:USDC" },
    { key: "Tokens#USDT", contract: "src/mocks/USDT.sol:USDT" },
    { key: "Tokens#WBTC", contract: "src/mocks/WBTC.sol:WBTC" },

    // Core / misc
    { key: "UniswapV3#Multicall2", contract: "src/Multicall2.sol:Multicall2" },
    { key: "UniswapV3#UniswapInterfaceMulticall", contract: "src/v3-periphery/lens/UniswapInterfaceMulticall.sol:UniswapInterfaceMulticall" },
    { key: "UniswapV3#UniswapV3Factory", contract: "src/v3-core/UniswapV3Factory.sol:UniswapV3Factory" },
    { key: "UniswapV3#WETH9", contract: "src/mocks/WETH9.sol:WETH9" },

    // Library + periphery
    { key: "UniswapV3#NFTDescriptor", contract: "src/v3-periphery/libraries/NFTDescriptor.sol:NFTDescriptor" },
    {
      key: "UniswapV3#NonfungibleTokenPositionDescriptor",
      contract: "src/v3-periphery/NonfungibleTokenPositionDescriptor.sol:NonfungibleTokenPositionDescriptor",
      constructorArguments: () => [addr("UniswapV3#WETH9"), nativeCurrencyLabelBytes],
    },
    {
      key: "UniswapV3#SwapRouter",
      contract: "src/v3-periphery/SwapRouter.sol:SwapRouter",
      constructorArguments: () => [addr("UniswapV3#UniswapV3Factory"), addr("UniswapV3#WETH9")],
    },
    {
      key: "UniswapV3#QuoterV2",
      contract: "src/v3-periphery/lens/QuoterV2.sol:QuoterV2",
      constructorArguments: () => [addr("UniswapV3#UniswapV3Factory"), addr("UniswapV3#WETH9")],
    },
    {
      key: "UniswapV3#NonfungiblePositionManager",
      contract: "src/v3-periphery/NonfungiblePositionManager.sol:NonfungiblePositionManager",
      constructorArguments: () => [
        addr("UniswapV3#UniswapV3Factory"),
        addr("UniswapV3#WETH9"),
        addr("UniswapV3#NonfungibleTokenPositionDescriptor"),
      ],
    },
  ];

  for (const item of plan) {
    const address = addr(item.key);
    const constructorArguments = item.constructorArguments ? item.constructorArguments() : [];

    console.log(`\nVerifying ${item.key} at ${address}`);
    await hre.run("verify:verify", {
      address,
      contract: item.contract,
      constructorArguments,
    });
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

