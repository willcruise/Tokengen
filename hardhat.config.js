require("dotenv").config();
require("@nomicfoundation/hardhat-toolbox");

const { POLYGON_RPC_URL, POLYGON_AMOY_RPC_URL, PRIVATE_KEY } = process.env;

function accounts() {
  if (!PRIVATE_KEY) return [];
  // Hardhat expects 0x-prefixed private key
  return [PRIVATE_KEY.startsWith("0x") ? PRIVATE_KEY : `0x${PRIVATE_KEY}`];
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      viaIR: true,
      optimizer: { enabled: true, runs: 200 }
    }
  },
  networks: {
    polygonMainnet: {
      url: POLYGON_RPC_URL || "",
      chainId: 137,
      accounts: accounts()
    },
    polygonAmoy: {
      // Amoy is Polygon's current PoS testnet (replacing Mumbai).
      url: POLYGON_AMOY_RPC_URL || "",
      chainId: 80002,
      accounts: accounts()
    }
  }
};

