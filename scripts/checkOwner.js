require("dotenv").config();
const { Contract, JsonRpcProvider, Wallet } = require("ethers");
const {
  getRpcUrl,
  getContractAddressRequired,
  getServicePrivateKey
} = require("../config/constants");

// ABI including owner() function from Ownable
const erc1155Abi = [
  "function owner() view returns (address)"
];

async function checkOwner() {
  const rpcUrl = getRpcUrl();
  if (!rpcUrl) throw new Error("Missing RPC url. Set RPC_URL (or POLYGON_AMOY_RPC_URL / POLYGON_RPC_URL).");

  const tokenAddress = getContractAddressRequired();
  const privateKey = getServicePrivateKey();

  const provider = new JsonRpcProvider(rpcUrl);
  const wallet = new Wallet(privateKey, provider);
  
  console.log("Contract address:", tokenAddress);
  console.log("me:", wallet.address);
  
  // Check if contract has code
  const code = await provider.getCode(tokenAddress);
  if (code === "0x") {
    console.error(`\n⚠️  No contract found at address ${tokenAddress}`);
    console.log("You may need to deploy the contract first or check your FACTORY_ADDRESS/TOKEN_ADDRESS in .env");
    return;
  }

  const erc1155 = new Contract(tokenAddress, erc1155Abi, provider);

  try {
    const owner = await erc1155.owner();
    console.log("owner:", owner);
  } catch (error) {
    console.error("\nError calling owner():", error.message);
    console.log("Contract may not have owner() function or may not be the TokenFactory contract.");
  }
}

checkOwner().catch(console.error);
