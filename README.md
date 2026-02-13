# TokenGen

A comprehensive token generation platform supporting both **ERC-1155** and **ERC-20** token standards on Polygon. Deploy factory contracts and mint tokens bound to file hashes with a simple API.

## Features

- 🎯 **ERC-1155 Token Factory**: Single contract for minting multiple token IDs
- 💰 **ERC-20 Token Factory**: Deploy independent ERC-20 tokens bound to file hashes
- 🔗 **Polygon Support**: Deploy to Polygon Mainnet or Amoy Testnet
- 🚀 **REST API**: HTTP server for programmatic token deployment
- 🔒 **File Hash Binding**: Associate tokens with unique file identifiers

## Project Structure

\`\`\`
tokengen/
├── contracts/
│   ├── TokenFactory.sol              # ERC-1155 factory contract
│   ├── FileBoundERC20.sol            # ERC-20 token contract
│   └── FileBoundERC20Factory.sol     # ERC-20 factory contract
├── scripts/
│   ├── deploy-erc20-factory.js       # Deploy ERC-20 factory
│   └── checkOwner.js                 # Check contract ownership
├── api/
│   ├── tokenGenerate.js              # ERC-1155 token generation
│   ├── erc20Deploy.js                # ERC-20 deployment logic
│   ├── erc20Server.js                # ERC-20 API server
│   └── hashFile.js                   # File hashing utilities
└── config/
    └── constants.js                  # Configuration helpers
\`\`\`

## Prerequisites

- Node.js >= 16
- npm or yarn
- Polygon wallet with MATIC for gas fees
- Polygon RPC endpoint (or use provided Ankr endpoints)

## Installation

\`\`\`bash
# Clone the repository
git clone https://github.com/willcruise/Tokengen.git
cd tokengen

# Install dependencies
npm install

# Compile contracts
npm run compile
\`\`\`

## Configuration

### 1. Environment Setup

Copy the example environment file:

\`\`\`bash
cp env.example .env
\`\`\`

### 2. Required Environment Variables

Edit \`.env\` with your configuration:

\`\`\`env
# RPC Endpoints (choose one or both)
RPC_URL=https://rpc.ankr.com/polygon/...
POLYGON_RPC_URL=https://rpc.ankr.com/polygon/...
POLYGON_AMOY_RPC_URL=https://rpc.ankr.com/polygon_amoy/...

# Wallet Configuration
PRIVATE_KEY=your_private_key_here
SERVICE_WALLET_ADDRESS=0x...

# Deployed Contract Addresses (after deployment)
ERC1155_FACTORY_ADDRESS=0x...
ERC20_FACTORY_ADDRESS=0x...
FACTORY_ADDRESS=0x...  # Legacy alias for ERC1155_FACTORY_ADDRESS
\`\`\`

### 3. Optional Variables

\`\`\`env
# Default receiver for tokens
RECEIVER_ADDRESS=0x...

# ERC-1155 specific (for auto-minting after deployment)
TOKEN_RECIPIENT=0x...
TOKEN_NAME=MyToken
TOKEN_SYMBOL=MTK
TOKEN_ID=...
TOKEN_AMOUNT=1000
TOKEN_BASE_URI=https://ipfs.io/ipfs/{id}
TOKEN_URI=https://ipfs.io/ipfs/...
\`\`\`

## Deployment

### ERC-1155 Token Factory

Deploy a single ERC-1155 contract that can mint multiple token IDs:

**Testnet (Amoy):**
\`\`\`bash
npm run deploy:amoy
\`\`\`

**Mainnet:**
\`\`\`bash
npm run deploy:polygon
\`\`\`

### ERC-20 Token Factory

Deploy a factory contract for creating ERC-20 tokens:

**Testnet (Amoy):**
\`\`\`bash
npm run deploy:erc20-factory:amoy
\`\`\`

**Mainnet:**
\`\`\`bash
npm run deploy:erc20-factory:polygon
\`\`\`

After deployment, save the contract addresses to your \`.env\` file.

## Usage

### ERC-1155 Token Minting

Use the \`tokenGenerate\` function to mint ERC-1155 tokens:

\`\`\`javascript
const { tokenGenerate } = require('./api/tokenGenerate');

const result = await tokenGenerate(
  fileBuffer,      // File buffer or path
  'TokenName',     // Token name
  'TKN',          // Token symbol
  1000            // Amount to mint
);

console.log('Token ID:', result.tokenId);
console.log('Transaction:', result.txHash);
\`\`\`

### ERC-20 Token Deployment

#### Via API Server

Start the ERC-20 API server:

\`\`\`bash
npm run serve:erc20
\`\`\`

The server runs on port 3001 (or \`PORT\` env variable) and provides:

- \`POST /erc20/deploy\` - Deploy a new ERC-20 token
- \`GET /health\` - Health check endpoint

**Example API Request:**

\`\`\`bash
curl -X POST http://localhost:3001/erc20/deploy \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "MyToken",
    "symbol": "MTK",
    "fileHash": "0x...",
    "amount": "1000",
    "receiver": "0x..."
  }'
\`\`\`

#### Programmatic Usage

\`\`\`javascript
const { deployErc20ForFile } = require('./api/erc20Deploy');

const result = await deployErc20ForFile({
  name: 'MyToken',
  symbol: 'MTK',
  fileHash: '0x...',  // 32-byte hash (0x + 64 hex chars)
  amount: '1000',     // Human-readable amount
  receiver: '0x...',  // Optional, defaults to SERVICE_WALLET_ADDRESS
  factoryAddress: '0x...'  // Optional, uses ERC20_FACTORY_ADDRESS from env
});

console.log('Token Address:', result.tokenAddress);
console.log('Factory Address:', result.factoryAddress);
console.log('Transaction:', result.txHash);
\`\`\`

## Contract Details

### TokenFactory (ERC-1155)

- **Standard**: ERC-1155 Multi Token
- **Deployment**: Single contract deployed once
- **Minting**: Call \`mint()\` to create new token IDs
- **Metadata**: Supports per-token name, symbol, and URI

**Key Functions:**
- \`mint(recipient, tokenId, amount, name, symbol, tokenUri)\` - Mint tokens
- \`nameOf(tokenId)\` - Get token name
- \`symbolOf(tokenId)\` - Get token symbol
- \`uri(tokenId)\` - Get token metadata URI

### FileBoundERC20Factory

- **Standard**: ERC-20
- **Deployment**: Factory contract creates individual ERC-20 tokens
- **Uniqueness**: One token per file hash (prevents duplicates)
- **Ownership**: Factory owner controls token creation

**Key Functions:**
- \`create(name, symbol, fileHash, receiver, supply)\` - Create new ERC-20 token
- \`tokenOfFileHash(fileHash)\` - Get token address for a file hash

**Events:**
- \`TokenCreated(fileHash, token, receiver, name, symbol, supply)\`

## Development

### Compile Contracts

\`\`\`bash
npm run compile
\`\`\`

### Check Contract Owner

\`\`\`bash
node scripts/checkOwner.js
\`\`\`

## Network Configuration

### Polygon Mainnet
- **Chain ID**: 137
- **RPC**: Set \`POLYGON_RPC_URL\` in \`.env\`

### Polygon Amoy Testnet
- **Chain ID**: 80002
- **RPC**: Set \`POLYGON_AMOY_RPC_URL\` in \`.env\`

## Security Notes

- ⚠️ **Never commit** your \`.env\` file to version control
- 🔐 Keep your \`PRIVATE_KEY\` secure and never share it
- ✅ Always test on testnet before deploying to mainnet
- 📝 Verify contract addresses after deployment
- 🔍 Review contract code before deployment

## Troubleshooting

### Common Issues

**"Missing RPC url"**
- Ensure \`RPC_URL\` or \`POLYGON_RPC_URL\` is set in \`.env\`

**"Factory owner mismatch"**
- Verify \`SERVICE_WALLET_ADDRESS\` matches the address derived from \`PRIVATE_KEY\`

**"FileHash already exists"**
- Each file hash can only create one ERC-20 token
- Use a different file or check existing tokens with \`tokenOfFileHash()\`

**"Insufficient funds"**
- Ensure your wallet has enough MATIC for gas fees

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For issues and questions, please open an issue on GitHub.

---

Built with ❤️ using Hardhat and OpenZeppelin Contracts
