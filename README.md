# tokengen (Polygon)

Your token generator contract (`TokenFactory`) is **EVM-compatible**, so it works on Polygon without changing the Solidity code. What changes is **how you deploy** (Polygon RPC + chainId).

## What you have

- `contracts/TokenFactory.sol`: deploy **one** ERC-1155 contract once, then call `mint(recipient, tokenId, amount, name, symbol, tokenUri)` to mint many tokenIds on the same contract.

## Deploy to Polygon (Hardhat)

### 1) Install deps

```bash
cd /Users/williamcha/Desktop/tokengen
npm install
```

### 2) Create your `.env`

This repo includes `env.example`. Copy it to `.env` and fill in values:

```bash
cp env.example .env
```

### 2.5) Set the service operations wallet address

Set your service's operations wallet address in `.env`:

- `SERVICE_WALLET_ADDRESS`

This address is used as the default recipient when auto-minting a token after deployment (unless `TOKEN_RECIPIENT` is set in `.env`).

Set:

- `POLYGON_RPC_URL` (mainnet RPC)
- `POLYGON_AMOY_RPC_URL` (Amoy testnet RPC)
- `PRIVATE_KEY` (deployer wallet)

Optional (auto-create a token right after deploying the factory):

- `TOKEN_RECIPIENT` (wallet to receive the initial supply; defaults to deployer)
- `TOKEN_NAME`
- `TOKEN_SYMBOL`
- `TOKEN_ID`
- `TOKEN_AMOUNT`
- `TOKEN_BASE_URI` (ERC-1155 base URI; OpenZeppelin supports `{id}` substitution)
- `TOKEN_URI` (optional per-token URI override for this `TOKEN_ID`)

### 3) Deploy

Deploy to **Amoy testnet**:

```bash
npm run deploy:amoy
```

Deploy to **Polygon mainnet**:

```bash
npm run deploy:polygon
```

## Notes

- This project uses a **single ERC-1155 contract** (deploy once) and mints multiple tokenIds over time.
- `TOKEN_BASE_URI` is the ERC-1155 base URI returned by `uri(id)`. A common pattern is something like `ipfs://<cid>/{id}.json`.

