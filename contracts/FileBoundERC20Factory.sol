// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {FileBoundERC20} from "./FileBoundERC20.sol";

/// @notice Deploys ERC-20 tokens that are associated with a file hash (bytes32).
/// @dev Keeps a 1:1 mapping from fileHash => token address to prevent duplicates.
contract FileBoundERC20Factory is Ownable {
    event TokenCreated(
        bytes32 indexed fileHash,
        address indexed token,
        address indexed receiver,
        string name,
        string symbol,
        uint256 initialSupply
    );

    mapping(bytes32 => address) public tokenOfFileHash;

    constructor(address initialOwner) Ownable(initialOwner) {
        require(initialOwner != address(0), "OWNER_ZERO");
    }

    /// @notice Create a new ERC-20 token for a given file hash.
    /// @dev Only the owner (your service) can create tokens.
    function create(
        string calldata tokenName,
        string calldata tokenSymbol,
        bytes32 fileHash,
        address initialReceiver,
        uint256 initialSupply
    ) external onlyOwner returns (address token) {
        require(bytes(tokenName).length != 0, "NAME_EMPTY");
        require(bytes(tokenSymbol).length != 0, "SYMBOL_EMPTY");
        require(initialReceiver != address(0), "RECEIVER_ZERO");
        require(initialSupply > 0, "SUPPLY_ZERO");
        require(tokenOfFileHash[fileHash] == address(0), "ALREADY_CREATED");

        FileBoundERC20 t = new FileBoundERC20(
            tokenName,
            tokenSymbol,
            fileHash,
            initialReceiver,
            initialSupply,
            owner()
        );
        token = address(t);
        tokenOfFileHash[fileHash] = token;

        emit TokenCreated(fileHash, token, initialReceiver, tokenName, tokenSymbol, initialSupply);
    }
}
