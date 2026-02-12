const hre = require("hardhat");
const {
  getServiceWalletAddressRequired,
  getServicePrivateKey
} = require("../config/constants");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) throw new Error("No deployer account. Set PRIVATE_KEY in .env");

  console.log("Network:", hre.network.name);
  const chainId = Number(hre.network.config.chainId);
  console.log("ChainId:", chainId);
  console.log("Deployer:", deployer.address);

  // Use SERVICE_WALLET_ADDRESS as initial owner, fallback to deployer
  let initialOwner;
  try {
    initialOwner = getServiceWalletAddressRequired();
  } catch {
    initialOwner = deployer.address;
    console.log("Using deployer as initial owner (SERVICE_WALLET_ADDRESS not set)");
  }

  if (!hre.ethers.isAddress(initialOwner)) {
    throw new Error(`Invalid initialOwner: ${initialOwner}. Set SERVICE_WALLET_ADDRESS in .env`);
  }

  console.log("Initial Owner:", initialOwner);
  console.log("");

  const Factory = await hre.ethers.getContractFactory("FileBoundERC20Factory");
  const factory = await Factory.deploy(initialOwner);
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("✅ FileBoundERC20Factory deployed to:", factoryAddress);
  console.log("Owner:", await factory.owner());
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
