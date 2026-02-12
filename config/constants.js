function requireEnv(name) {
  const v = process.env[name];
  if (!v || !String(v).trim()) throw new Error(`Missing required env var: ${name}`);
  return v;
}

function getRpcUrl() {
  return (
    process.env.RPC_URL ||
    process.env.POLYGON_AMOY_RPC_URL ||
    process.env.POLYGON_RPC_URL ||
    ""
  );
}

function loadServiceWalletAddress() {
  const v = process.env.SERVICE_WALLET_ADDRESS;
  if (!v || !String(v).trim()) return null;
  return String(v).trim();
}

function getServiceWalletAddressRequired() {
  const addr = loadServiceWalletAddress();
  if (!addr) {
    throw new Error(
      "Service wallet address not configured. Set SERVICE_WALLET_ADDRESS."
    );
  }
  return addr;
}

function getContractAddress() {
  // Backward compatible naming: we keep FACTORY_ADDRESS as the single ERC-1155 contract address.
  return process.env.TOKEN_ADDRESS || process.env.FACTORY_ADDRESS || "";
}

function getContractAddressRequired() {
  const addr = getContractAddress();
  if (!addr || !String(addr).trim()) {
    throw new Error("Missing contract address. Set TOKEN_ADDRESS or FACTORY_ADDRESS.");
  }
  return addr;
}

function getServicePrivateKey() {
  const pk = process.env.SERVICE_PRIVATE_KEY || process.env.PRIVATE_KEY || "";
  if (!pk || !String(pk).trim()) {
    throw new Error("Missing private key. Set SERVICE_PRIVATE_KEY (preferred) or PRIVATE_KEY.");
  }
  return pk.startsWith("0x") ? pk : `0x${pk}`;
}

module.exports = {
  requireEnv,
  getRpcUrl,
  loadServiceWalletAddress,
  getServiceWalletAddressRequired,
  getContractAddress,
  getContractAddressRequired,
  getServicePrivateKey
};

