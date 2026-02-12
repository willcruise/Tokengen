const { Contract, JsonRpcProvider, Wallet, isAddress } = require("ethers");
const {
  getRpcUrl,
  getContractAddressRequired,
  getServiceWalletAddressRequired,
  getServicePrivateKey
} = require("../config/constants");

// Minimal ERC-1155 ABI (plus our contract address source) to avoid depending on generated artifacts at runtime.
const erc1155Abi = [
  "function balanceOf(address account,uint256 id) view returns (uint256)",
  "function safeTransferFrom(address from,address to,uint256 id,uint256 amount,bytes data) external"
];

/**
 * Transfer the ENTIRE balance of `tokenId` held by the configured service wallet to `wallet`.
 *
 * Required env vars:
 * - FACTORY_ADDRESS (single ERC-1155 contract address, unless TOKEN_ADDRESS is provided)
 * - RPC_URL (or POLYGON_AMOY_RPC_URL / POLYGON_RPC_URL)
 * - SERVICE_PRIVATE_KEY (preferred) or PRIVATE_KEY (must be the service wallet key)
 *
 * Optional env vars:
 * - TOKEN_ADDRESS: override the ERC-1155 contract address (otherwise uses FACTORY_ADDRESS)
 *
 * @param {string|number|bigint} tokenId ERC-1155 tokenId (uint256)
 * @param {string} wallet recipient wallet address (user input)
 * @returns {Promise<{ tokenAddress: string, tokenId: string, from: string, to: string, amount: string, txHash: string }>}
 */
async function tokenTransfer(tokenId, wallet) {
  const rpcUrl = getRpcUrl();
  if (!rpcUrl) throw new Error("Missing RPC url. Set RPC_URL (or POLYGON_AMOY_RPC_URL / POLYGON_RPC_URL).");

  const to = wallet;
  if (!to || !isAddress(to)) throw new Error(`Invalid recipient wallet address: ${wallet}`);

  const serviceWalletAddress = getServiceWalletAddressRequired();
  if (!isAddress(serviceWalletAddress)) throw new Error(`Invalid service wallet address: ${serviceWalletAddress}`);

  const tokenIdBigInt = typeof tokenId === "bigint" ? tokenId : BigInt(tokenId);

  const provider = new JsonRpcProvider(rpcUrl);
  const signer = new Wallet(getServicePrivateKey(), provider);

  // Enforce that the signer IS the service wallet (since we're transferring its balance).
  if (signer.address.toLowerCase() !== serviceWalletAddress.toLowerCase()) {
    throw new Error(
      `Signer address (${signer.address}) does not match service wallet (${serviceWalletAddress}). ` +
        "Set SERVICE_PRIVATE_KEY/PRIVATE_KEY to the service wallet private key."
    );
  }

  const tokenAddress = getContractAddressRequired();
  if (!isAddress(tokenAddress)) throw new Error(`Invalid token contract address: ${tokenAddress}`);

  const token = new Contract(tokenAddress, erc1155Abi, signer);
  const bal = await token.balanceOf(serviceWalletAddress, tokenIdBigInt);
  const amount = typeof bal === "bigint" ? bal : BigInt(bal.toString());
  if (amount <= 0n) throw new Error(`Service wallet has zero balance for tokenId=${tokenIdBigInt.toString()}`);

  const tx = await token.safeTransferFrom(serviceWalletAddress, to, tokenIdBigInt, amount, "0x");
  const receipt = await tx.wait();

  return {
    tokenAddress,
    tokenId: tokenIdBigInt.toString(),
    from: serviceWalletAddress,
    to,
    amount: amount.toString(),
    txHash: receipt.hash
  };
}

module.exports = { tokenTransfer };

