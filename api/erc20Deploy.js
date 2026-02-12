/**
 * ERC-20 deploy automation (Polygon mainnet/testnet).
 *
 * This module is designed to be used as an API endpoint:
 * - export `deployErc20ForFile(params)` for programmatic use
 * - export `handler(req, res)` for a Node `http.createServer` route
 *
 * Required env:
 * - RPC_URL (or POLYGON_RPC_URL / POLYGON_AMOY_RPC_URL)
 * - SERVICE_PRIVATE_KEY (preferred) or PRIVATE_KEY
 *
 * Optional env:
 * - ERC20_FACTORY_ADDRESS: reuse existing FileBoundERC20Factory
 * - RECEIVER_ADDRESS: default receiver if not provided
 */
/* eslint-disable no-console */

const fs = require("fs");
const path = require("path");
const {
  ContractFactory,
  Contract,
  JsonRpcProvider,
  Wallet,
  isAddress,
  parseUnits
} = require("ethers");
const {
  getRpcUrl,
  getServiceWalletAddressRequired,
  getServicePrivateKey
} = require("../config/constants");

function must(v, msg) {
  if (v === undefined || v === null || v === "") throw new Error(msg);
  return v;
}

function readHardhatArtifact(relPath) {
  const p = path.join(__dirname, "..", relPath);
  if (!fs.existsSync(p)) {
    throw new Error(
      `Missing artifact file:\n  ${p}\n` +
        "Compile first (e.g., `npx hardhat compile`) and ensure the path is correct."
    );
  }
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function normalizeBytes32(hex) {
  if (typeof hex !== "string") throw new Error("fileHash must be a hex string");
  if (!hex.startsWith("0x")) throw new Error("fileHash must start with 0x");
  if (hex.length !== 66) {
    throw new Error(`fileHash must be 32 bytes (66 chars with 0x). Got length=${hex.length}`);
  }
  return hex.toLowerCase();
}

function parseAmount({ amount, amountRaw, decimals = 18 }) {
  if (amountRaw !== undefined && amountRaw !== null && amountRaw !== "") {
    return BigInt(amountRaw);
  }
  if (amount === undefined || amount === null || amount === "") {
    throw new Error("Provide either `amount` (human) or `amountRaw` (base units)");
  }
  const d = Number(decimals);
  if (!Number.isInteger(d) || d < 0 || d > 255) throw new Error(`Invalid decimals: ${decimals}`);
  return parseUnits(String(amount), d);
}

async function ensurePolygonNetwork(provider) {
  const net = await provider.getNetwork();
  const chainId = Number(net.chainId);
  // Allow both Polygon mainnet (137) and Amoy testnet (80002)
  if (chainId !== 137 && chainId !== 80002) {
    throw new Error(`Refusing to deploy: expected Polygon network (chainId=137 or 80002) but got chainId=${chainId}`);
  }
  return chainId;
}

/**
 * Deploy an ERC-20 token bound to a file hash via FileBoundERC20Factory.
 *
 * @param {{
 *  name: string,
 *  symbol: string,
 *  fileHash: string,
 *  amount?: string|number,
 *  amountRaw?: string|bigint|number,
 *  decimals?: number,
 *  receiver?: string,
 *  factoryAddress?: string
 * }} params
 */
async function deployErc20ForFile(params) {
  const tokenName = must(params?.name, "Missing `name`");
  const tokenSymbol = must(params?.symbol, "Missing `symbol`");
  const fileHash = normalizeBytes32(must(params?.fileHash, "Missing `fileHash` (bytes32 as 0x...)"));

  const rpcUrl = getRpcUrl();
  must(rpcUrl, "Missing RPC url. Set RPC_URL (or POLYGON_RPC_URL / POLYGON_AMOY_RPC_URL).");

  const provider = new JsonRpcProvider(rpcUrl);
  const chainId = await ensurePolygonNetwork(provider);

  const signer = new Wallet(getServicePrivateKey(), provider);

  const receiverFromEnv = process.env.RECEIVER_ADDRESS;
  let receiver;
  try {
    receiver = params?.receiver || receiverFromEnv || getServiceWalletAddressRequired();
  } catch {
    receiver = signer.address;
  }
  if (!isAddress(receiver)) throw new Error(`Invalid receiver address: ${receiver}`);

  const initialSupply = parseAmount({
    amount: params?.amount,
    amountRaw: params?.amountRaw,
    decimals: params?.decimals ?? 18
  });
  if (initialSupply <= 0n) throw new Error("initialSupply must be > 0");

  const factoryArtifact = readHardhatArtifact(
    "artifacts/contracts/FileBoundERC20Factory.sol/FileBoundERC20Factory.json"
  );

  let factoryAddress = params?.factoryAddress || process.env.ERC20_FACTORY_ADDRESS || "";
  if (factoryAddress) {
    if (!isAddress(factoryAddress)) throw new Error(`Invalid factoryAddress: ${factoryAddress}`);
  } else {
    const FactoryCF = new ContractFactory(factoryArtifact.abi, factoryArtifact.bytecode, signer);
    // Factory constructor: constructor(address initialOwner)
    const deployTx = await FactoryCF.deploy(signer.address);
    const deployed = await deployTx.waitForDeployment();
    factoryAddress = await deployed.getAddress();
  }

  const factory = new Contract(factoryAddress, factoryArtifact.abi, signer);
  const tx = await factory.create(tokenName, tokenSymbol, fileHash, receiver, initialSupply);
  const receipt = await tx.wait();

  let tokenAddress = null;
  for (const log of receipt.logs) {
    try {
      const parsed = factory.interface.parseLog(log);
      if (parsed && parsed.name === "TokenCreated") {
        tokenAddress = parsed.args.token;
        break;
      }
    } catch (_) {}
  }

  return {
    chainId,
    rpcUrl,
    factoryAddress,
    tokenAddress,
    creator: signer.address,
    receiver,
    name: tokenName,
    symbol: tokenSymbol,
    fileHash,
    initialSupply: initialSupply.toString(),
    txHash: receipt.hash
  };
}

function sendJson(res, statusCode, obj) {
  const body = JSON.stringify(obj);
  res.statusCode = statusCode;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("content-length", Buffer.byteLength(body));
  res.end(body);
}

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

/**
 * Node http handler:
 * - POST: deploy and return JSON result
 */
async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Method Not Allowed" });
      return;
    }
    const body = await readJson(req);
    const result = await deployErc20ForFile(body);
    sendJson(res, 200, result);
  } catch (e) {
    sendJson(res, 400, { error: e?.message || String(e) });
  }
}

module.exports = { deployErc20ForFile, handler };
