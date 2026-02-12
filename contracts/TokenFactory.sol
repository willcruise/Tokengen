// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Single, long-lived ERC-1155 contract. Deploy ONCE, then mint many tokenIds.
/// @dev This replaces the previous "factory that deploys a new ERC-1155 per token" approach.
contract TokenFactory is ERC1155, Ownable {
    event TokenMinted(
        address indexed operator,
        address indexed recipient,
        uint256 indexed tokenId,
        uint256 amount,
        string name,
        string symbol,
        string tokenUri
    );

    // Optional per-token display metadata (not part of the ERC-1155 standard).
    mapping(uint256 => string) public nameOf;
    mapping(uint256 => string) public symbolOf;
    mapping(uint256 => string) private _tokenUri;

    constructor(string memory baseUri, address initialOwner) ERC1155(baseUri) Ownable(initialOwner) {
        require(initialOwner != address(0), "OWNER_ZERO");
    }

    /// @notice ERC-1155 metadata URI for a token id.
    /// @dev If a per-token URI was set, it takes precedence over the base URI.
    function uri(uint256 id) public view override returns (string memory) {
        string memory u = _tokenUri[id];
        if (bytes(u).length != 0) return u;
        return super.uri(id);
    }

    /// @notice Mint `amount` of `tokenId` to `recipient`. Only the owner (service) can mint.
    /// @dev Stores optional per-token name/symbol/uri the first time a tokenId is minted.
    function mint(
        address recipient,
        uint256 tokenId,
        uint256 amount,
        string calldata tokenName,
        string calldata tokenSymbol,
        string calldata tokenUri_
    ) external onlyOwner {
        require(recipient != address(0), "RECIPIENT_ZERO");
        require(amount > 0, "AMOUNT_ZERO");

        // Initialize metadata once per tokenId (optional).
        if (bytes(nameOf[tokenId]).length == 0 && bytes(symbolOf[tokenId]).length == 0) {
            require(bytes(tokenName).length != 0, "NAME_EMPTY");
            require(bytes(tokenSymbol).length != 0, "SYMBOL_EMPTY");
            nameOf[tokenId] = tokenName;
            symbolOf[tokenId] = tokenSymbol;
        }

        if (bytes(tokenUri_).length != 0 && bytes(_tokenUri[tokenId]).length == 0) {
            _tokenUri[tokenId] = tokenUri_;
        }

        _mint(recipient, tokenId, amount, "");
        emit TokenMinted(msg.sender, recipient, tokenId, amount, tokenName, tokenSymbol, tokenUri_);
    }
}

