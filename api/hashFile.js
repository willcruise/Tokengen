const fs = require("fs");
const path = require("path");
const { keccak256 } = require("ethers");

/**
 * Hash a local file's raw bytes with keccak256.
 * @param {string} filePath
 * @returns {string} 0x-prefixed 32-byte hex string (bytes32)
 */
function keccak256File(filePath) {
  const abs = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  const bytes = fs.readFileSync(abs); // Buffer (Uint8Array)
  return keccak256(bytes);
}

/**
 * Convert a bytes32 hex hash to an ERC-1155 uint256 tokenId.
 * (Since keccak256 is 256-bit, it fits perfectly in uint256.)
 * @param {string} fileHash0x 0x... 32-byte hex string
 * @returns {bigint}
 */
function tokenIdFromBytes32(fileHash0x) {
  return BigInt(fileHash0x);
}

/**
 * Convenience: hash file -> tokenId.
 * @param {string} filePath
 * @returns {{ fileHash: string, tokenId: bigint }}
 */
function tokenIdFromFile(filePath) {
  const fileHash = keccak256File(filePath);
  return { fileHash, tokenId: tokenIdFromBytes32(fileHash) };
}

module.exports = { keccak256File, tokenIdFromBytes32, tokenIdFromFile };

