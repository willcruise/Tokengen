const fs = require("fs");
const path = require("path");
const { Contract, JsonRpcProvider, Wallet, isAddress, keccak256 } = require("ethers");
const {
  getRpcUrl,
  getContractAddressRequired,
  getServiceWalletAddressRequired,
  getServicePrivateKey
} = require("../config/constants");

// Minimal ABI to avoid depending on generated artifacts at runtime.
const tokenAbi = [
  "function mint(address recipient,uint256 tokenId,uint256 amount,string tokenName,string tokenSymbol,string tokenUri) external",
];

async function fileToBytes(file) {
  // Browser-like File/Blob in Node 18+ (or passed through frameworks)
  if (file && typeof file.arrayBuffer === "function") {
    const buf = await file.arrayBuffer();
    return new Uint8Array(buf);
  }

  // Node Buffer / Uint8Array
  if (file instanceof Uint8Array) return file;

  // String path
  if (typeof file === "string") {
    const abs = path.isAbsolute(file) ? file : path.resolve(process.cwd(), file);
    return fs.readFileSync(abs);
  }

  throw new Error(
    "Unsupported file input. Pass a File/Blob (arrayBuffer), Uint8Array/Buffer, or a file path string."
  );
}

/**
 * Generate (mint) a new ERC-1155 token id on the SINGLE deployed contract,
 * and mint the initial balance to the default service wallet.
 *
 * - tokenId = uint256(keccak256(fileBytes))
 * - recipient = SERVICE_WALLET_ADDRESS
 *
 * Env vars required:
 * - FACTORY_ADDRESS: deployed TokenFactory (single ERC-1155) address
 * - PRIVATE_KEY: service/owner private key (0x... or non-prefixed) to call `mint`
 * - RPC_URL (or POLYGON_AMOY_RPC_URL / POLYGON_RPC_URL)
 *
 * @param {File|Blob|Uint8Array|string} file uploaded file (or path)
 * @param {string} name token name
 * @param {string} symbol token symbol
 * @param {number|string|bigint} amount amount to mint for tokenId
 * @returns {Promise<{ tokenId: string, fileHash: string, tokenAddress: string, txHash: string, recipient: string }>}
 */
async function tokenGenerate(file, name, symbol, amount) {
  const rpcUrl = getRpcUrl();
  if (!rpcUrl) throw new Error("Missing RPC url. Set RPC_URL (or POLYGON_AMOY_RPC_URL / POLYGON_RPC_URL).");

  const tokenAddress = getContractAddressRequired();
  if (!isAddress(tokenAddress)) throw new Error(`Invalid token contract address: ${tokenAddress}`);

  const recipient = getServiceWalletAddressRequired();
  if (!isAddress(recipient)) throw new Error(`Invalid service wallet address: ${recipient}`);

  if (!name || !String(name).trim()) throw new Error("name is required");
  if (!symbol || !String(symbol).trim()) throw new Error("symbol is required");

  const amt = typeof amount === "bigint" ? amount : BigInt(amount);
  if (amt <= 0n) throw new Error("amount must be > 0");

  const bytes = await fileToBytes(file);
  const fileHash = keccak256(bytes); // 0x...
  const tokenId = BigInt(fileHash); // uint256

  const privateKey = getServicePrivateKey();

  const provider = new JsonRpcProvider(rpcUrl);
  const signer = new Wallet(privateKey, provider);

  const token = new Contract(tokenAddress, tokenAbi, signer);
  const tokenUri = ""; // optional per-token uri; keep API signature minimal for now

  const tx = await token.mint(recipient, tokenId, amt, name, symbol, tokenUri);
  const receipt = await tx.wait();

  return {
    tokenId: tokenId.toString(),
    fileHash,
    tokenAddress,
    txHash: receipt.hash,
    recipient
  };
}

module.exports = { tokenGenerate };

